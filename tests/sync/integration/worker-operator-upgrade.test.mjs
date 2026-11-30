import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { defaultView } from "../../../shared/domain.js";
import {
  stateHash,
  protocolVersion,
} from "../../../server/sync/core/protocol.mjs";
import { Pool } from "pg";
import { prepareStatePatch } from "../../../shared/sync/sync-team-store.mjs";
import { migratePostgres } from "../../../server/migrations/postgres.mjs";
import { PostgresDatabase } from "../../../worker/storage/postgres.mjs";
import { importTeam as importCheckpoint } from "../../../worker/sync/sync.mjs";
import {
  sealTransfer,
  verifyTransfer,
} from "../../../shared/transfer/logical-format.mjs";
import { openDatabase } from "../../../server/db.mjs";
import { SqliteDatabase } from "../../../server/storage/sqlite.mjs";
import {
  backupExternal,
  readExternalBackup,
  restoreExternal,
} from "../../../server/storage/transfer/external-backup.mjs";
import { importTeam } from "../../../server/storage/transfer/logical-transfer.mjs";
import {
  validateSnapshot,
  reduce,
} from "../../../server/sync/core/reducer.mjs";
import { upgradeState } from "../../../server/sync/core/versions.mjs";
import { upgradeTeam } from "../../../scripts/sync/sync-external-import.mjs";
import {
  bridgeFixture,
  bridgePgBin,
  ok,
} from "../../support/worker-bridge-fixture.mjs";

test(
  "the operator machine runs the external site's protocol transition, and the internal site receives it",
  { skip: !existsSync(join(bridgePgBin, "initdb")), timeout: 180000 },
  async (t) => {
    const f = await bridgeFixture(t, { port: 55448 }),
      { teamId, inside, outside, team, env, profile } = f,
      quiet = { log: () => {} },
      tasks = [];
    for (let i = 0; i < 3; i++)
      tasks.push(
        ok(
          await inside("/tasks", {
            teamId,
            year: 2026,
            fields: { title: "Row " + i },
          }),
        ).task,
      );
    await f.settle();
    const copy = ok(
      await outside("/sheet-clones", {
        teamId,
        year: 2026,
        name: "Rows",
        referenceDate: "2026-10-27",
        taskIds: tasks.map((task) => task.id),
        view: defaultView(2026),
      }),
    );
    await f.settle();
    const head = () => f.internalStore().readLink().canonical_head,
      hash = () => stateHash(f.internalStore().readState());
    // A running team is reported and left alone.
    const running = await upgradeTeam(env, profile, quiet);
    assert.deepEqual(
      [running.mode, running.protocol, running.pending, running.execute],
      ["active", 3, 0, false],
    );
    await assert.rejects(
      upgradeTeam(env, profile, {
        ...quiet,
        execute: true,
        expectedHead: head(),
        expectedHash: hash(),
      }),
      /일시정지/,
    );
    ok(await inside(`/teams/${teamId}/sync/pause`, {}));
    ok(await outside(`/teams/${teamId}/sync/pause`, {}));
    // The status gives the state hash both sites must share.
    const status = await upgradeTeam(env, profile, quiet);
    assert.deepEqual(
      [status.mode, status.expectedHead, status.expectedHash],
      ["paused", head(), hash()],
    );
    await assert.rejects(
      upgradeTeam(env, profile, { ...quiet, execute: true }),
      /expected-head/,
    );
    await assert.rejects(
      upgradeTeam({ ...env, INSTALLATION_ID: randomUUID() }, profile, {
        ...quiet,
        execute: true,
        expectedHead: status.expectedHead,
        expectedHash: status.expectedHash,
      }),
      /INSTALLATION_ID/,
    );
    assert.equal(protocolVersion(await f.pgStore.readState(teamId)), 3);
    // External first, from the operator machine; the internal site then
    // receives the transition commit it published.
    const options = {
      expectedHead: status.expectedHead,
      expectedHash: status.expectedHash,
    };
    const upgraded = await upgradeTeam(env, profile, {
      ...quiet,
      ...options,
      execute: true,
    });
    assert.deepEqual([upgraded.protocol, upgraded.upgraded], [5, true]);
    const repeated = await upgradeTeam(env, profile, {
      ...quiet,
      ...options,
      execute: true,
    });
    assert.equal(repeated.upgraded, false);
    assert.equal(repeated.head, upgraded.head);
    assert.equal(
      ok(
        await inside(`/teams/${teamId}/sync/upgrade`, {
          ...options,
          peersStopped: true,
        }),
      ).received,
      true,
    );
    assert.equal(hash(), stateHash(await f.pgStore.readState(teamId)));
    assert.equal(hash(), upgraded.stateHash);
    assert.equal((await upgradeTeam(env, profile, quiet)).protocol, 5);
    ok(await inside(`/teams/${teamId}/sync/resume`, {}));
    ok(await outside(`/teams/${teamId}/sync/resume`, {}));
    // The copy is stored by row and both sites keep synchronizing.
    assert.equal(
      (
        await team.query(
          "SELECT COUNT(*)::int AS rows FROM graeboard.site_entities WHERE team_id=$1 AND entity='sheetCloneTask' AND deleted=0",
          [teamId],
        )
      ).rows[0].rows,
      3,
    );
    const path = "/sheet-clones/" + copy.id;
    ok(
      await outside(
        path,
        {
          operationId: randomUUID(),
          revision: ok(await outside(path)).revision,
          operations: [
            {
              kind: "cells",
              at: new Date().toISOString(),
              changes: [
                {
                  taskId: tasks[0].id,
                  key: "2026-10-19",
                  expectedVersion: 0,
                  value: "after",
                },
              ],
            },
          ],
        },
        "PATCH",
      ),
    );
    await f.settle();
    assert.equal(
      ok(await inside(path)).tasks.find((task) => task.id === tasks[0].id)
        .cells["2026-10-19"].value,
      "after",
    );
    assert.equal(hash(), stateHash(await f.pgStore.readState(teamId)));
    const base = `/teams/${teamId}/sync`;
    const list = async (site, status) =>
      ok(await site(base + "/conflicts?status=" + status)).conflicts;
    const conflictFor = async (taskId) => {
      for (const [site, value] of [
        [inside, "internal edit"],
        [outside, "external edit"],
      ]) {
        const row = ok(
          await site(`/tasks?teamId=${teamId}&year=2026`),
        ).tasks.find((task) => task.id === taskId);
        ok(
          await site("/cells/batch", {
            operationId: randomUUID(),
            createdAt: new Date().toISOString(),
            changes: [
              {
                taskId,
                key: "title",
                value,
                expectedVersion: row.cells.title.version,
              },
            ],
          }),
        );
      }
      await f.drain();
      await f.settle();
      const [item] = await list(inside, "open");
      assert.ok(item);
      return item;
    };
    const resolve = async (site, item, choice) =>
      ok(
        await site(base + "/conflicts/" + item.conflictId + "/resolve", {
          choice,
          expectedHead: item.expectedHead,
        }),
      ).opId;
    const historic = await conflictFor(tasks[0].id);
    const resolution = await resolve(inside, historic, "submitted");
    await f.settle();
    assert.equal(
      (await list(outside, "resolved"))[0].conflictId,
      historic.conflictId,
    );
    for (const site of [inside, outside]) ok(await site(base + "/pause", {}));
    const before = f.internalStore().readState();
    const identity = { teamId, repoId: f.internalStore().readLink().repo_id };
    const preview = await upgradeTeam(env, profile, { ...quiet, target: 6 });
    assert.equal(preview.pruning.count, 1);
    assert.match(preview.pruning.hash, /^[a-f0-9]{64}$/);
    const params = { expectedHead: head(), expectedHash: hash(), target: 6 };
    const published = await upgradeTeam(env, profile, {
      ...quiet,
      ...params,
      execute: true,
    });
    assert.equal(published.protocol, 6);
    const files = f.github
      .text(["diff", "--name-only", params.expectedHead, published.head])
      .trim()
      .split("\n");
    assert.equal(
      files.filter((name) => name.startsWith("snapshots/")).length,
      1,
    );
    const event = JSON.parse(
      f.github.text([
        "show",
        published.head + ":" + files.find((name) => name.startsWith("events/")),
      ]),
    );
    assert.deepEqual(event.pruning, preview.pruning);
    assert.equal(event.previousPath, undefined);
    const replay = await upgradeTeam(env, profile, {
      ...quiet,
      ...params,
      execute: true,
    });
    assert.equal(replay.head, published.head);
    assert.equal(replay.upgraded, false);
    // The internal site holds an edit it saved under protocol 5 and can no
    // longer publish: the transition it receives carries it to protocol 6.
    const titleOf = async (site, taskId) =>
      ok(await site(`/tasks?teamId=${teamId}&year=2026`)).tasks.find(
        (task) => task.id === taskId,
      ).cells.title;
    ok(
      await inside("/cells/batch", {
        operationId: randomUUID(),
        createdAt: new Date().toISOString(),
        changes: [
          {
            taskId: tasks[2].id,
            key: "title",
            value: "saved before the transition",
            expectedVersion: (await titleOf(inside, tasks[2].id)).version,
          },
        ],
      }),
    );
    const outbox = () =>
      f.db
        .prepare(
          "SELECT op_id,payload,payload_hash,status FROM sync_outbox WHERE team_id=? AND status<>'acknowledged' ORDER BY local_seq",
        )
        .all(teamId);
    const [saved] = f.internalStore().readPending(),
      savedRows = outbox();
    assert.equal(saved.protocol, 5);
    assert.equal(savedRows.length, 1);
    let pruneAttempts = 0;
    f.db.function("observe_prune", () => ++pruneAttempts);
    f.db.exec(
      "CREATE TEMP TRIGGER fail_prune BEFORE UPDATE ON sync_conflicts WHEN NEW.body_state='pruned' BEGIN SELECT observe_prune(); SELECT RAISE(ABORT,'injected failure'); END",
    );
    const failed = await inside(base + "/upgrade", {
      ...params,
      peersStopped: true,
    });
    assert.ok(failed.status >= 400);
    assert.equal(pruneAttempts, 1);
    assert.equal(head(), params.expectedHead);
    assert.equal(hash(), params.expectedHash);
    assert.deepEqual(outbox(), savedRows);
    f.db.exec("DROP TRIGGER temp.fail_prune");
    const receivedInside = ok(
      await inside(base + "/upgrade", { ...params, peersStopped: true }),
    );
    assert.deepEqual(
      [receivedInside.received, receivedInside.carried, receivedInside.head],
      [true, 1, published.head],
    );
    const carried = { ...saved, protocol: 6, reducer: 6 };
    assert.deepEqual(f.internalStore().readPending(), [carried]);
    assert.deepEqual(
      outbox().map((row) => [row.op_id, row.status, row.payload_hash]),
      savedRows.map((row) => [row.op_id, row.status, row.payload_hash]),
    );
    assert.equal(
      (await titleOf(inside, tasks[2].id)).value,
      "saved before the transition",
    );
    assert.equal(
      ok(await inside(base + "/upgrade", { ...params, peersStopped: true }))
        .upgraded,
      false,
    );
    const after = f.internalStore().readState();
    assert.equal(
      stateHash(validateSnapshot(after, identity)),
      published.stateHash,
    );
    assert.equal(hash(), stateHash(await f.pgStore.readState(teamId)));
    assert.deepEqual(after.receipts, before.receipts);
    assert.equal(after.conflicts[historic.opId].resolution, resolution);
    assert.equal(after.conflicts[historic.opId].kind, "resolved-pruned");
    assert.equal(after.conflicts[historic.opId].operation, undefined);
    assert.throws(
      () => prepareStatePatch(after, { ...after, conflicts: before.conflicts }),
      /pruned conflict is immutable/,
    );
    for (const result of ["conflict", "dependency-blocked", undefined]) {
      const unconfirmed = structuredClone(before);
      if (result) unconfirmed.receipts[resolution].result = result;
      else delete unconfirmed.receipts[resolution];
      assert.throws(() => upgradeState(unconfirmed, 6), /confirmed resolution/);
    }
    assert.equal(stateHash(upgradeState(before, 6)), hash());
    const forged = structuredClone(after);
    forged.conflicts[historic.opId].repoId = randomUUID();
    assert.throws(() => validateSnapshot(forged, identity));
    for (const site of [inside, outside]) {
      assert.deepEqual(await list(site, "all"), []);
      assert.equal(
        (await site(base + "/conflicts/" + historic.conflictId)).status,
        404,
      );
      ok(await site(base + "/resume", {}));
    }
    const recent = await conflictFor(tasks[1].id);
    assert.equal(
      (await titleOf(outside, tasks[2].id)).value,
      "saved before the transition",
    );
    assert.equal(
      f.internalStore().readState().receipts[saved.opId].payloadHash,
      (await f.pgStore.readState(teamId)).receipts[saved.opId].payloadHash,
    );
    const nextResolution = await resolve(inside, recent, "current");
    const [queued] = f.internalStore().readPending();
    assert.equal(queued.opId, nextResolution);
    assert.ok(f.internalStore().readState().conflicts[recent.opId].operation);
    await f.settle();
    const current = f.internalStore().readState();
    assert.equal(current.conflicts[recent.opId].resolution, nextResolution);
    assert.equal(reduce(current, queued, identity).duplicate, true);
    assert.equal(
      reduce(current, { ...queued, opId: randomUUID() }, identity).receipt
        .result,
      "noop",
    );
    assert.throws(
      () => reduce(current, { ...queued, actorRef: randomUUID() }, identity),
      /opId/,
    );
    for (const site of [inside, outside]) {
      assert.deepEqual(await list(site, "open"), []);
      assert.deepEqual(await list(site, "resolved"), []);
      assert.equal(
        (await site(base + "/conflicts/" + recent.conflictId)).status,
        404,
      );
    }
    assert.equal(hash(), stateHash(await f.pgStore.readState(teamId)));
    assert.equal(
      f.db
        .prepare(
          "SELECT COUNT(*) n FROM sync_conflicts WHERE body_state='pruned'",
        )
        .get().n,
      2,
    );
    assert.equal(
      (
        await team.query(
          "SELECT count(*)::int n FROM graeboard.sync_conflict_summaries",
        )
      ).rows[0].n,
      0,
    );
    const third = await conflictFor(tasks[2].id);
    const mixed = {
      ...queued,
      opId: randomUUID(),
      resolves: [third.opId, recent.opId],
    };
    const contested = f.internalStore().readState();
    const skipped = reduce(contested, mixed, identity);
    assert.equal(skipped.receipt.result, "noop");
    assert.deepEqual(
      skipped.state.conflicts[third.opId],
      contested.conflicts[third.opId],
    );
    assert.deepEqual(skipped.state.entities, contested.entities);
    const applied = await resolve(outside, third, "submitted");
    await f.settle();
    assert.equal(
      f.internalStore().readState().conflicts[third.opId].resolution,
      applied,
    );
    assert.deepEqual(await list(outside, "all"), []);
    assert.equal(
      (await f.pgStore.readState(teamId)).receipts[applied].result,
      "applied",
    );
    ok(await inside(base + "/checkpoint", {}));
    await f.settle();
    const destination = join(f.dir, "pruned-backup");
    const images = {
      async list() {
        return [];
      },
    };
    await backupExternal({
      destination,
      teams: [{ adapter: f.pgStore, teamId, images }],
    });
    const backup = await readExternalBackup(destination);
    assert.equal(backup.manifest.version, 7);
    const [entry] = backup.teams;
    assert.equal(entry.bundle.version, 3);
    const damaged = structuredClone(entry.bundle.payload);
    damaged.tables.sync_conflicts[0].resolution = randomUUID();
    assert.throws(
      () => verifyTransfer(sealTransfer(damaged)),
      /conflict marker/i,
    );
    const restored = openDatabase(join(f.dir, "restored.sqlite"));
    try {
      const sqlite = new SqliteDatabase(restored);
      await importTeam(sqlite, entry.bundle);
      assert.equal(stateHash(await sqlite.readState(teamId)), hash());
      assert.equal(
        restored.prepare("PRAGMA integrity_check").get().integrity_check,
        "ok",
      );
      assert.deepEqual(restored.prepare("PRAGMA foreign_key_check").all(), []);
    } finally {
      restored.close();
    }
    await team.query("CREATE DATABASE pruning_restore");
    const url = new URL(team.options.connectionString);
    url.pathname = "/pruning_restore";
    const pool = new Pool({ connectionString: url.href });
    try {
      await migratePostgres(pool, { scope: "team", teamId, initialize: true });
      const adapter = new PostgresDatabase(pool, { teamId });
      await restoreExternal({
        source: destination,
        teams: [
          {
            adapter,
            teamId,
            images,
            profileId: profile.profileId,
            installationId: env.INSTALLATION_ID,
          },
        ],
      });
      assert.equal(stateHash(await adapter.readState(teamId)), hash());
      assert.equal(
        (
          await pool.query(
            "SELECT count(*)::int n FROM graeboard.sync_conflict_summaries",
          )
        ).rows[0].n,
        0,
      );
    } finally {
      await pool.end();
    }
    await team.query("CREATE DATABASE pruning_checkpoint");
    await team.query("CREATE DATABASE pruning_control");
    const binding = (name) => {
      const copy = new URL(url);
      copy.pathname = "/" + name;
      return { connectionString: copy.href };
    };
    const checkpointEnv = {
      ...env,
      PG_TEAM: binding("pruning_checkpoint"),
      PG_CONTROL: binding("pruning_control"),
    };
    const checkpointDb = new Pool(checkpointEnv.PG_TEAM),
      checkpointControl = new Pool(checkpointEnv.PG_CONTROL);
    try {
      await migratePostgres(checkpointDb, {
        scope: "team",
        teamId,
        initialize: true,
      });
      await migratePostgres(checkpointControl, {
        scope: "control",
        initialize: true,
      });
      const result = await importCheckpoint(
        { env: checkpointEnv, admin() {} },
        { teamId, profileId: profile.profileId },
      );
      assert.equal(result.phase, "complete");
      const replica = new PostgresDatabase(checkpointDb, { teamId });
      assert.equal((await replica.readLink(teamId)).canonical_head, head());
      assert.equal(stateHash(await replica.readState(teamId)), hash());
    } finally {
      await Promise.all([checkpointDb.end(), checkpointControl.end()]);
    }
    const docPath = `/tasks/${tasks[0].id}/document`;
    const saveDocument = async (site, markdown) =>
      ok(
        await site(
          docPath,
          {
            operationId: randomUUID(),
            expectedRevision: ok(await site(docPath)).revision,
            markdown,
          },
          "PUT",
        ),
      );
    await saveDocument(inside, "original line");
    await f.settle();
    await saveDocument(inside, "internal edit");
    await saveDocument(outside, "external edit");
    await f.drain();
    await f.settle();
    const [docConflict] = await list(outside, "open");
    assert.ok(docConflict);
    const resolvedOp = await resolve(outside, docConflict, "submitted");
    await saveDocument(outside, "subsequent autosave");
    await f.settle();
    const finalState = await f.pgStore.readState(teamId);
    assert.equal(finalState.conflicts[docConflict.opId].resolution, resolvedOp);
    assert.equal(
      finalState.conflicts[docConflict.opId].kind,
      "resolved-pruned",
    );
    assert.equal(ok(await inside(docPath)).markdown, "subsequent autosave");
  },
);
