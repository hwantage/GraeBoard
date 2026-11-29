import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase, json } from "../../../server/db.mjs";
import { DEFAULT_SETTINGS } from "../../../shared/domain.js";
import { sqliteTeamStore } from "../../../server/storage/sqlite.mjs";
import { materializeEntity } from "../../../server/sync/node/entities.mjs";
import { MaintenanceService } from "../../../server/sync/core/maintenance.mjs";
import { sqliteMaintenanceAdapter } from "../../../server/sync/node/maintenance-sqlite.mjs";
import {
  canonical,
  digest,
  entityId,
  stateHash,
  protocolMarker,
  PROTOCOL,
} from "../../../server/sync/core/protocol.mjs";
import {
  activeImageReferences,
  isExcluded,
  retentionId,
} from "../../../server/sync/core/retention.mjs";
import { makeOperation } from "../../../server/sync/core/operations.mjs";
import { recoverMaintenanceJob } from "../../../scripts/sync/sync-maintenance-recover.mjs";

function fixture(t, options = {}) {
  const db = openDatabase(options.databasePath || ":memory:"),
    teamId = randomUUID(),
    siteId = randomUUID(),
    actorId = randomUUID();
  db.prepare("INSERT INTO teams VALUES(?,?,?)").run(
    teamId,
    "Maintenance",
    json(DEFAULT_SETTINGS),
  );
  db.prepare(
    "INSERT INTO users(id,username,name,password,system_role,created_at) VALUES(?,?,?,'!','admin',?)",
  ).run(actorId, "maintenance@example.com", "관리자", new Date().toISOString());
  t.after(() => db.close());
  const store = sqliteTeamStore(db, teamId);
  store.writeLink({
    repo_id: "repo",
    bootstrap_id: "bootstrap",
    installation_id: siteId,
    writer_epoch: "writer",
    profile_id: "profile",
    mode: "active",
    canonical_head: "canonical",
    updated_at: new Date().toISOString(),
  });
  // Every C names its protocol.
  store.putEntity(protocolMarker(PROTOCOL, "protocol-marker"));
  const files = new Map(),
    archive = new Map(),
    created = new Map();
  const images = {
    list: () =>
      [...files].map(([url, data]) => ({
        url,
        size: data.length,
        createdAt: created.get(url),
      })),
    has: (url) => files.has(url),
    read: (url) => files.get(url),
    install: (url, bytes) => files.set(url, bytes),
    remove: (url) => files.delete(url),
  };
  const transport = {
    readFile: (_head, path) => archive.get(path) || null,
    readHead: () => "canonical",
    verifyReachable: (ancestor, head) => ancestor === head,
  };
  const adapter = sqliteMaintenanceAdapter({ db, teamId, siteId });
  const service = new MaintenanceService({
    teamId,
    siteId,
    siteName: "내부 서버",
    teamName: "Maintenance",
    adapter,
    images,
    transport,
    now: () => Date.parse("2026-10-27T00:00:00Z"),
    ...options,
  });
  const image = (name, { archived = true, young = false } = {}) => {
    const bytes = new TextEncoder().encode(name),
      url = `/api/document-images/${teamId}/${digest(bytes)}.webp`;
    files.set(url, bytes);
    created.set(url, young ? "2026-10-26T23:59:00Z" : "2025-01-01T00:00:00Z");
    if (archived)
      archive.set(url.replace("/api/document-images/", "images/"), bytes);
    return url;
  };
  const document = (id, year, urls = []) => {
    const record = {
      entity: "document",
      key: ["annual", String(year), id],
      generation: "generation-" + id,
      version: "version-" + id,
      payload: {
        title: id,
        position: 0,
        markdown: urls.map((url) => `![image](${url})`).join("\n"),
      },
      deleted: false,
    };
    store.putEntity(record);
    materializeEntity(db, teamId, record, { actorId });
    return record;
  };
  return {
    db,
    teamId,
    siteId,
    actorId,
    store,
    files,
    archive,
    images,
    adapter,
    transport,
    service,
    image,
    document,
  };
}

test("a cached image is not sufficient when the remote archive history was replaced", async (t) => {
  const f = fixture(t);
  f.document("doc", 2025, [f.image("archive")]);
  f.transport.readHead = () => "replaced-head";
  await assert.rejects(
    f.service.preview({ kind: "year", year: 2025 }, f.actorId),
    /Git 이력이 변경/,
  );
  assert.equal(f.files.size, 1);
  assert.equal(f.store.readExclusions().length, 0);
});

test("audit-only image references are protected until explicit history cleanup", async (t) => {
  const f = fixture(t),
    url = f.image("audit-only"),
    id = randomUUID();
  f.db
    .prepare(
      "INSERT INTO audit(id,team_id,actor_id,action,target,before_json,created_at) VALUES(?,?,?,'sheet-clone-edit',?,?,?)",
    )
    .run(
      id,
      f.teamId,
      f.actorId,
      randomUUID(),
      json({ deletedTasks: [{ documents: [{ markdown: `![old](${url})` }] }] }),
      "2025-01-01T00:00:00Z",
    );
  const protectedPreview = await f.service.preview(
    { kind: "images" },
    f.actorId,
  );
  assert.equal(protectedPreview.images.count, 0);
  assert.ok(
    protectedPreview.protected.some(
      (row) => row.reason.includes("복원 이력") && row.count === 1,
    ),
  );
  f.db.prepare("DELETE FROM audit WHERE id=?").run(id);
  const afterHistoryCleanup = await f.service.preview(
    { kind: "images" },
    f.actorId,
  );
  assert.equal(afterHistoryCleanup.images.count, 1);
  assert.notEqual(afterHistoryCleanup.revision, protectedPreview.revision);
});

test("T11 local cleanup protects shared, pending, conflicting, recent and unarchived image references", async (t) => {
  const f = fixture(t),
    removable = f.image("remove"),
    shared = f.image("shared"),
    pending = f.image("pending"),
    conflict = f.image("conflict"),
    young = f.image("young", { young: true }),
    unarchived = f.image("unarchived", { archived: false });
  const hidden = f.document("hidden", 2025, [
    removable,
    shared,
    pending,
    conflict,
    young,
    unarchived,
  ]);
  const visible = f.document("visible", 2026, [shared]);
  const changed = {
    ...visible,
    payload: {
      ...visible.payload,
      markdown: `![image](${shared})\n![pending](${pending})`,
    },
  };
  const operation = makeOperation({
    link: f.store.readLink(),
    actorRef: f.actorId,
    before: { [entityId("document", visible.key)]: visible },
    after: { [entityId("document", visible.key)]: changed },
  });
  f.store.enqueue(operation);
  f.db
    .prepare(
      "INSERT INTO sync_conflicts(team_id,conflict_id,op_id,payload,resolution) VALUES(?,?,?,?,NULL)",
    )
    .run(
      f.teamId,
      "conflict",
      "old-op",
      canonical({
        conflictId: "conflict",
        opId: "old-op",
        operation: {
          changes: [
            {
              entity: "document",
              desired: { markdown: `![conflict](${conflict})` },
            },
          ],
        },
        resolution: null,
      }),
    );
  const beforeState = stateHash(f.store.readState()),
    beforePending = canonical(f.store.readPending());
  const preview = await f.service.preview(
    { kind: "year", year: 2025 },
    f.actorId,
  );
  assert.equal(preview.images.count, 1);
  assert.deepEqual(preview.protected.map((row) => row.count).sort(), [1, 1, 3]);
  const result = await f.service.execute(
    { token: preview.token, confirmed: true },
    f.actorId,
  );
  assert.equal(result.phase, "complete");
  assert.equal(result.deleted.count, 1);
  assert.equal(f.files.has(removable), false);
  for (const url of [shared, pending, conflict, young, unarchived])
    assert.ok(f.files.has(url));
  assert.equal(stateHash(f.store.readState()), beforeState);
  assert.equal(canonical(f.store.readPending()), beforePending);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM annual_memos").get().n, 2);
  const exclusions = f.store.readExclusions(f.siteId);
  assert.equal(isExcluded(hidden, f.store.readState(), exclusions), true);
  assert.equal(isExcluded(visible, f.store.readState(), exclusions), false);
});

test("T11 restoration installs archived images before removing L and advances stale edit revisions", async (t) => {
  const f = fixture(t),
    url = f.image("restore"),
    doc = f.document("doc", 2025, [url]);
  const revision = () =>
    f.db.prepare("SELECT revision FROM annual_memos WHERE id=?").get("doc")
      .revision;
  const before = revision(),
    original = stateHash(f.store.readState());
  const preview = await f.service.preview(
    {
      kind: "document",
      entity: "document",
      key: doc.key,
      generation: doc.generation,
    },
    f.actorId,
  );
  await f.service.execute({ token: preview.token, confirmed: true }, f.actorId);
  const afterCleanup = revision();
  assert.ok(afterCleanup > before);
  const [retention] = f.store.readExclusions();
  assert.equal(f.files.has(url), false);
  const install = f.images.install;
  f.images.install = (url, bytes) => {
    assert.equal(f.store.readExclusions().length, 1);
    install(url, bytes);
  };
  const result = await f.service.restore(
    {
      retentionId: retentionId(retention),
      expectedRevision: retention.revision,
    },
    f.actorId,
  );
  assert.equal(result.phase, "complete");
  assert.equal(f.files.has(url), true);
  assert.deepEqual(f.store.readExclusions(), []);
  assert.ok(revision() > afterCleanup);
  assert.equal(stateHash(f.store.readState()), original);
});

test("preview is bound to actor, fresh data, expiry and exclusive backup/sync ownership", async (t) => {
  const f = fixture(t);
  f.document("doc", 2025, [f.image("a")]);
  let preview = await f.service.preview(
    { kind: "year", year: 2025 },
    f.actorId,
  );
  await assert.rejects(
    f.service.execute({ token: preview.token, confirmed: true }, "other"),
    /만료/,
  );
  f.store.writeLink({ generation: 1 });
  await assert.rejects(
    f.service.execute({ token: preview.token, confirmed: true }, f.actorId),
    /자료가 변경/,
  );
  preview = await f.service.preview({ kind: "year", year: 2025 }, f.actorId);
  f.db
    .prepare("INSERT INTO site_maintenance_jobs VALUES(?,?,?,?,?,?,?)")
    .run("backup", f.teamId, "backup", "running", "{}", "{}", "now");
  await assert.rejects(
    f.service.execute({ token: preview.token, confirmed: true }, f.actorId),
    /백업/,
  );
  f.db
    .prepare(
      "UPDATE site_maintenance_jobs SET phase='complete' WHERE job_id='backup'",
    )
    .run();
  f.store.writeLink({
    lease_owner: "sync",
    lease_until: Date.parse("2027-01-01"),
  });
  await assert.rejects(
    f.service.execute({ token: preview.token, confirmed: true }, f.actorId),
    /동기화 실행/,
  );
  f.store.writeLink({ lease_owner: null, lease_until: null });
  const job = await f.adapter.readJob(preview.token);
  job.manifest.expiresAt = 0;
  f.db
    .prepare("UPDATE site_maintenance_jobs SET manifest=? WHERE job_id=?")
    .run(canonical(job.manifest), job.jobId);
  await assert.rejects(
    f.service.execute({ token: preview.token, confirmed: true }, f.actorId),
    /만료/,
  );
  assert.equal(f.files.size, 1);
  assert.equal(f.store.readExclusions().length, 0);
});

test("deletion chunks are resumable and archive failure never exposes missing local data", async (t) => {
  const f = fixture(t, { chunkSize: 1 }),
    first = f.image("first"),
    second = f.image("second");
  f.document("doc", 2025, [first, second]);
  const preview = await f.service.preview(
    { kind: "year", year: 2025 },
    f.actorId,
  );
  const path = first.replace("/api/document-images/", "images/"),
    archive = f.archive.get(path);
  f.archive.delete(path);
  await assert.rejects(
    f.service.execute({ token: preview.token, confirmed: true }, f.actorId),
    /보관 사본/,
  );
  assert.equal(f.files.size, 2);
  assert.equal(f.store.readExclusions().length, 0);
  assert.equal((await f.adapter.readJob(preview.token)).phase, "failed");
  f.archive.set(path, archive);
  const verifying = await f.service.resume(preview.token);
  assert.equal(verifying.phase, "verifying");
  assert.equal(verifying.deleted.count, 0);
  assert.equal(f.store.readExclusions().length, 0);
  const result = await f.service.resume(preview.token);
  assert.equal(result.hasMore, true);
  assert.equal(result.deleted.count, 1);
  const current = await f.adapter.readJob(preview.token);
  assert.equal(current.phase, "deleting");
  const [retention] = f.store.readExclusions();
  await assert.rejects(
    f.service.restore(
      {
        retentionId: retentionId(retention),
        expectedRevision: retention.revision,
      },
      f.actorId,
    ),
    /다른 정리/,
  );
  const done = await f.service.resume(preview.token);
  assert.equal(done.phase, "complete");
  assert.equal(done.deleted.count, 2);
  assert.equal(f.files.size, 0);
  await assert.rejects(f.service.resume(preview.token), /계속할/);
});

test("an active executor cannot be stolen just because a clock lease expired", async (t) => {
  const f = fixture(t);
  f.document("doc", 2025, [f.image("a")]);
  const preview = await f.service.preview(
      { kind: "year", year: 2025 },
      f.actorId,
    ),
    job = await f.adapter.readJob(preview.token);
  await f.adapter.begin(job, {
    actorId: f.actorId,
    now: 1,
    revision: preview.revision,
  });
  await f.adapter.claim(job.jobId, "first-executor", 1);
  await assert.rejects(
    Promise.resolve().then(() =>
      f.adapter.claim(job.jobId, "second-executor", 100000000),
    ),
    /이미 실행/,
  );
  const canonicalBefore = stateHash(f.store.readState());
  assert.throws(
    () => recoverMaintenanceJob(f.db, { jobId: job.jobId }),
    /confirm-drained/,
  );
  const dry = recoverMaintenanceJob(f.db, { jobId: job.jobId, dryRun: true });
  assert.equal(dry.dryRun, true);
  assert.equal(
    (await f.adapter.readJob(job.jobId)).progress.owner,
    "first-executor",
  );
  const recovered = recoverMaintenanceJob(f.db, {
    jobId: job.jobId,
    confirmedDrained: true,
  });
  assert.equal(recovered.phase, "failed");
  assert.equal((await f.adapter.readJob(job.jobId)).progress.owner, undefined);
  assert.equal((await f.adapter.listJob()).jobId, job.jobId);
  assert.equal(stateHash(f.store.readState()), canonicalBefore);
  assert.equal((await f.service.resume(job.jobId)).phase, "complete");
});

test("restore keeps L until every image chunk is installed", async (t) => {
  const f = fixture(t, { chunkSize: 1 }),
    first = f.image("restore-first"),
    second = f.image("restore-second");
  f.document("doc", 2025, [first, second]);
  const preview = await f.service.preview(
    { kind: "year", year: 2025 },
    f.actorId,
  );
  let result = await f.service.execute(
    { token: preview.token, confirmed: true },
    f.actorId,
  );
  while (result.hasMore) result = await f.service.resume(result.jobId);
  const [retention] = f.store.readExclusions();
  const partial = await f.service.restore(
    {
      retentionId: retentionId(retention),
      expectedRevision: retention.revision,
    },
    f.actorId,
  );
  assert.equal(partial.kind, "restore");
  assert.equal(partial.hasMore, true);
  assert.equal(f.files.size, 1);
  assert.equal(f.store.readExclusions().length, 1);
  assert.equal((await f.service.resume(partial.jobId)).phase, "complete");
  assert.equal(f.files.size, 2);
  assert.equal(f.store.readExclusions().length, 0);
});

test("L generation and multi-year rules are identical for internal and external projections", () => {
  const task = {
      entity: "task",
      key: ["t"],
      generation: "g",
      payload: { years: [2025, 2026] },
    },
    document = {
      entity: "document",
      key: ["task", "t", "d"],
      generation: "g",
      payload: { markdown: "" },
    };
  const state = { [entityId("task", task.key)]: task };
  const years = [{ kind: "year", entity_key: '["2025"]', generation: "" }];
  assert.equal(isExcluded(task, state, years), false);
  assert.equal(isExcluded(document, state, years), false);
  years.push({ kind: "year", entity_key: '["2026"]', generation: "" });
  assert.equal(isExcluded(document, state, years), true);
  assert.equal(
    isExcluded(document, state, [
      { kind: "document", key: document.key, generation: "old" },
    ]),
    false,
  );
  assert.equal(
    isExcluded(document, state, [
      { kind: "document", key: document.key, generation: "g" },
    ]),
    true,
  );
  const urls = activeImageReferences(
    { entities: {}, conflicts: {} },
    [],
    [],
    {},
  );
  assert.equal(urls.size, 0);
});

test("SQLite maintenance scans paged audit history with event-loop yields before taking its write lock", async (t) => {
  const f = fixture(t),
    url = f.image("old audit reference");
  const insert = f.db.prepare(
    "INSERT INTO audit(id,team_id,actor_id,action,target,before_json,created_at) VALUES(?,?,?,'document',?,?,?)",
  );
  for (let i = 0; i < 250; i++)
    insert.run(
      randomUUID(),
      f.teamId,
      f.actorId,
      "history",
      json({ markdown: `![old](${url})` }),
      "2025-01-01T00:00:00Z",
    );
  let writing = false,
    scans = 0,
    yielded = false;
  const originalExec = f.db.exec.bind(f.db),
    originalPrepare = f.db.prepare.bind(f.db);
  f.db.exec = (sql) => {
    if (/^BEGIN IMMEDIATE/.test(sql)) writing = true;
    const result = originalExec(sql);
    if (/^(COMMIT|ROLLBACK)/.test(sql)) writing = false;
    return result;
  };
  f.db.prepare = (sql) => {
    const statement = originalPrepare(sql);
    if (sql.includes("before_json,after_json FROM audit")) {
      const all = statement.all.bind(statement);
      statement.all = (...args) => {
        assert.equal(
          writing,
          false,
          "audit scan must not run inside BEGIN IMMEDIATE",
        );
        scans++;
        return all(...args);
      };
    }
    return statement;
  };
  const timer = new Promise((resolve) =>
    setImmediate(() => {
      yielded = true;
      resolve();
    }),
  );
  const preview = await f.service.preview({ kind: "images" }, f.actorId);
  assert.equal(yielded, true, "history preparation yields before it finishes");
  assert.equal(preview.images.count, 0);
  const result = await f.service.execute(
    { token: preview.token, confirmed: true },
    f.actorId,
  );
  assert.equal(result.phase, "complete");
  assert.ok(scans >= 6, "preview and activation both check all history pages");
  assert.ok(f.files.has(url));
  await timer;
});

test("SQLite maintenance rejects a new recovery reference committed after preparation but before the guard", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "graeboard-maintenance-fence-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const f = fixture(t, { databasePath: join(directory, "site.sqlite") });
  const concurrent = openDatabase(join(directory, "site.sqlite"));
  t.after(() => concurrent.close());
  const url = f.image("newly restorable image");
  const preview = await f.service.preview({ kind: "images" }, f.actorId);
  assert.equal(preview.images.count, 1);
  const originalExec = f.db.exec.bind(f.db);
  let raced = false;
  f.db.exec = (sql) => {
    if (!raced && /^BEGIN IMMEDIATE/.test(sql)) {
      raced = true;
      concurrent
        .prepare(
          "INSERT INTO audit(id,team_id,actor_id,action,target,before_json,created_at) VALUES(?,?,?,'document',?,?,?)",
        )
        .run(
          randomUUID(),
          f.teamId,
          f.actorId,
          "restorable",
          json({ markdown: `![old](${url})` }),
          "2025-01-01T00:00:00Z",
        );
    }
    return originalExec(sql);
  };
  await assert.rejects(
    f.service.execute({ token: preview.token, confirmed: true }, f.actorId),
    (error) => error.status === 409,
  );
  assert.equal(raced, true);
  assert.equal(
    f.adapter.listJob(),
    null,
    "stale activation never leaves a write guard or starts deleting",
  );
  assert.ok(f.files.has(url));
  const retry = await f.service.preview({ kind: "images" }, f.actorId);
  assert.equal(
    retry.images.count,
    0,
    "fresh preview protects the newly committed recovery reference",
  );
});

function seedPagedAudit(f) {
  const insert = f.db.prepare(
    "INSERT INTO audit(id,team_id,actor_id,action,target,before_json,created_at) VALUES(?,?,?,'document','history','{}',?)",
  );
  for (let i = 0; i < 101; i++)
    insert.run(randomUUID(), f.teamId, f.actorId, "2025-01-01T00:00:00Z");
}
function onAuditPreparation(db, callback) {
  const original = db.prepare.bind(db);
  let preparations = 0;
  db.prepare = (sql) => {
    const statement = original(sql);
    if (sql.includes("before_json,after_json FROM audit")) {
      const all = statement.all.bind(statement);
      statement.all = (...args) => {
        const rows = all(...args);
        if (args[1] === 0) callback(++preparations);
        return rows;
      };
    }
    return statement;
  };
  return () => preparations;
}

test("SQLite cleanup retries transient other-team and session writes on the same connection", async (t) => {
  const f = fixture(t),
    url = f.image("unused during unrelated local writes");
  seedPagedAudit(f);
  const sessionId = randomUUID();
  f.db
    .prepare("INSERT INTO sessions VALUES(?,?,?)")
    .run(sessionId, f.actorId, Date.now() + 60000);
  const preview = await f.service.preview({ kind: "images" }, f.actorId);
  const preparations = onAuditPreparation(f.db, (attempt) => {
    if (attempt === 1)
      setImmediate(() =>
        f.db
          .prepare("INSERT INTO teams VALUES(?,?,?)")
          .run(randomUUID(), "Other team", json(DEFAULT_SETTINGS)),
      );
    if (attempt === 2)
      setImmediate(() =>
        f.db
          .prepare("UPDATE sessions SET expires_at=expires_at+1 WHERE token=?")
          .run(sessionId),
      );
  });
  const result = await f.service.execute(
    { token: preview.token, confirmed: true },
    f.actorId,
  );
  assert.equal(result.phase, "complete");
  assert.equal(
    preparations(),
    3,
    "both unrelated writes require a fresh preparation, then activation succeeds",
  );
  assert.equal(f.files.has(url), false);
});

test("SQLite cleanup retries an unrelated commit from another connection before the guard", async (t) => {
  const directory = mkdtempSync(
    join(tmpdir(), "graeboard-maintenance-unrelated-"),
  );
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const f = fixture(t, { databasePath: join(directory, "site.sqlite") });
  const concurrent = openDatabase(join(directory, "site.sqlite"));
  t.after(() => concurrent.close());
  const url = f.image("unused during unrelated external commit");
  const preview = await f.service.preview({ kind: "images" }, f.actorId);
  const preparations = onAuditPreparation(f.db, () => {});
  const originalExec = f.db.exec.bind(f.db);
  let raced = false;
  f.db.exec = (sql) => {
    if (!raced && /^BEGIN IMMEDIATE/.test(sql)) {
      raced = true;
      concurrent
        .prepare("INSERT INTO teams VALUES(?,?,?)")
        .run(randomUUID(), "Other connection team", json(DEFAULT_SETTINGS));
    }
    return originalExec(sql);
  };
  const result = await f.service.execute(
    { token: preview.token, confirmed: true },
    f.actorId,
  );
  assert.equal(result.phase, "complete");
  assert.equal(raced, true);
  assert.equal(preparations(), 2);
  assert.equal(f.files.has(url), false);
});

test("SQLite cleanup retries preparation but rejects a newly recoverable own-team image", async (t) => {
  const f = fixture(t),
    url = f.image("own team newly recoverable");
  seedPagedAudit(f);
  const preview = await f.service.preview({ kind: "images" }, f.actorId);
  assert.equal(preview.images.count, 1);
  const preparations = onAuditPreparation(f.db, (attempt) => {
    if (attempt === 1)
      setImmediate(() =>
        f.db
          .prepare(
            "INSERT INTO audit(id,team_id,actor_id,action,target,before_json,created_at) VALUES(?,?,?,'document','new recovery',?,?)",
          )
          .run(
            randomUUID(),
            f.teamId,
            f.actorId,
            json({ markdown: `![recover](${url})` }),
            "2025-01-01T00:00:00Z",
          ),
      );
  });
  await assert.rejects(
    f.service.execute({ token: preview.token, confirmed: true }, f.actorId),
    (error) => error.status === 409 && /미리보기/.test(error.message),
  );
  assert.equal(
    preparations(),
    2,
    "stable changed team revision is not retried as unrelated contention",
  );
  assert.equal(f.adapter.listJob(), null);
  assert.equal(f.files.has(url), true);
  assert.equal(
    (await f.service.preview({ kind: "images" }, f.actorId)).images.count,
    0,
  );
});

test("SQLite cleanup stops after three unstable attempts without deleting or consuming the preview", async (t) => {
  const f = fixture(t),
    url = f.image("busy server must retain");
  const sessionId = randomUUID();
  f.db
    .prepare("INSERT INTO sessions VALUES(?,?,?)")
    .run(sessionId, f.actorId, Date.now() + 60000);
  const preview = await f.service.preview({ kind: "images" }, f.actorId);
  const originalExec = f.db.exec.bind(f.db);
  let attempts = 0;
  f.db.exec = (sql) => {
    if (/^BEGIN IMMEDIATE/.test(sql)) {
      attempts++;
      f.db
        .prepare("UPDATE sessions SET expires_at=expires_at+1 WHERE token=?")
        .run(sessionId);
    }
    return originalExec(sql);
  };
  await assert.rejects(
    f.service.execute({ token: preview.token, confirmed: true }, f.actorId),
    (error) =>
      error.status === 409 &&
      /서버/.test(error.message) &&
      !/미리보기/.test(error.message),
  );
  assert.equal(attempts, 3);
  assert.equal(f.adapter.listJob(), null);
  assert.equal(f.adapter.readJob(preview.token).manifest.preview, true);
  assert.equal(f.files.has(url), true);
  f.db.exec = originalExec;
  assert.equal(
    (
      await f.service.execute(
        { token: preview.token, confirmed: true },
        f.actorId,
      )
    ).phase,
    "complete",
  );
  assert.equal(f.files.has(url), false);
});
