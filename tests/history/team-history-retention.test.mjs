import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PostgresTaskRepository } from "../../worker/storage/tasks/postgres-tasks.mjs";
import { canonical, digest } from "../../server/sync/core/protocol.mjs";
import { pruneExpiredTeamHistory } from "../../shared/sync/team-history-retention.mjs";
import {
  sqliteFixture,
  postgresFixture,
} from "../support/business-storage-fixture.mjs";

for (const engine of ["sqlite", "postgres"]) {
  test(
    engine +
      " prunes only expired team history and proven acknowledged operations",
    async (t) => {
      const f =
        engine === "sqlite" ? sqliteFixture(t) : await postgresFixture(t);
      if (!f) return;
      const { adapter, teamId } = f,
        pg = engine === "postgres";
      const q = (sql, ...params) =>
        adapter.withTeamTransaction(teamId, (tx) => tx.query(sql, params));
      const now = Date.parse("2026-11-29T12:00:00.000Z"),
        boundary = "2026-11-22T12:00:00.000Z",
        old = "2026-11-22T11:59:59.999Z";
      const auditTable = pg ? "site_audit" : "audit";
      async function audit(id, at, target = id, scope = teamId) {
        const args = [id, scope, f.user.id, target, at];
        await q(
          pg
            ? "INSERT INTO site_audit(id,team_id,actor_id,action,target,payload,created_at) VALUES($1,$2,$3,'document',$4,'[]',$5)"
            : "INSERT INTO audit(id,team_id,actor_id,action,target,before_json,after_json,created_at) VALUES($1,$2,$3,'document',$4,'{}','{}',$5)",
          ...args,
        );
      }
      const kinds = [
        "expired",
        "boundary",
        "noReceipt",
        "corrupt",
        "depends",
        "conflict",
        "base",
        "resolves",
        "pending",
        "latest",
      ];
      const ids = Object.fromEntries(kinds.map((k) => [k, randomUUID()]));
      for (const kind of kinds) {
        const opId = ids[kind];
        const payload = canonical(
          kind === "pending"
            ? {
                opId,
                dependsOn: [ids.depends],
                resolves: [ids.resolves],
                changes: [{ baseVersion: ids.base + ":1" }],
              }
            : { opId, changes: [] },
        );
        const hash = kind === "corrupt" ? "0".repeat(64) : digest(payload);
        await q(
          "INSERT INTO sync_outbox(op_id,team_id,payload,payload_hash,status,created_at) VALUES($1,$2,$3,$4,$5,$6)",
          opId,
          teamId,
          payload,
          hash,
          kind === "pending" ? "held" : "acknowledged",
          kind === "boundary" ? boundary : old,
        );
        if (kind !== "noReceipt" && kind !== "pending")
          await q(
            "INSERT INTO sync_receipts(team_id,op_id,payload_hash,result,commit_oid,receipt) VALUES($1,$2,$3,'applied',$4,$5)",
            teamId,
            opId,
            hash,
            "1".repeat(40),
            JSON.stringify({ opId, payloadHash: hash }),
          );
      }
      await q(
        "INSERT INTO sync_conflicts(team_id,conflict_id,op_id,payload) VALUES($1,$2,$2,$3)",
        teamId,
        ids.conflict,
        JSON.stringify({ operation: { opId: ids.conflict, changes: [] } }),
      );
      const oldAudit = randomUUID(),
        recentAudit = randomUUID(),
        retryAudit = randomUUID(),
        retry = randomUUID();
      const otherTeam = randomUUID(),
        otherAudit = randomUUID();
      await q(
        "INSERT INTO teams(id,name,settings) VALUES($1,'Other team','{}')",
        otherTeam,
      );
      await audit(otherAudit, old, otherAudit, otherTeam);
      await audit(oldAudit, old);
      await audit(recentAudit, boundary);
      if (!pg) {
        await audit(retryAudit, old, retry);
        await q(
          "INSERT INTO operations(id,actor_id,response,created_at) VALUES($1,$2,'{}',$3)",
          retry,
          f.user.id,
          boundary,
        );
        await q(
          "INSERT INTO audit(id,team_id,actor_id,action,target,created_at) VALUES($1,NULL,$2,'login','system',$3)",
          "system-" + oldAudit,
          f.user.id,
          old,
        );
      }
      await q(
        "UPDATE team_sync_links SET lease_owner='other',lease_until=$2 WHERE team_id=$1",
        teamId,
        now + 5000,
      );
      assert.equal(
        (await pruneExpiredTeamHistory(adapter, teamId, now)).busy,
        true,
      );
      await q(
        "UPDATE team_sync_links SET lease_owner=NULL,lease_until=NULL WHERE team_id=$1",
        teamId,
      );
      const receipts = (await q("SELECT COUNT(*) n FROM sync_receipts")).rows[0]
        .n;
      const result = await pruneExpiredTeamHistory(adapter, teamId, now);
      assert.equal(result.outbox, 1);
      assert.equal(
        (
          await q(
            "SELECT 1 FROM " + auditTable + " WHERE team_id=$1 AND id=$2",
            otherTeam,
            otherAudit,
          )
        ).rowCount,
        1,
      );
      assert.equal(
        (await q("SELECT 1 FROM " + auditTable + " WHERE id=$1", oldAudit))
          .rowCount,
        0,
      );
      assert.equal(
        (await q("SELECT 1 FROM " + auditTable + " WHERE id=$1", recentAudit))
          .rowCount,
        1,
      );
      if (!pg)
        for (const id of [retryAudit, "system-" + oldAudit])
          assert.equal(
            (await q("SELECT 1 FROM audit WHERE id=$1", id)).rowCount,
            1,
          );
      assert.equal(
        (await q("SELECT COUNT(*) n FROM sync_receipts")).rows[0].n,
        receipts,
      );
      const remains = new Set(
        (await q("SELECT op_id FROM sync_outbox")).rows.map((r) => r.op_id),
      );
      for (const k of kinds)
        assert.equal(remains.has(ids[k]), k !== "expired", k);
      assert.deepEqual(await pruneExpiredTeamHistory(adapter, teamId, now), {
        audit: 0,
        outbox: 0,
        retries: 0,
        events: 0,
        busy: false,
      });
    },
  );
}

test("PostgreSQL removes complete expired retry rows in bounded batches for one team", async (t) => {
  const f = await postgresFixture(t);
  if (!f) return;
  const { pool, adapter, teamId } = f;
  const other = randomUUID(),
    now = Date.parse("2026-11-29T12:00:00.000Z"),
    boundary = "2026-11-22T12:00:00.000Z",
    expired = "2026-11-22T11:59:59.999Z";
  await pool.query(
    "INSERT INTO graeboard.teams(id,name,settings) VALUES($1,'Other','{}')",
    [other],
  );
  await pool.query(
    `INSERT INTO graeboard.site_operations(team_id,op_id,actor_id,request_hash,response,created_at)
    SELECT $1,i::text,$2,'hash','{}',$3 FROM generate_series(1,251) i`,
    [teamId, f.user.id, expired],
  );
  await pool.query(
    `INSERT INTO graeboard.site_operations(team_id,op_id,actor_id,request_hash,response,created_at)
    VALUES($1,'boundary',$3,'hash','{"recent":true}',$4),($2,'1',$3,'hash','{"other":true}',$5)`,
    [teamId, other, f.user.id, boundary, expired],
  );
  const run = () =>
    pruneExpiredTeamHistory(adapter, teamId, now, { retryResponses: true });
  assert.equal(
    (await pruneExpiredTeamHistory(adapter, teamId, now)).retries,
    0,
  );
  assert.equal((await run()).retries, 250);
  assert.equal((await run()).retries, 1);
  assert.equal((await run()).retries, 0);
  const rows = await pool.query(
    "SELECT op_id,response FROM graeboard.site_operations ORDER BY op_id",
  );
  assert.deepEqual(rows.rows, [
    { op_id: "1", response: '{"other":true}' },
    { op_id: "boundary", response: '{"recent":true}' },
  ]);
});

test("PostgreSQL retains seven days of screen events and the newest thousand per team", async (t) => {
  const f = await postgresFixture(t);
  if (!f) return;
  const { pool, adapter, teamId } = f;
  const now = Date.parse("2026-11-29T12:00:00.000Z");
  const boundary = "2026-11-22T12:00:00.000Z",
    old = "2026-11-22T11:59:59.999Z";
  const other = randomUUID();
  await pool.query(
    "INSERT INTO graeboard.teams(id,name,settings) VALUES($1,'Other','{}')",
    [other],
  );
  const insert = (id, n, time) =>
    pool.query(
      `INSERT INTO graeboard.site_events(team_id,kind,payload,created_at)
     SELECT $1,'changed','{}',$2 FROM generate_series(1,$3::int) RETURNING cursor`,
      [id, time, n],
    );
  const expired = await insert(teamId, 251, old);
  const exact = await insert(teamId, 1, boundary);
  const fresh = await insert(teamId, 1001, new Date(now).toISOString());
  const latest = await insert(teamId, 1, old);
  await insert(other, 1002, old);
  const run = () =>
    pruneExpiredTeamHistory(adapter, teamId, now, { screenEvents: true });
  const retained = () =>
    pool.query(
      "SELECT cursor FROM graeboard.site_events WHERE team_id=$1 ORDER BY cursor",
      [teamId],
    );
  assert.equal((await run()).events, 250);
  assert.equal((await run()).events, 1);
  assert.equal((await run()).events, 0);
  assert.deepEqual((await retained()).rows, [
    ...exact.rows,
    ...fresh.rows,
    ...latest.rows,
  ]);
  assert.equal(
    (
      await pool.query(
        "SELECT COUNT(*)::int AS n FROM graeboard.site_events WHERE team_id=$1",
        [other],
      )
    ).rows[0].n,
    1002,
  );
  const tasks = new PostgresTaskRepository({ context: f.makeContext(f.user) });
  const result = await tasks.readEvents(
    f.user,
    { teamId, year: 2026, startMonth: 1 },
    "pg:" + expired.rows[0].cursor,
  );
  assert.equal(result.reset, true);
  assert.equal(result.cursor, "pg:" + latest.rows[0].cursor);
});

test("external scheduled maintenance runs only for the opted-in active team", async (t) => {
  const f = await postgresFixture(t);
  if (!f) return;
  const { scheduled } = await import("../../worker/sync/sync.mjs");
  // No sync connection is necessary for team audit retention.
  await f.pool.query("DELETE FROM graeboard.team_sync_links WHERE team_id=$1", [
    f.teamId,
  ]);
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 404 }),
  );
  const id = randomUUID();
  await f.pool.query(
    "INSERT INTO graeboard.site_audit(id,team_id,actor_id,action,target,payload,created_at) VALUES($1,$2,$3,'document',$1,'[]','2000-01-01T00:00:00.000Z')",
    [id, f.teamId, f.user.id],
  );
  await f.pool.query(
    "INSERT INTO graeboard.site_operations(team_id,op_id,actor_id,request_hash,response,created_at) VALUES($1,$2,$3,'hash','{}','2000-01-01T00:00:00.000Z')",
    [f.teamId, id, f.user.id],
  );
  await f.pool.query(
    `INSERT INTO graeboard.site_events(team_id,kind,payload,created_at)
     SELECT $1,'changed','{}','2000-01-01T00:00:00.000Z' FROM generate_series(1,1002)`,
    [f.teamId],
  );
  const events = async () =>
    (
      await f.pool.query(
        "SELECT count(*)::int AS n FROM graeboard.site_events WHERE team_id=$1",
        [f.teamId],
      )
    ).rows[0].n;
  const retries = async () =>
    (
      await f.pool.query(
        "SELECT 1 FROM graeboard.site_operations WHERE op_id=$1",
        [id],
      )
    ).rowCount;
  const count = async () =>
    (await f.pool.query("SELECT 1 FROM graeboard.site_audit WHERE id=$1", [id]))
      .rowCount;
  await scheduled({
    ...f.env,
    GRAEBOARD_HISTORY_RETENTION_TEAM_ID: randomUUID(),
    GRAEBOARD_EVENT_RETENTION_TEAM_ID: f.teamId,
  });
  assert.equal(await count(), 1);
  assert.equal(await events(), 1002);
  await scheduled({ ...f.env, GRAEBOARD_HISTORY_RETENTION_TEAM_ID: f.teamId });
  assert.equal(await count(), 0);
  assert.equal(await retries(), 1);
  assert.equal(await events(), 1002);
  await scheduled({
    ...f.env,
    GRAEBOARD_HISTORY_RETENTION_TEAM_ID: f.teamId,
    GRAEBOARD_RETRY_RETENTION_TEAM_ID: f.teamId,
    GRAEBOARD_EVENT_RETENTION_TEAM_ID: f.teamId,
  });
  assert.equal(await retries(), 0);
  assert.equal(await events(), 1000);
});
