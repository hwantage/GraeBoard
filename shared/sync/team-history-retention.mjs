import { digest } from "../../server/sync/core/protocol.mjs";
import {
  addProtectedOperationIds,
  oldestRetainedEventQuery,
} from "./local-history-maintenance.mjs";
import { executeAsync, executeSync } from "./sync-team-store.mjs";

const WEEK = 7 * 86400000;
const BATCH_ROWS = 250;
const BATCH_BYTES = 10 * 1024 * 1024;

// Only the operation identifiers leave the JSON expression. Large comparison
// bodies stay inside PostgreSQL, including when the scheduler runs on Edge.
const pgReferences = `WITH commands AS MATERIALIZED (
  SELECT payload::jsonb AS op FROM sync_outbox WHERE team_id=$1 AND status<>'acknowledged'
  UNION ALL SELECT payload::jsonb->'operation' FROM sync_conflicts WHERE team_id=$1 AND resolution IS NULL
) SELECT op->>'opId' AS id FROM commands
  UNION ALL SELECT jsonb_array_elements_text(op->'dependsOn') FROM commands
  UNION ALL SELECT jsonb_array_elements_text(op->'resolves') FROM commands
  UNION ALL SELECT regexp_replace(change->>'baseVersion', ':[^:]*$', '')
    FROM commands CROSS JOIN LATERAL jsonb_array_elements(op->'changes') change`;

const sqliteReferences = `WITH commands AS (
  SELECT payload AS op FROM sync_outbox WHERE team_id=$1 AND status<>'acknowledged'
  UNION ALL SELECT json_extract(payload,'$.operation') FROM sync_conflicts WHERE team_id=$1 AND resolution IS NULL
) SELECT ref.value AS id FROM commands, json_each(graeboard_outbox_refs(op)) ref`;

const registered = new WeakSet();
function registerSqliteFunctions(db) {
  if (registered.has(db)) return;
  db.function("graeboard_outbox_hash", { deterministic: true }, digest);
  db.function("graeboard_outbox_refs", { deterministic: true }, (raw) => {
    const ids = new Set();
    addProtectedOperationIds(JSON.parse(raw), ids);
    return JSON.stringify([...ids]);
  });
  registered.add(db);
}

function* prune(teamId, now, pg, { retryResponses, screenEvents }) {
  const cutoff = new Date(now - WEEK).toISOString();
  const busy = yield {
    sql: `SELECT 1 WHERE EXISTS (SELECT 1 FROM site_maintenance_jobs WHERE team_id=$1 AND phase NOT IN ('complete','cancelled'))
           OR EXISTS (SELECT 1 FROM team_sync_links WHERE team_id=$1 AND lease_owner IS NOT NULL AND lease_until>$2)`,
    values: [teamId, now],
  };
  if (busy.rowCount)
    return { audit: 0, outbox: 0, retries: 0, events: 0, busy: true };

  const auditTable = pg ? "site_audit" : "audit";
  // SQLite retries may still refer to an audit row by operation ID. Keep the
  // row while that retry is valid (including the existing five-minute skew).
  const retryGuard = pg
    ? ""
    : "AND NOT EXISTS (SELECT 1 FROM operations o WHERE o.id=audit.target AND o.created_at >= $3)";
  const audit = yield {
    sql: `DELETE FROM ${auditTable} WHERE team_id=$1 AND id IN (
      SELECT id FROM ${auditTable} WHERE team_id=$1 AND created_at<$2 ${retryGuard}
      ORDER BY created_at,id LIMIT ${BATCH_ROWS})`,
    values: pg
      ? [teamId, cutoff]
      : [teamId, cutoff, new Date(now - WEEK - 300000).toISOString()],
  };

  const commitEvidence = pg
    ? "r.commit_oid ~ '^[0-9a-f]{40}$'"
    : "length(r.commit_oid)=40 AND r.commit_oid NOT GLOB '*[^0-9a-f]*'";
  const receipt = pg ? "r.receipt::jsonb" : "r.receipt";
  const payloadHash = pg
    ? "encode(sha256(convert_to(b.payload,'UTF8')),'hex')"
    : "graeboard_outbox_hash(b.payload)";
  const outbox = yield {
    sql: `DELETE FROM sync_outbox WHERE team_id=$1 AND op_id IN (
      WITH protected AS MATERIALIZED (${pg ? pgReferences : sqliteReferences}),
      candidates AS MATERIALIZED (
        SELECT b.op_id,b.local_seq,octet_length(b.payload) AS bytes
        FROM sync_outbox b JOIN sync_receipts r ON r.team_id=b.team_id AND r.op_id=b.op_id
        WHERE b.team_id=$1 AND b.status='acknowledged' AND b.created_at<$2
          AND b.local_seq<(SELECT MAX(local_seq) FROM sync_outbox WHERE team_id=$1)
          AND b.payload_hash=r.payload_hash AND ${commitEvidence}
          AND ${receipt}->>'opId'=b.op_id AND ${receipt}->>'payloadHash'=b.payload_hash
          AND NOT EXISTS (SELECT 1 FROM protected p WHERE p.id=b.op_id)
          AND b.payload_hash=${payloadHash}
        ORDER BY b.local_seq LIMIT ${BATCH_ROWS}
      ) SELECT op_id FROM (
        SELECT op_id, bytes, SUM(bytes) OVER (ORDER BY local_seq) AS total FROM candidates
      ) bounded WHERE total<=${BATCH_BYTES} OR total=bytes)`,
    values: [teamId, cutoff],
  };
  let retries = 0;
  if (pg && retryResponses) {
    const removed = yield {
      sql: `DELETE FROM site_operations WHERE team_id=$1 AND op_id IN (
        WITH candidates AS MATERIALIZED (
          SELECT op_id,created_at,octet_length(response) AS bytes FROM site_operations
          WHERE team_id=$1 AND created_at<$2 ORDER BY created_at,op_id LIMIT ${BATCH_ROWS}
        ) SELECT op_id FROM (
          SELECT op_id,row_number() OVER w AS position,sum(bytes) OVER w AS total
          FROM candidates WINDOW w AS (ORDER BY created_at,op_id)
        ) bounded WHERE position=1 OR total<=${BATCH_BYTES})`,
      values: [teamId, cutoff],
    };
    retries = removed.rowCount;
  }
  let events = 0;
  if (pg && screenEvents) {
    const removed = yield {
      sql: `DELETE FROM site_events WHERE team_id=$1 AND cursor IN (
        SELECT cursor FROM site_events WHERE team_id=$1 AND created_at<$2
          AND cursor<(${oldestRetainedEventQuery})
        ORDER BY cursor LIMIT ${BATCH_ROWS})`,
      values: [teamId, cutoff],
    };
    events = removed.rowCount;
  }
  return {
    audit: audit.rowCount,
    outbox: outbox.rowCount,
    retries,
    events,
    busy: false,
  };
}

export function pruneExpiredTeamHistory(
  database,
  teamId,
  now = Date.now(),
  options = {},
) {
  if (!teamId) throw new Error("A retention team ID is required");
  const pg = database.engine === "postgres";
  if (!pg) registerSqliteFunctions(database.db);
  return database.withTeamTransaction(teamId, (tx) =>
    (pg ? executeAsync : executeSync)(
      prune(teamId, now, pg, options),
      tx.query,
    ),
  );
}
