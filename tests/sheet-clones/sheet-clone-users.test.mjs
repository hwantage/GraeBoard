import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { defaultView } from "../../shared/domain.js";
import { unpack } from "../../shared/formatting/compact.js";
import { sheetCloneUsers } from "../../shared/sheet-clones/sheet-clone-users.js";
import {
  packSheetCloneData,
  unpackSheetCloneData,
} from "../../shared/sheet-clones/sheet-clone-sync-data.js";
import { SheetCloneBusinessService } from "../../server/storage/sheet-clones/sheet-clone-service.mjs";
import { entityId } from "../../server/sync/core/protocol.mjs";
import { reduceMany } from "../../server/sync/core/reducer.mjs";
import { upgradeState } from "../../server/sync/core/versions.mjs";
import { localAfterImage } from "../../server/sync/node/entities.mjs";
import { PostgresSheetCloneRepository } from "../../worker/storage/sheet-clones/postgres-sheet-clones.mjs";
import { PostgresHistoryRepository } from "../../worker/storage/history/postgres-history.mjs";
import { PostgresDocumentBrowserRepository } from "../../worker/storage/documents/postgres-document-browser.mjs";
import { PostgresTransferRepository } from "../../worker/storage/transfer/postgres-transfer.mjs";
import {
  sqliteFixture,
  postgresFixture,
} from "../support/business-storage-fixture.mjs";

// Old external copies included unrelated people. The corresponding SQLite
// snapshot already contains only the referenced owner.
function legacy(t, protocol) {
  const f = sqliteFixture(t);
  const key = entityId("sheetClone", [f.sheetCloneId]);
  const payload = f.state.entities[key].payload;
  const data = unpackSheetCloneData(payload.data);
  const unused = { id: randomUUID(), name: "Unused" };
  const users = [unused, ...data.users];
  payload.data = packSheetCloneData({ ...data, users });
  if (protocol === 4) f.state = upgradeState(f.state, 4);
  if (protocol >= 5) f.state = upgradeState(f.state, 5);
  if (protocol === 6) f.state = upgradeState(f.state, 6);
  f.adapter.withTeamTransaction(f.teamId, (tx) =>
    tx.sync.writeState(f.state, f.link.canonical_head),
  );
  f.db.syncCapture.refresh();
  return { f, key, users, unused, data };
}

for (const protocol of [3, 4, 5, 6])
  test(`legacy copy on protocol ${protocol}: reconnect, successive filter saves and delete keep the shared base`, async (t) => {
    const { f, key, users, data } = legacy(t, protocol);
    const service = new SheetCloneBusinessService(
      f.app.locals.sheetCloneRepository,
      f.user,
    );
    const after = localAfterImage(f.db, f.link, f.state.entities);
    assert.deepEqual(after[key].payload, f.state.entities[key].payload);
    for (const progress of [["완료", ""], ["완료"]]) {
      const copy = service.read(f.sheetCloneId);
      assert.deepEqual(
        copy.users.map(({ id, name }) => ({ id, name })),
        data.users,
      );
      await service.edit(f.sheetCloneId, {
        operationId: randomUUID(),
        revision: copy.revision,
        view: {
          ...copy.view,
          propertyFilters: { progress },
          propertyFilterModes: { progress: "exclude" },
        },
        operations: [],
      });
    }
    service.remove({ teamId: f.teamId, ids: [f.sheetCloneId] });
    const pending = f.adapter.readPending(f.teamId);
    assert.equal(pending.length, 3);
    const identity = { teamId: f.teamId, repoId: f.link.repo_id };
    const result = reduceMany(f.state, pending, identity);
    for (const op of pending) {
      assert.equal(op.protocol, protocol);
      const parent = op.changes.find((c) => c.entity === "sheetClone");
      assert.deepEqual(unpackSheetCloneData(parent.base.data).users, users);
      assert.equal(
        result.receipts[op.opId].result,
        "applied",
        result.conflicts[op.opId]?.reason,
      );
    }
    assert.equal(result.entities[key].deleted, true);
    const other = structuredClone(f.state);
    const payload = other.entities[key].payload;
    const original = unpackSheetCloneData(payload.data);
    original.view.propertyFilters = { progress: ["진행"] };
    payload.data = packSheetCloneData(original);
    const conflict = reduceMany(other, [pending[0]], identity);
    assert.equal(conflict.receipts[pending[0].opId].result, "conflict");
  });

test("removing the last assignment updates the roster and the next save uses the pending result", async (t) => {
  const { f, key, users } = legacy(t, 6);
  const service = new SheetCloneBusinessService(
    f.app.locals.sheetCloneRepository,
    f.user,
  );
  const copy = service.read(f.sheetCloneId);
  const removed = await service.edit(f.sheetCloneId, {
    operationId: randomUUID(),
    revision: copy.revision,
    operations: [
      {
        kind: "cells",
        at: new Date().toISOString(),
        changes: [
          {
            key: "owner",
            taskId: f.taskId,
            value: "",
            expectedVersion: copy.tasks[0].cells.owner.version,
          },
        ],
      },
    ],
  });
  assert.deepEqual(removed.users, []);
  await service.edit(f.sheetCloneId, {
    operationId: randomUUID(),
    revision: removed.revision,
    operations: [],
    view: { ...copy.view, propertyFilters: { owner: [f.user.id] } },
  });
  const pending = f.adapter.readPending(f.teamId);
  const parents = pending.map((op) =>
    op.changes.find((c) => c.entity === "sheetClone"),
  );
  assert.deepEqual(parents[0].base.data.users, users);
  assert.deepEqual(parents[0].desired.data.users, []);
  assert.deepEqual(parents[1].base.data.users, []);
  const state = reduceMany(f.state, pending, {
    teamId: f.teamId,
    repoId: f.link.repo_id,
  });
  assert.deepEqual(state.conflicts, {});
  assert.deepEqual(state.entities[key].payload.data.users, users.slice(1));
});

test("a real change to a saved name is not masked by an extra user", async (t) => {
  const { f, key } = legacy(t, 6);
  f.state.entities[key].payload.data.users[1].name = "Changed";
  f.adapter.withTeamTransaction(f.teamId, (tx) =>
    tx.sync.writeState(f.state, f.link.canonical_head),
  );
  const service = new SheetCloneBusinessService(
    f.app.locals.sheetCloneRepository,
    f.user,
  );
  const copy = service.read(f.sheetCloneId);
  await service.edit(f.sheetCloneId, {
    operationId: randomUUID(),
    revision: copy.revision,
    view: { ...copy.view, propertyFilters: { progress: ["완료"] } },
    operations: [],
  });
  const [op] = f.adapter.readPending(f.teamId);
  const result = reduceMany(f.state, [op], {
    teamId: f.teamId,
    repoId: f.link.repo_id,
  });
  assert.equal(result.receipts[op.opId].result, "conflict");
});

test("PG partial edits keep untouched owners, drop unrelated people and restore a deleted owner's name", async (t) => {
  const { f, data, unused } = legacy(t, 6);
  const pg = await postgresFixture(t, f);
  if (!pg) return;
  const service = new SheetCloneBusinessService(
    new PostgresSheetCloneRepository({ context: pg.createContext() }),
    f.user,
  );
  const read = () => service.read(f.sheetCloneId);
  const edit = async (operations, view) =>
    service.edit(
      f.sheetCloneId,
      {
        operationId: randomUUID(),
        revision: (await read()).revision,
        operations,
        ...(view ? { view } : {}),
      },
      { changes: "1" },
    );
  const opened = await read();
  assert.deepEqual(opened.users, data.users);
  await pg.control.query(
    "UPDATE graeboard.users SET name='New name' WHERE id=$1",
    [f.user.id],
  );
  const detail = await new PostgresDocumentBrowserRepository({
    context: pg.createContext(),
  }).task(f.user, {
    teamId: f.teamId,
    year: 2026,
    source: f.sheetCloneId,
    taskId: f.taskId,
  });
  assert.equal(
    detail.users.find((u) => u.id === f.user.id).teamRoles[f.teamId],
    "lead",
  );
  assert.equal(
    detail.users.find((u) => u.id === f.user.id).name,
    data.users[0].name,
  );
  assert.ok(!detail.users.some((u) => u.id === unused.id));
  const download = await new PostgresTransferRepository({
    context: pg.createContext(),
  }).export(f.user, {
    teamId: f.teamId,
    year: 2026,
    format: "json",
    scope: "all",
    sheetCloneId: f.sheetCloneId,
    revision: opened.revision,
  });
  assert.deepEqual(unpack(JSON.parse(download.body)).users, data.users);
  const at = new Date().toISOString();
  await assert.rejects(
    edit([
      {
        kind: "cells",
        at,
        changes: [
          {
            taskId: f.taskId,
            key: "owner",
            value: unused.id,
            expectedVersion: data.tasks[0].cells.owner.version,
          },
        ],
      },
    ]),
    /선택할 수 없는 팀원/,
  );
  const view = {
    ...defaultView(2026),
    propertyFilters: { progress: ["완료"] },
  };
  assert.deepEqual((await edit([], view)).users, data.users);
  const stored = async (id = f.sheetCloneId) =>
    JSON.parse(
      (
        await pg.pool.query(
          "SELECT payload FROM graeboard.site_entities WHERE entity='sheetClone' AND entity_key=$1",
          [JSON.stringify([id])],
        )
      ).rows[0].payload,
    ).data.users;
  assert.deepEqual(await stored(), data.users);
  const removed = await edit([{ kind: "delete", at, taskIds: [f.taskId] }]);
  assert.deepEqual(removed.users, []);
  assert.deepEqual(await stored(), []);
  const history = new PostgresHistoryRepository({
    context: pg.createContext(),
  });
  const { entries } = await history.query(f.user, {
    teamId: f.teamId,
    sheetId: f.sheetCloneId,
  });
  const entry = entries.find((e) => e.restorableTaskIds.includes(f.taskId));
  await history.restore(f.user, entry.id, { revision: removed.revision });
  assert.deepEqual((await read()).users, data.users);
  const newCopy = await service.create({
    id: randomUUID(),
    teamId: f.teamId,
    year: 2026,
    name: "Empty",
    referenceDate: "2026-12-21",
    taskIds: [],
    view: defaultView(2026),
  });
  assert.deepEqual((await service.read(newCopy.id)).users, []);
  assert.deepEqual(await stored(newCopy.id), []);
  const duplicate = await service.create({
    id: randomUUID(),
    teamId: f.teamId,
    year: 2026,
    name: "Duplicate",
    referenceDate: "2026-12-21",
    sourceId: f.sheetCloneId,
    taskIds: [],
    view: defaultView(2026),
  });
  assert.deepEqual(await stored(duplicate.id), data.users);
});

test("an archived member column and a filter alone retain names, with snapshot names first", () => {
  const people = ["old", "filter", "unused"].map((name) => ({
    id: randomUUID(),
    name,
  }));
  const data = {
    settings: {
      properties: [
        {
          id: "reviewer",
          name: "Review",
          kind: "member",
          archived: true,
          values: [],
        },
      ],
    },
    users: [...people, { ...people[0], name: "current" }],
    tasks: [{ cells: { reviewer: { value: [people[0].id] } } }],
    view: { propertyFilters: { owner: [people[1].id] } },
  };
  assert.deepEqual(sheetCloneUsers(data), people.slice(0, 2));
});
