import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  sqliteFixture,
  postgresFixture,
} from "../../support/business-storage-fixture.mjs";
import { GitCliTransport } from "../../../server/sync/node/git-cli.mjs";
import { SyncService } from "../../../server/sync/core/service.mjs";
import { unpackSheetCloneData } from "../../../shared/sheet-clones/sheet-clone-sync-data.js";
import {
  canonical,
  digest,
  emptyState,
  stateHash,
  entityId,
} from "../../../server/sync/core/protocol.mjs";
import {
  encodeSnapshot,
  decodeSnapshot,
} from "../../../server/sync/core/snapshot.mjs";
import { makeOperation } from "../../../server/sync/core/operations.mjs";
import { boundStore } from "../../../worker/sync/sync-store.mjs";
import { SheetCloneBusinessService } from "../../../server/storage/sheet-clones/sheet-clone-service.mjs";
import { PostgresSheetCloneRepository } from "../../../worker/storage/sheet-clones/postgres-sheet-clones.mjs";
import {
  applicationEntities,
  carriedPending,
  upgradeState,
} from "../../../server/sync/core/versions.mjs";

function store(f, head, state = f.state) {
  return {
    state,
    pending: [],
    commits: [],
    link: { ...f.link, canonical_head: head, mode: "paused" },
    acquire() {
      return true;
    },
    release() {},
    readLink() {
      return this.link;
    },
    readState() {
      return this.state;
    },
    readPending() {
      return this.pending;
    },
    commitCanonical(expected, next, state, ack, options = {}) {
      assert.equal(this.link.canonical_head, expected);
      this.state = state;
      this.link.canonical_head = next;
      if (options.carryPending)
        this.pending = carriedPending(this.pending, options.carryPending);
      this.pending = this.pending.filter((op) => !ack.includes(op.opId));
      this.commits.push(next);
    },
    finishImport() {
      this.link.mode = "active";
    },
    setError(error) {
      this.error = error;
    },
  };
}
async function repository(t, f) {
  const dir = mkdtempSync(join(tmpdir(), "gb-v2-transition-")),
    remote = join(dir, "remote.git");
  execFileSync("git", ["init", "--bare", remote], { stdio: "ignore" });
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const transport = new GitCliTransport({
    directory: join(dir, "cache.git"),
    repository: remote,
    allowLocal: true,
  });
  const path = `snapshots/${randomUUID()}.json.gz`,
    bytes = encodeSnapshot({ state: f.state, hash: stateHash(f.state) });
  const head = await transport.createCandidate(null, {
    [path]: bytes,
    "manifest.json": canonical({
      protocol: 1,
      reducer: 1,
      teamId: f.teamId,
      repoId: f.link.repo_id,
      bootstrapId: f.link.bootstrap_id,
      genesis: path,
      genesisHash: digest(bytes),
    }),
  });
  assert.equal(await transport.publish(head, null), true);
  return { transport, head };
}

// Protocol 5 is what a new transition makes; protocol 4 transitions already in
// a repository are still read, so both are exercised.
for (const target of [4, 5, 6])
  test(`A3/A6 two paused peers perform one immutable protocol ${target} transition and reject unsupported readers without advancing cursors`, async (t) => {
    const f = sqliteFixture(t);
    if (target === 6) f.state = upgradeState(f.state, 5);
    const { transport, head } = await repository(t, f),
      identity = { teamId: f.teamId, repoId: f.link.repo_id };
    const a = store(f, head),
      b = store(f, head),
      legacy = store(f, head),
      service = new SyncService({ transport, store: a, identity }),
      peer = new SyncService({ transport, store: b, identity }),
      old = new SyncService({
        transport,
        store: legacy,
        identity,
        maxProtocol: target - 1,
      }),
      options = {
        expectedHead: head,
        expectedHash: stateHash(f.state),
        peersStopped: true,
      };
    await assert.rejects(
      service.upgrade({ ...options, peersStopped: false }),
      (error) => error.status === 400,
    );
    const published = await service.upgrade({ ...options, target });
    assert.equal(published.protocol, target);
    const repeated = await service.upgrade({ ...options, target });
    assert.equal(repeated.upgraded, false);
    assert.equal(repeated.head, published.head);
    await assert.rejects(
      service.upgrade({ ...options, target, expectedHash: "0".repeat(64) }),
      (error) => error.code === "SYNC_UPGRADE_HEAD",
    );
    assert.notEqual(published.head, head);
    assert.equal(a.link.mode, "paused");
    await assert.rejects(old.receive(legacy.link, published.head), /protocol/i);
    assert.equal(legacy.link.canonical_head, head);
    assert.equal(stateHash(legacy.state), options.expectedHash);
    const id = entityId("cell", [f.taskId, "title"]),
      previous = f.state.entities[id];
    b.pending.push(
      makeOperation({
        link: f.link,
        actorRef: f.user.id,
        before: { [id]: previous },
        after: {
          [id]: {
            ...previous,
            payload: { ...previous.payload, value: "held input" },
          },
        },
      }),
    );
    const held = canonical(b.pending);
    await assert.rejects(peer.upgrade({ ...options, target }), /pending\/held/);
    assert.equal(canonical(b.pending), held);
    assert.equal(b.link.canonical_head, head);
    b.pending = [];
    const received = await peer.upgrade({ ...options, target });
    assert.equal(received.received, true);
    assert.equal(received.head, published.head);
    assert.equal(stateHash(a.state), stateHash(b.state));
    assert.equal(b.link.mode, "paused");
    const added = await service.verifyFiles(
        await transport.readCommit(published.head),
        head,
      ),
      event = added.find((file) => file.path.startsWith("events/")),
      envelope = JSON.parse(
        await transport.readFile(published.head, event.path),
      );
    if (target === 6) {
      assert.equal(envelope.previousPath, undefined);
      assert.equal(
        added.filter(({ path }) => path.startsWith("snapshots/")).length,
        1,
      );
      const tampered = await transport.createCandidate(head, {
        [event.path]: canonical({
          ...envelope,
          pruning: { ...envelope.pruning, hash: "0".repeat(64) },
        }),
        [envelope.path]: await transport.readFile(
          published.head,
          envelope.path,
        ),
      });
      const untouched = store(f, head);
      const verifying = new SyncService({
        transport,
        store: untouched,
        identity,
      });
      await assert.rejects(
        verifying.receive(untouched.link, tampered),
        /manifest mismatch/,
      );
      assert.equal(untouched.link.canonical_head, head);
      assert.equal(untouched.commits.length, 0);
    } else {
      assert.equal(
        stateHash(
          decodeSnapshot(
            await transport.readFile(published.head, envelope.previousPath),
          ).state,
        ),
        options.expectedHash,
      );
    }
    const again = await service.upgrade({
      ...options,
      target,
      expectedHead: published.head,
      expectedHash: published.stateHash,
    });
    assert.equal(again.upgraded, false);
    assert.equal(await transport.readHead(), published.head);
    a.link.mode = "active";
    await service.checkpoint();
    const fresh = store(f, null, emptyState());
    fresh.link.mode = "importing";
    const imported = new SyncService({ transport, store: fresh, identity });
    await imported.run({
      receiveOnly: true,
      updateStatus: false,
      loadCheckpoint: true,
    });
    assert.equal(stateHash(fresh.state), stateHash(a.state));
    assert.equal(fresh.link.canonical_head, await transport.readHead());
    const oldFresh = store(f, null, emptyState());
    oldFresh.link.mode = "importing";
    const oldImporter = new SyncService({
      transport,
      store: oldFresh,
      identity,
      maxProtocol: target - 1,
    });
    await assert.rejects(
      oldImporter.run({
        receiveOnly: true,
        updateStatus: false,
        loadCheckpoint: true,
      }),
      /protocol/i,
    );
    assert.equal(oldFresh.link.canonical_head, null);
    assert.equal(stateHash(oldFresh.state), stateHash(emptyState()));
  });

test("a paused receiver carries its saved commands across a pruning transition its peer has already built on", async (t) => {
  const f = sqliteFixture(t);
  f.state = upgradeState(f.state, 5);
  const { transport, head } = await repository(t, f),
    identity = { teamId: f.teamId, repoId: f.link.repo_id };
  const a = store(f, head),
    b = Object.assign(store(f, head), { carryPending: true }),
    service = new SyncService({ transport, store: a, identity }),
    peer = new SyncService({ transport, store: b, identity }),
    options = {
      expectedHead: head,
      expectedHash: stateHash(f.state),
      peersStopped: true,
      target: 6,
    };
  const edit = (field, value, protocol, extra = {}) => {
    const id = entityId("cell", [f.taskId, field]),
      previous = f.state.entities[id];
    return {
      ...makeOperation({
        link: { ...f.link, protocol },
        actorRef: f.user.id,
        before: { [id]: previous },
        after: {
          [id]: { ...previous, payload: { ...previous.payload, value } },
        },
      }),
      ...extra,
    };
  };
  const value = (state, field) =>
    state.entities[entityId("cell", [f.taskId, field])].payload.value;
  // The peer makes the transition, resumes and publishes on top of it while
  // this site still holds a command it saved under protocol 5.
  const published = await service.upgrade(options);
  a.link.mode = "active";
  a.pending.push(edit("description", "after the transition", 6));
  await service.run({ updateStatus: false });
  const remote = await transport.readHead();
  assert.notEqual(remote, published.head);
  const saved = edit("title", "saved before the transition", 5);
  // A resolution is not carried, and nothing changes.
  b.pending.push(saved, edit("owner", "x", 5, { resolves: [randomUUID()] }));
  const held = canonical(b.pending);
  await assert.rejects(
    peer.upgrade(options),
    (error) => error.code === "SYNC_TRANSITION_PENDING",
  );
  assert.equal(canonical(b.pending), held);
  assert.equal(b.link.canonical_head, head);
  // A store that cannot rewrite its queue still refuses.
  b.pending = [saved];
  b.carryPending = false;
  await assert.rejects(peer.upgrade(options), /pending\/held/);
  assert.equal(b.link.canonical_head, head);
  b.carryPending = true;
  const received = await peer.upgrade(options);
  assert.deepEqual(
    [received.head, received.received, received.upgraded, received.carried],
    [published.head, true, true, 1],
  );
  assert.equal(received.stateHash, published.stateHash);
  assert.equal(stateHash(b.state), published.stateHash);
  assert.equal(b.link.canonical_head, published.head);
  assert.equal(b.link.mode, "paused");
  assert.deepEqual(b.pending, [{ ...saved, protocol: 6, reducer: 6 }]);
  // The original command repeats safely with the queue it carried.
  const repeated = await peer.upgrade(options);
  assert.deepEqual([repeated.head, repeated.upgraded], [published.head, false]);
  assert.equal(b.pending.length, 1);
  // Resumed, it receives what the peer published meanwhile and publishes the
  // carried command as a protocol 6 one.
  b.link.mode = "active";
  await peer.run({ updateStatus: false });
  assert.deepEqual(b.pending, []);
  await service.run({ updateStatus: false });
  assert.equal(a.link.canonical_head, b.link.canonical_head);
  assert.notEqual(a.link.canonical_head, remote);
  assert.equal(stateHash(a.state), stateHash(b.state));
  assert.equal(value(a.state, "title"), "saved before the transition");
  assert.equal(value(b.state, "description"), "after the transition");
  assert.equal(a.state.receipts[saved.opId].result, "applied");
});

test("A3/A6 actual PostgreSQL receiver validates paused transition then publishes ordinary protocol 4 sheetClone edits", async (t) => {
  const f = await postgresFixture(t);
  if (!f) return;
  const { transport, head } = await repository(t, f),
    identity = { teamId: f.teamId, repoId: f.link.repo_id };
  await f.adapter.withTeamTransaction(f.teamId, (tx) =>
    tx.query("UPDATE team_sync_links SET canonical_head=$2 WHERE team_id=$1", [
      f.teamId,
      head,
    ]),
  );
  const node = store(f, head),
    publisher = new SyncService({ transport, store: node, identity });
  const peer = new SyncService({
    transport,
    store: boundStore(f.adapter, f.teamId),
    identity,
  });
  const options = {
    expectedHead: head,
    expectedHash: stateHash(f.state),
    peersStopped: true,
  };
  await publisher.upgrade(options);
  await peer.upgrade(options);
  assert.equal((await f.adapter.readLink(f.teamId)).mode, "paused");
  assert.equal(
    stateHash(await f.adapter.readState(f.teamId)),
    stateHash(node.state),
  );
  const sheetClones = new SheetCloneBusinessService(
      new PostgresSheetCloneRepository({ context: f.makeContext() }),
      f.user,
    ),
    before = await sheetClones.read(f.sheetCloneId);
  await sheetClones.edit(f.sheetCloneId, {
    operationId: randomUUID(),
    revision: before.revision,
    operations: [
      {
        kind: "cells",
        at: new Date().toISOString(),
        changes: [
          {
            taskId: f.taskId,
            key: "title",
            value: "PG v2 edit",
            expectedVersion: before.tasks[0].cells.title.version,
          },
        ],
      },
    ],
  });
  await f.adapter.withTeamTransaction(f.teamId, (tx) =>
    tx.query("UPDATE team_sync_links SET mode='active' WHERE team_id=$1", [
      f.teamId,
    ]),
  );
  await peer.run({ updateStatus: false });
  node.link.mode = "active";
  await publisher.run({ receiveOnly: true, updateStatus: false });
  assert.equal((await f.adapter.readPending(f.teamId)).length, 0);
  assert.equal(
    stateHash(await f.adapter.readState(f.teamId)),
    stateHash(node.state),
  );
  assert.equal(
    unpackSheetCloneData(
      applicationEntities(node.state.entities)[
        entityId("sheetClone", [f.sheetCloneId])
      ].payload.data,
    ).tasks[0].cells.title.value,
    "PG v2 edit",
  );
  assert.equal(
    node.state.entities[entityId("cell", [f.taskId, "title"])].payload.value,
    "initial",
  );
});
