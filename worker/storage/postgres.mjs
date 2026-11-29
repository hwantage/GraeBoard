import { DatabaseAdapter } from "../../shared/storage/database-adapter.js";
import {
  createTeamStore,
  executeAsync,
  prepareStatePatch,
} from "../../shared/sync/sync-team-store.mjs";
import { digest } from "../../server/sync/core/protocol.mjs";
import {
  postgresHistoryVersion,
  postgresLayout,
} from "../../shared/storage/postgres-schema-version.js";

// A statement with its parameters written in as literals, for the simple
// query that opens a transaction (several statements, no parameters). Only
// null, booleans, finite numbers and strings: anything else belongs in a
// statement of its own.
export function inlineParameters(client, sql, params) {
  return sql.replace(/\$(\d+)/g, (_, index) => {
    const value = params[index - 1];
    if (value === null || value === undefined) return "NULL";
    if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
    if (typeof value === "number" && Number.isFinite(value))
      return String(value);
    if (typeof value === "string") return client.escapeLiteral(value);
    throw new Error("Unsupported inline parameter");
  });
}
export class PostgresDatabase extends DatabaseAdapter {
  constructor(
    pool,
    {
      scope = "team",
      teamId = null,
      site = pool.site || false,
      // Milliseconds for each statement of this database's transactions, in
      // place of the pool's limit (see SYNC_STATEMENT_TIMEOUT_MS).
      statementTimeout = null,
    } = {},
  ) {
    super();
    if (!["team", "control"].includes(scope))
      throw new Error("Invalid PostgreSQL scope");
    this.pool = pool;
    this.scope = scope;
    this.teamId = teamId;
    this.engine = "postgres";
    this.site = site;
    if (
      statementTimeout !== null &&
      !(Number.isSafeInteger(statementTimeout) && statementTimeout > 0)
    )
      throw new Error("Invalid PostgreSQL statement timeout");
    this.statementTimeout = statementTimeout;
    Object.assign(this, postgresLayout(scope, site));
  }
  // `first` are statements ({sql, params}) the work would run first: they go
  // in the round trip that opens the transaction and their results come as
  // `tx.first`.
  async transaction(
    work,
    { teamId, readOnly = false, retries = 0, first = [] } = {},
  ) {
    if (
      this.scope === "team" &&
      (!teamId || (this.teamId && this.teamId !== teamId))
    )
      throw new Error("PostgreSQL team identity mismatch");
    // Retry is opt-in because a callback must retain its operation identity and
    // cannot contain external side effects. Never retry uncertain COMMIT errors.
    if (!Number.isInteger(retries) || retries < 0 || retries > 3)
      throw new Error("Invalid transaction retry bound");
    for (let attempt = 0; ; attempt++) {
      const client = await this.pool.connect();
      let begun = false,
        committing = false,
        open = false;
      try {
        // One round trip opens the transaction: a remote database makes each
        // separate statement cost a full network round trip.
        begun = true;
        const opened = [].concat(
          await client.query(
            [
              readOnly
                ? "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY"
                : "BEGIN",
              `SET LOCAL search_path TO ${this.schema}, pg_catalog`,
              ...(this.statementTimeout
                ? [`SET LOCAL statement_timeout = ${this.statementTimeout}`]
                : []),
              ...(readOnly
                ? []
                : [
                    `SELECT pg_advisory_xact_lock(hashtextextended(${client.escapeLiteral(teamId || "graeboard-control")},0))`,
                  ]),
              ...(teamId
                ? [
                    "SELECT to_regclass('graeboard.sync_conflict_summaries') IS NOT NULL AS enabled, EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid='graeboard.sync_conflicts'::regclass AND attname='body_state' AND NOT attisdropped) AS pruning",
                    "SELECT team_id FROM team_meta WHERE singleton=1",
                  ]
                : []),
              ...first.map(({ sql, params = [] }) =>
                inlineParameters(client, sql, params),
              ),
            ].join(";"),
          ),
        );
        if (teamId && opened.at(-1 - first.length).rows[0]?.team_id !== teamId)
          throw new Error("PostgreSQL team identity mismatch");
        open = true;
        const readModels =
          !!teamId && opened.at(-2 - first.length).rows[0].enabled;
        const run = (sql, params = []) => {
          if (!open) throw new Error("Transaction is closed");
          return client.query(sql, params);
        };
        const sync = teamId
          ? createTeamStore(
              teamId,
              (generator) => executeAsync(generator, run),
              { batchSize: 500, readModels },
            )
          : null;
        const result = await work({
          teamId,
          readModels,
          pruning: !!teamId && opened.at(-2 - first.length).rows[0].pruning,
          query: run,
          sync,
          store: sync,
          first: first.length ? opened.slice(-first.length) : [],
        });
        open = false;
        committing = true;
        await client.query("COMMIT");
        begun = false;
        return result;
      } catch (error) {
        open = false;
        if (begun) await client.query("ROLLBACK").catch(() => {});
        if (
          !committing &&
          ["40001", "40P01"].includes(error.code) &&
          attempt < retries
        )
          continue;
        throw error;
      } finally {
        await client.release();
      }
    }
  }
  withTeamTransaction(teamId, work, options = {}) {
    if (this.scope !== "team")
      throw new Error("Control database cannot store team data");
    return this.transaction(work, { ...options, teamId });
  }
  withControlTransaction(work, options = {}) {
    if (this.scope !== "control")
      throw new Error("Team database cannot store control data");
    return this.transaction(work, options);
  }
  readSnapshot(teamId) {
    return this.withTeamTransaction(teamId, (tx) => tx.sync.readSnapshot(), {
      readOnly: true,
    });
  }
  readState(teamId) {
    return this.withTeamTransaction(teamId, (tx) => tx.sync.readState(), {
      readOnly: true,
    });
  }
  readLink(teamId) {
    return this.withTeamTransaction(teamId, (tx) => tx.sync.readLink(), {
      readOnly: true,
    });
  }
  readPending(teamId) {
    return this.withTeamTransaction(teamId, (tx) => tx.sync.readPending(), {
      readOnly: true,
    });
  }
  async commitCanonical(
    teamId,
    expectedHead,
    newHead,
    state,
    ackOpIds,
    materialize,
    options = {},
  ) {
    const mark = options.mark || (() => {});
    const previous =
      options.previousState ||
      (options.patch ? null : await this.readState(teamId));
    const patch = options.patch || prepareStatePatch(previous, state);
    // A slice commit may carry only the state sum (canonical_hash is then
    // unknown); a whole state without a given hash is hashed here.
    const hash =
      options.stateHash !== undefined ? options.stateHash : digest(state);
    mark("preparePatch");
    return this.withTeamTransaction(teamId, async (tx) => {
      if ((await tx.sync.readLink())?.canonical_head !== expectedHead)
        throw new Error("Canonical head changed; recompute before retry");
      const prefix =
        options.preserveProjection && ackOpIds.length
          ? await tx.sync.readPendingPrefix(ackOpIds.length)
          : [];
      const preserveProjection =
        !!options.preserveProjection &&
        ackOpIds.length > 0 &&
        prefix.length === ackOpIds.length &&
        prefix.every(
          (row, i) =>
            row.op_id === ackOpIds[i] &&
            row.payload_hash &&
            row.payload_hash === state.receipts[row.op_id]?.payloadHash,
        );
      await tx.sync.writeState(state, newHead, previous, patch);
      mark("writeState");
      await tx.sync.acknowledge(ackOpIds);
      const pending = preserveProjection ? [] : await tx.sync.readPending();
      const pendingBytes = preserveProjection
        ? Number(
            (
              await tx.query(
                "SELECT COALESCE(sum(octet_length(payload)),0) AS bytes FROM sync_outbox WHERE team_id=$1 AND status<>'acknowledged'",
                [teamId],
              )
            ).rows[0].bytes,
          )
        : undefined;
      const result = await materialize?.(tx, {
        state,
        pending,
        pendingBytes,
        preserveProjection,
        exclusions: await tx.sync.readExclusions(),
      });
      mark("materialize");
      await tx.sync.advanceHead(expectedHead, newHead, hash);
      return result;
    });
  }
  async health({
    allowPreviousTeam = false,
    allowPreviousSite = false,
    allowPreviousControl = false,
  } = {}) {
    const client = await this.pool.connect();
    try {
      const rows = (
        await client.query(
          `SELECT scope,version,checksum FROM ${this.schema}.schema_migrations ORDER BY version`,
        )
      ).rows;
      const version = postgresHistoryVersion(rows, this.migrationScope, {
        allowPreviousTeam:
          allowPreviousTeam ||
          (this.migrationScope === "team" && [3, 4].includes(rows.length)),
        allowPreviousSite,
        allowPreviousControl,
      });
      if (this.scope === "team" && this.teamId) {
        const row = (
          await client.query(
            "SELECT team_id FROM graeboard.team_meta WHERE singleton=1",
          )
        ).rows[0];
        if (row?.team_id !== this.teamId)
          throw new Error("PostgreSQL team identity mismatch");
      }
      return {
        engine: this.engine,
        scope: this.scope,
        version,
        ready: true,
      };
    } finally {
      client.release();
    }
  }
}
