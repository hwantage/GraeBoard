import {
  sheetCloneDocumentContents,
  readSheetClone,
  storeSheetCloneDocuments,
  syncSheetCloneDocuments,
} from "../../server/documents/document-storage.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHash, randomUUID } from "node:crypto";
import {
  mkdtempSync,
  rmSync,
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import sharp from "sharp";
import {
  documentImagePath,
  documentImageUrls,
} from "../../server/documents/document-images.mjs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../../server/app.mjs";
import {
  openDatabase,
  insertTask,
  getTask,
  json,
  now,
} from "../../server/db.mjs";
import { getTaskDocument } from "../../server/documents/task-documents.mjs";
import { DEFAULT_SETTINGS, defaultView } from "../../shared/domain.js";
import { unpack } from "../../shared/formatting/compact.js";
import { MAX_DOCUMENT_BYTES } from "../../shared/documents/task-documents.js";
import { backupDatabase } from "../../scripts/transfer/backup.mjs";
import { restoreDatabase } from "../../scripts/transfer/restore.mjs";
import {
  decodeSheetClone,
  encodeSheetClone,
  sheetCloneBrowseIndex,
  sheetCloneDocumentIndex,
} from "../../server/sheet-clones/sheet-clones.mjs";

// Transport ordering changes on each read; saved content must remain identical.
function withoutSync({ sync: _sync, ...document }) {
  return document;
}

test("큰 사본의 목록 캐시와 별개로 문서 조회·저장의 메타데이터 캐시를 재사용한다", async (t) => {
  const f = await fixture(t);
  await f.save("캐시 검증 본문");
  const id = await f.sheetClone();
  const sheetClone = decodeSheetClone(
    f.db.prepare("SELECT data FROM sheet_clones WHERE id=?").get(id).data,
  );
  sheetClone.settings.properties.push({
    id: "description",
    name: "설명",
    kind: "text",
    display: "text",
    values: [],
    visible: true,
  });
  const task = sheetClone.tasks[0];
  sheetClone.tasks = Array.from({ length: 10000 }, (_, i) => ({
    ...task,
    id: i ? randomUUID() : task.id,
    position: i,
    cells: { ...task.cells, description: { value: "가".repeat(1000) } },
  }));
  const data = encodeSheetClone(sheetClone);
  f.db.prepare("UPDATE sheet_clones SET data=? WHERE id=?").run(data, id);
  const index = sheetCloneDocumentIndex(data);
  // Property values exceed the browse cache budget; document metadata still fits.
  sheetCloneBrowseIndex(data);
  assert.ok(sheetCloneDocumentIndex(data) === index);
  const path = `/sheet-clones/${id}/tasks/${task.id}/documents/main`;
  assert.equal((await f.req(path)).data.markdown, "캐시 검증 본문");
  assert.equal((await f.saveSheetClone(id, "캐시 이후 저장")).status, 200);
  assert.equal((await f.req(path)).data.markdown, "캐시 이후 저장");
  assert.ok(sheetCloneDocumentIndex(data) === index);
});

test("사본 본문 자동 저장은 표 BLOB을 다시 쓰지 않고 최신 참조를 복제·반출·복구한다", async (t) => {
  const f = await fixture(t);
  await f.save("원본 본문");
  const id = await f.sheetClone();
  const path = `/sheet-clones/${id}`;
  const docPath = `${path}/tasks/${f.task.id}/documents/main`;
  const initial = (await f.req(path)).data;
  const before = f.db
    .prepare("SELECT data FROM sheet_clones WHERE id=?")
    .get(id).data;
  const saved = await f.saveSheetClone(id, "사본의 최신 본문");
  assert.equal(saved.status, 200);
  assert.deepEqual(
    f.db.prepare("SELECT data FROM sheet_clones WHERE id=?").get(id).data,
    before,
  );
  assert.equal((await f.req(path)).data.revision, initial.revision);
  assert.equal((await f.req(docPath)).data.markdown, "사본의 최신 본문");
  await f.saveSheetClone(id, "");
  assert.equal((await f.req(path)).data.tasks[0].hasDocument, false);
  await f.saveSheetClone(id, "본문만 다시 저장");
  assert.deepEqual(
    f.db.prepare("SELECT data FROM sheet_clones WHERE id=?").get(id).data,
    before,
  );
  assert.equal((await f.req(path)).data.tasks[0].hasDocument, true);
  const clone = await f.req("/sheet-clones", "POST", {
    teamId: f.teamId,
    sourceId: id,
    year: 2026,
    name: "최신 본문 복제",
    referenceDate: "2026-10-17",
    view: defaultView(2026),
    taskIds: [],
  });
  assert.equal(clone.status, 201);
  assert.equal(
    (await f.req(`/sheet-clones/${clone.data.id}/tasks/${f.task.id}/document`))
      .data.markdown,
    "본문만 다시 저장",
  );
  const exported = await f.req("/export", "POST", {
    teamId: f.teamId,
    year: 2026,
    format: "json",
    scope: "all",
  });
  assert.equal(exported.status, 200);
  assert.ok(
    exported.data.sheetClones.every(
      (sheetClone) =>
        sheetClone.data.tasks[0].documents[0].markdown === "본문만 다시 저장",
    ),
  );
  const backup = backupDatabase(f.path, join(f.dir, "fast-body.sqlite"));
  const recovered = openDatabase(
    restoreDatabase(backup, join(f.dir, "fast-restored.sqlite")),
  );
  try {
    const row = recovered
      .prepare("SELECT * FROM sheet_clones WHERE id=?")
      .get(id);
    assert.equal(
      sheetCloneDocumentContents(recovered, readSheetClone(recovered, row))
        .tasks[0].documents[0].markdown,
      "본문만 다시 저장",
    );
  } finally {
    recovered.close();
  }
  const renamed = await f.req(docPath, "PATCH", {
    title: "바뀐 제목",
    expectedTitle: "문서 1",
  });
  assert.equal(renamed.status, 200);
  assert.equal((await f.req(docPath)).data.markdown, "본문만 다시 저장");
  const deleted = await f.req(path, "PATCH", {
    operationId: randomUUID(),
    revision: initial.revision,
    operations: [{ kind: "delete", taskIds: [f.task.id], at: now() }],
  });
  assert.equal(deleted.status, 200);
  const history = (await f.req(`/audit?teamId=${f.teamId}&sheetId=${id}`)).data
    .entries;
  const deletion = history.find((entry) =>
    entry.restorableTaskIds.includes(f.task.id),
  );
  assert.equal(
    (
      await f.req(`/audit/${deletion.id}/restore`, "POST", {
        revision: deleted.data.revision,
      })
    ).status,
    200,
  );
  assert.equal((await f.req(docPath)).data.markdown, "본문만 다시 저장");
  assert.equal((await f.req(docPath)).data.title, "바뀐 제목");
  assert.equal(getTaskDocument(f.db, f.task.id).markdown, "원본 본문");
});

test("사본 문서 일괄 조회는 권한·없는 행을 검사하고 문서 없는 행도 함께 반환한다", async (t) => {
  const f = await fixture(t);
  const created = await f.req("/sheet-clones", "POST", {
    teamId: f.teamId,
    year: 2026,
    name: "일괄 조회",
    referenceDate: "2026-10-17",
    view: defaultView(2026),
    taskIds: [f.task.id, f.unassigned.id],
  });
  const id = created.data.id;
  const path = `/sheet-clones/${id}/documents/batch`;
  const taskIds = [f.task.id, f.unassigned.id];
  await f.saveSheetClone(id, "조회 직전에 추가한 문서");
  const found = await f.req(path, "POST", { taskIds }, "viewer");
  assert.equal(found.status, 200);
  assert.deepEqual(found.data.tasks, [
    {
      id: f.task.id,
      documents: [
        { id: "main", title: "문서 1", markdown: "조회 직전에 추가한 문서" },
      ],
    },
    { id: f.unassigned.id, documents: [] },
  ]);
  assert.equal(
    (await f.req(path, "POST", { taskIds }, "outsider")).status,
    403,
  );
  assert.equal(
    (await f.req(path, "POST", { taskIds: [...taskIds, randomUUID()] })).status,
    404,
  );
  assert.equal(
    (await f.req(path, "POST", { taskIds: Array(101).fill(f.task.id) })).status,
    400,
  );
});

test("큰 문서 여러 행의 일괄 조회는 응답 크기를 나누고 다음 행부터 이어 읽는다", async (t) => {
  const f = await fixture(t);
  const id = await f.sheetClone();
  const row = f.db.prepare("SELECT * FROM sheet_clones WHERE id=?").get(id);
  const sheetClone = readSheetClone(f.db, row);
  const tasks = storeSheetCloneDocuments(
    f.db,
    [f.task, f.unassigned].map((task) => ({
      ...task,
      documents: Array.from({ length: 20 }, (_, index) => ({
        id: randomUUID(),
        title: `문서 ${index + 1}`,
        markdown: "x".repeat(MAX_DOCUMENT_BYTES),
      })),
    })),
    f.teamId,
    f.people.lead.id,
  );
  f.db
    .prepare("UPDATE sheet_clones SET data=? WHERE id=?")
    .run(encodeSheetClone({ ...sheetClone, tasks }), id);
  syncSheetCloneDocuments(f.db, id, tasks);
  const path = `/sheet-clones/${id}/documents/batch`;
  const first = await f.req(path, "POST", {
    taskIds: tasks.map((task) => task.id),
  });
  assert.equal(first.status, 200);
  assert.deepEqual(
    first.data.tasks.map((task) => task.id),
    [f.task.id],
  );
  assert.equal(first.data.tasks[0].documents.length, 20);
  const second = await f.req(path, "POST", { taskIds: [f.unassigned.id] });
  assert.equal(second.status, 200);
  assert.deepEqual(
    second.data.tasks.map((task) => task.id),
    [f.unassigned.id],
  );
  assert.ok(
    second.data.tasks[0].documents.every(
      (doc) => doc.markdown.length === MAX_DOCUMENT_BYTES,
    ),
  );
});

async function fixture(t, { imagesFromEnv = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "task-documents-")),
    path = join(dir, "source.sqlite");
  const db = openDatabase(path),
    teamId = randomUUID(),
    otherTeam = randomUUID();
  const settings = structuredClone(DEFAULT_SETTINGS);
  settings.properties.push({
    id: "supporters",
    name: "지원자",
    kind: "member",
    display: "text",
    multiple: true,
    values: [],
    visible: true,
  });
  for (const team of [teamId, otherTeam])
    db.prepare("INSERT INTO teams VALUES(?,?,?)").run(
      team,
      "문서 검증",
      json(settings),
    );
  const people = {};
  for (const role of ["lead", "member", "supporter", "viewer", "outsider"]) {
    const id = randomUUID(),
      token = randomUUID();
    db.prepare(
      "INSERT INTO users(id,username,name,password,created_at) VALUES(?,?,?,?,?)",
    ).run(id, `${role}@example.com`, role, "unused", now());
    db.prepare("INSERT INTO memberships VALUES(?,?,?)").run(
      id,
      role === "outsider" ? otherTeam : teamId,
      role === "lead" || role === "viewer" ? role : "member",
    );
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      createHash("sha256").update(token).digest("hex"),
      id,
      Date.now() + 3600000,
    );
    people[role] = { id, token };
  }
  const task = insertTask(db, {
    teamId,
    year: 2026,
    actorId: people.lead.id,
    fields: {
      title: "문서가 있는 업무",
      owner: people.member.id,
      supporters: [people.supporter.id],
    },
  });
  const unassigned = insertTask(db, {
    teamId,
    year: 2026,
    actorId: people.lead.id,
    fields: { title: "다른 사람의 업무", owner: people.lead.id },
  });
  const images = join(dir, "custom-images");
  const previousImageDirectory = process.env.DOCUMENT_IMAGES_DIR;
  if (imagesFromEnv) process.env.DOCUMENT_IMAGES_DIR = images;
  let app;
  try {
    app = createApp({
      db,
      rateLimits: false,
      ...(imagesFromEnv ? {} : { documentImagesDir: images }),
    });
  } finally {
    if (previousImageDirectory === undefined)
      delete process.env.DOCUMENT_IMAGES_DIR;
    else process.env.DOCUMENT_IMAGES_DIR = previousImageDirectory;
  }
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    app.locals.cellEvents.close();
    app.locals.documentEvents.close();
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  async function req(path, method = "GET", body, role = "lead", headers = {}) {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api${path}`,
      {
        method,
        headers: {
          ...(role ? { Cookie: `weekly_session=${people[role].token}` } : {}),
          "X-Requested-With": "WeeklyPlan",
          ...(body instanceof FormData
            ? {}
            : { "Content-Type": "application/json" }),
          ...headers,
        },
        ...(body === undefined
          ? {}
          : { body: body instanceof FormData ? body : json(body) }),
      },
    );
    return {
      status: response.status,
      data:
        response.status === 304
          ? null
          : response.headers.get("content-type")?.includes("json")
            ? unpack(await response.json())
            : Buffer.from(await response.arrayBuffer()),
      headers: response.headers,
    };
  }
  const save = (
    markdown,
    expectedRevision = 0,
    role = "lead",
    taskId = task.id,
    operationId = randomUUID(),
  ) =>
    req(
      `/tasks/${taskId}/document`,
      "PUT",
      { markdown, expectedRevision, operationId },
      role,
    );
  const sheetClone = async (name = "보존 보고본") =>
    (
      await req("/sheet-clones", "POST", {
        teamId,
        year: 2026,
        name,
        referenceDate: "2026-10-14",
        view: defaultView(2026),
        taskIds: [task.id],
      })
    ).data.id;
  async function saveSheetClone(
    sheetCloneId,
    markdown,
    taskId = task.id,
    role = "lead",
    expectedRevision,
    operationId = randomUUID(),
  ) {
    const path = `/sheet-clones/${sheetCloneId}/tasks/${taskId}/document`;
    const revision = expectedRevision ?? (await req(path)).data.revision;
    return req(
      path,
      "PUT",
      { markdown, expectedRevision: revision, operationId },
      role,
    );
  }
  return {
    app,
    db,
    dir,
    path,
    images,
    baseURL: `http://127.0.0.1:${server.address().port}/api`,
    task,
    unassigned,
    teamId,
    people,
    req,
    save,
    sheetClone,
    saveSheetClone,
  };
}

test("팀원은 담당하지 않은 연간 업무와 문서를 공동 편집하고 열람자·외부인은 수정하지 못한다", async (t) => {
  const f = await fixture(t);
  const task = f.unassigned;
  const batch = {
    operationId: randomUUID(),
    createdAt: new Date().toISOString(),
    changes: [
      ["title", "함께 수정한 업무"],
      ["owner", f.people.supporter.id],
      ["supporters", [f.people.lead.id]],
      ["2026-10-05", "공동 진행 내용"],
    ].map(([key, value]) => ({
      taskId: task.id,
      key,
      value,
      expectedVersion: task.cells[key]?.version ?? 0,
    })),
  };
  for (const role of ["viewer", "outsider"])
    assert.equal(
      (await f.req("/cells/batch", "POST", batch, role)).status,
      403,
    );
  assert.equal(
    (await f.req("/cells/batch", "POST", batch, "member")).status,
    200,
  );
  const changed = getTask(f.db, task.id);
  for (const { key, value } of batch.changes)
    assert.deepEqual(changed.cells[key].value, value);

  const base = `/tasks/${task.id}/documents`;
  const documentId = randomUUID();
  const docPath = `${base}/${documentId}`;
  for (const role of ["viewer", "outsider"])
    assert.equal(
      (await f.req(base, "POST", { id: documentId, title: "공동 문서" }, role))
        .status,
      403,
    );
  assert.equal(
    (
      await f.req(
        base,
        "POST",
        { id: documentId, title: "공동 문서" },
        "member",
      )
    ).status,
    201,
  );
  const content = {
    markdown: "# 다른 담당자의 업무에도 함께 기록",
    expectedRevision: 0,
    operationId: randomUUID(),
  };
  for (const role of ["viewer", "outsider"])
    assert.equal((await f.req(docPath, "PUT", content, role)).status, 403);
  assert.equal((await f.req(docPath, "PUT", content, "member")).status, 200);
  assert.equal((await f.req(docPath)).data.markdown, content.markdown);
  assert.equal(
    (
      await f.req(
        docPath,
        "PATCH",
        { title: "함께 쓴 문서", expectedTitle: "공동 문서" },
        "member",
      )
    ).status,
    200,
  );
  assert.equal(
    (await f.req(docPath, "DELETE", { expectedRevision: 1 }, "member")).status,
    200,
  );

  const saved = getTask(f.db, task.id);
  assert.equal(
    (
      await f.req(
        `/tasks/${task.id}`,
        "PATCH",
        { updatedAt: saved.updatedAt, years: [2026, 2027] },
        "member",
      )
    ).status,
    200,
  );
  const deletion = { updatedAt: getTask(f.db, task.id).updatedAt };
  for (const role of ["viewer", "outsider"])
    assert.equal(
      (await f.req(`/tasks/${task.id}`, "DELETE", deletion, role)).status,
      403,
    );
  assert.equal(
    (await f.req(`/tasks/${task.id}`, "DELETE", deletion, "member")).status,
    200,
  );
  const restore = { updatedAt: getTask(f.db, task.id).updatedAt };
  for (const role of ["viewer", "outsider"])
    assert.equal(
      (await f.req(`/tasks/${task.id}/restore`, "POST", restore, role)).status,
      403,
    );
  assert.equal(
    (await f.req(`/tasks/${task.id}/restore`, "POST", restore, "member"))
      .status,
    200,
  );
  assert.equal(getTask(f.db, task.id).deletedAt, null);
  assert.equal(getTask(f.db, task.id).cells.title.value, "함께 수정한 업무");
});

test("문서 API: 권한·UTF-8 크기·자료형·버전·재시도·목록 메타데이터", async (t) => {
  const f = await fixture(t),
    route = `/tasks/${f.task.id}/document`;
  assert.deepEqual(withoutSync((await f.req(route)).data), {
    id: "main",
    title: "문서 1",
    markdown: "",
    revision: 0,
    updatedAt: null,
  });
  const beforeList = await f.req(`/tasks?teamId=${f.teamId}&year=2026`);
  assert.equal((await f.req(route, "GET", undefined, "viewer")).status, 200);
  assert.equal((await f.req(route, "GET", undefined, "outsider")).status, 403);
  assert.equal((await f.save("금지", 0, "viewer")).status, 403);
  assert.equal((await f.save("금지", 0, "outsider")).status, 403);
  for (const markdown of [
    null,
    {},
    "한".repeat(Math.ceil(MAX_DOCUMENT_BYTES / 3)),
  ])
    assert.equal((await f.save(markdown)).status, 400);
  const operationId = randomUUID(),
    markdown = "# 한글 문서\n\n- [ ] 검토\n\n**중요**";
  const saved = await f.save(markdown, 0, "member", f.task.id, operationId);
  assert.equal(saved.status, 200);
  assert.equal(saved.data.revision, 1);
  assert.equal(saved.data.hasDocument, true);
  assert.equal(saved.data.documentCount, 1);
  assert.deepEqual(
    withoutSync(
      (await f.save(markdown, 0, "member", f.task.id, operationId)).data,
    ),
    withoutSync(saved.data),
  );
  const auditCount = () =>
    f.db
      .prepare("SELECT COUNT(*) AS n FROM audit WHERE action='document'")
      .get().n;
  assert.equal(auditCount(), 1);
  assert.equal((await f.save(markdown, 1)).data.revision, 1);
  assert.equal(auditCount(), 1);
  const conflict = await f.save("다른 입력", 0);
  assert.equal(conflict.status, 409);
  assert.equal(conflict.data.details.current.markdown, markdown);
  const list = await f.req(
    `/tasks?teamId=${f.teamId}&year=2026`,
    "GET",
    undefined,
    "lead",
    { "If-None-Match": beforeList.headers.get("etag") },
  );
  assert.equal(list.status, 200);
  assert.equal(
    list.data.tasks.find((t) => t.id === f.task.id).hasDocument,
    true,
  );
  assert.ok(!JSON.stringify(list.data).includes("한글 문서"));
  assert.ok(!("document" in list.data.tasks[0]));
  assert.equal(
    (await f.save("지원자가 수정", 1, "supporter")).data.revision,
    2,
  );
  assert.equal(
    (await f.save(markdown, 0, "member", f.task.id, operationId)).status,
    409,
    "후속 수정 뒤 성공 응답을 재적용하지 않음",
  );
  f.db
    .prepare("UPDATE memberships SET role='viewer' WHERE user_id=?")
    .run(f.people.member.id);
  assert.equal(
    (await f.save(markdown, 0, "member", f.task.id, operationId)).status,
    403,
    "재시도에도 현재 권한 적용",
  );
  const cleared = await f.save(" \n\n", 2);
  assert.equal(cleared.data.hasDocument, false);
  assert.equal(cleared.data.documentCount, 1, "본문을 비워도 문서는 남는다");
  assert.equal(cleared.data.revision, 3);
  assert.ok(!getTask(f.db, f.task.id).hasDocument);
  assert.equal((await f.req(route)).data.markdown, " \n\n", "원문 그대로 저장");
});

test("문서 복제·행 붙여넣기·휴지통·백업 복구·JSON과 스냅샷이 독립 본문을 보존", async (t) => {
  const f = await fixture(t),
    original = "# 저장 당시\n\n원본 문서";
  await f.save(original);
  const duplicate = (
    await f.req("/tasks", "POST", {
      teamId: f.teamId,
      year: 2026,
      sourceId: f.task.id,
    })
  ).data.task;
  const copied = (
    await f.req("/tasks", "POST", {
      teamId: f.teamId,
      year: 2026,
      copiedRow: {
        cells: { title: { value: "붙여넣기", style: {} } },
        defaultStyle: {},
        documents: [{ id: "main", title: "문서 1", markdown: original }],
      },
    })
  ).data.task;
  const sheetCloneId = await f.sheetClone();
  let snapshot = (await f.req(`/sheet-clones/${sheetCloneId}`)).data;
  assert.equal(snapshot.tasks[0].hasDocument, true);
  assert.ok(!("document" in snapshot.tasks[0]));
  const sheetCloneDocPath = `/sheet-clones/${sheetCloneId}/tasks/${f.task.id}/document?revision=${snapshot.revision}`;
  assert.equal((await f.req(sheetCloneDocPath)).data.markdown, original);
  assert.equal(
    (await f.req(sheetCloneDocPath, "GET", undefined, "outsider")).status,
    403,
  );
  await f.save("원본만 수정", 1);
  assert.equal(
    (await f.req(`/tasks/${duplicate.id}/document`)).data.markdown,
    original,
  );
  assert.equal(
    (await f.req(`/tasks/${copied.id}/document`)).data.markdown,
    original,
  );
  const exported = await f.req("/export", "POST", {
    teamId: f.teamId,
    year: 2026,
    format: "json",
    scope: "all",
  });
  assert.equal(exported.data.schemaVersion, 7);
  assert.equal(
    exported.data.tasks.find((t) => t.id === f.task.id).documents[0].markdown,
    "원본만 수정",
  );
  assert.equal(
    exported.data.sheetClones[0].data.tasks[0].documents[0].markdown,
    original,
  );
  const deleted = await f.req(`/tasks/${f.task.id}`, "DELETE", {
    updatedAt: getTask(f.db, f.task.id).updatedAt,
  });
  assert.equal(deleted.status, 200);
  assert.equal((await f.req(`/tasks/${f.task.id}/document`)).status, 404);
  assert.equal((await f.save("삭제 후 저장", 2)).status, 404);
  assert.equal((await f.req(sheetCloneDocPath)).data.markdown, original);
  assert.equal(
    (await f.req(`/tasks/${f.task.id}/restore`, "POST", {})).status,
    200,
  );
  assert.equal(
    (await f.req(`/tasks/${f.task.id}/document`)).data.markdown,
    "원본만 수정",
  );
  const backup = backupDatabase(f.path, join(f.dir, "backup.sqlite"));
  const recovered = openDatabase(
    restoreDatabase(backup, join(f.dir, "recovered.sqlite")),
  );
  try {
    assert.equal(getTaskDocument(recovered, f.task.id).markdown, "원본만 수정");
    assert.equal(
      sheetCloneDocumentContents(
        recovered,
        readSheetClone(
          recovered,
          recovered
            .prepare("SELECT * FROM sheet_clones WHERE id=?")
            .get(sheetCloneId),
        ),
      ).tasks[0].documents[0].markdown,
      original,
    );
  } finally {
    recovered.close();
  }
});

test("보고본 문서 수정은 revision·권한·원자성·재시도를 검사하며 원본을 바꾸지 않음", async (t) => {
  const f = await fixture(t);
  await f.save("원본");
  const sheetCloneId = await f.sheetClone(),
    sheetClone = (await f.req(`/sheet-clones/${sheetCloneId}`)).data;
  const path = `/sheet-clones/${sheetCloneId}/tasks/${f.task.id}/document`;
  const initial = (await f.req(path)).data;
  const body = {
    operationId: randomUUID(),
    expectedRevision: initial.revision,
    markdown: "보고본만 수정",
  };
  for (const role of ["viewer", "outsider"])
    assert.equal((await f.req(path, "PUT", body, role)).status, 403);
  assert.equal(
    (
      await f.saveSheetClone(
        sheetCloneId,
        "없는 업무",
        f.unassigned.id,
        "lead",
        0,
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await f.req(path, "PUT", {
        ...body,
        markdown: "한".repeat(MAX_DOCUMENT_BYTES),
      })
    ).status,
    400,
  );
  assert.equal(
    (await f.req(`/sheet-clones/${sheetCloneId}`)).data.revision,
    sheetClone.revision,
  );
  const saved = await f.req(path, "PUT", body);
  assert.equal(saved.status, 200);
  assert.notEqual(saved.data.revision, initial.revision);
  assert.deepEqual(
    withoutSync((await f.req(path, "PUT", body)).data),
    withoutSync(saved.data),
  );
  const conflict = await f.req(path, "PUT", {
    ...body,
    operationId: randomUUID(),
  });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.data.details.current.markdown, "보고본만 수정");
  assert.equal(
    (await f.req(`/sheet-clones/${sheetCloneId}`)).data.revision,
    sheetClone.revision,
    "문서 저장은 표 revision을 변경하지 않는다",
  );
  assert.equal((await f.req(path)).data.markdown, "보고본만 수정");
  assert.equal(
    (await f.req(`/tasks/${f.task.id}/document`)).data.markdown,
    "원본",
  );
  const newId = randomUUID();
  const copied = await f.req(`/sheet-clones/${sheetCloneId}`, "PATCH", {
    operationId: randomUUID(),
    revision: sheetClone.revision,
    operations: [
      {
        kind: "create",
        at: now(),
        taskId: newId,
        sourceId: f.task.id,
        fields: {},
      },
    ],
  });
  assert.equal(copied.status, 200);
  assert.equal(
    (
      await f.req(
        `/sheet-clones/${sheetCloneId}/tasks/${newId}/document?revision=${copied.data.revision}`,
      )
    ).data.markdown,
    "보고본만 수정",
  );
  // The detail popup sends copiedRow along with sourceId so its local draft
  // can display the lazily loaded body immediately. Preserve the server ref.
  const detailCopyId = randomUUID();
  const detailCopy = await f.req(`/sheet-clones/${sheetCloneId}`, "PATCH", {
    operationId: randomUUID(),
    revision: copied.data.revision,
    operations: [
      {
        kind: "create",
        at: now(),
        taskId: detailCopyId,
        sourceId: f.task.id,
        fields: {},
        copiedRow: {
          cells: { title: { value: "상세 복제", style: {} } },
          defaultStyle: {},
          documents: [
            { id: "main", title: "문서 1", markdown: "보고본만 수정" },
          ],
        },
      },
    ],
  });
  assert.equal(detailCopy.status, 200);
  assert.equal(
    f.db.prepare("SELECT count(*) AS n FROM document_versions").get().n,
    2,
  );
  const refs = f.db
    .prepare(
      "SELECT version_id FROM sheet_clone_documents WHERE sheet_clone_id=?",
    )
    .all(sheetCloneId);
  assert.equal(refs.length, 3);
  assert.equal(new Set(refs.map((r) => r.version_id)).size, 1);
  const changedCopy = await f.saveSheetClone(
    sheetCloneId,
    "복제한 행만 변경",
    detailCopyId,
  );
  assert.equal(changedCopy.status, 200);
  assert.equal(
    f.db.prepare("SELECT count(*) AS n FROM document_versions").get().n,
    3,
  );
  assert.equal(
    (
      await f.req(
        `/sheet-clones/${sheetCloneId}/tasks/${f.task.id}/document?revision=${detailCopy.data.revision}`,
      )
    ).data.markdown,
    "보고본만 수정",
  );
});

test("본문 없는 기존 스냅샷과 문서 삭제 표시, 팀 영구 삭제", async (t) => {
  const f = await fixture(t),
    sheetCloneId = await f.sheetClone();
  const sheetClone = (await f.req(`/sheet-clones/${sheetCloneId}`)).data;
  assert.equal(
    (
      await f.req(
        `/sheet-clones/${sheetCloneId}/tasks/${f.task.id}/document?revision=${sheetClone.revision}`,
      )
    ).data.markdown,
    "",
  );
  assert.equal((await f.saveSheetClone(sheetCloneId, "처음 작성")).status, 200);
  const cleared = await f.saveSheetClone(sheetCloneId, "");
  assert.equal(cleared.status, 200);
  assert.ok(!cleared.data.hasDocument);
  await f.save("삭제할 문서");
  f.db
    .prepare("UPDATE users SET system_role='admin' WHERE id=?")
    .run(f.people.lead.id);
  assert.equal(
    (await f.req(`/admin/teams/${f.teamId}`, "DELETE", { confirmed: true }))
      .status,
    200,
  );
  assert.equal(
    f.db.prepare("SELECT COUNT(*) AS n FROM task_documents").get().n,
    0,
  );
  assert.equal(
    f.db.prepare("SELECT COUNT(*) AS n FROM document_versions").get().n,
    0,
  );
  assert.equal(
    f.db.prepare("SELECT COUNT(*) AS n FROM sheet_clone_documents").get().n,
    0,
  );
});

test("표의 미저장 변경과 문서 저장은 충돌하지 않고 표의 재시도도 새 문서를 보존한다", async (t) => {
  const f = await fixture(t);
  await f.save("원문");
  const id = await f.sheetClone();
  const sheet = (await f.req(`/sheet-clones/${id}`)).data;
  const request = {
    operationId: randomUUID(),
    revision: sheet.revision,
    operations: [
      {
        kind: "cells",
        at: now(),
        changes: [
          {
            taskId: f.task.id,
            key: "title",
            value: "표에서 고친 제목",
            expectedVersion: f.task.cells.title.version,
          },
        ],
      },
    ],
  };
  const doc = await f.saveSheetClone(id, "독립 문서 저장");
  assert.equal(doc.status, 200);
  const beforeSheet = (await f.req(`/sheet-clones/${id}`)).data;
  assert.equal(
    beforeSheet.tasks[0].cells.title.value,
    f.task.cells.title.value,
  );
  assert.equal(beforeSheet.revision, sheet.revision);
  const savedSheet = await f.req(`/sheet-clones/${id}`, "PATCH", request);
  assert.equal(savedSheet.status, 200);
  assert.notEqual(savedSheet.data.revision, sheet.revision);
  assert.equal(
    (await f.req(`/sheet-clones/${id}/tasks/${f.task.id}/document`)).data
      .markdown,
    "독립 문서 저장",
  );
  const secondDoc = await f.saveSheetClone(
    id,
    "표 저장 후 문서 저장",
    f.task.id,
    "lead",
    doc.data.revision,
  );
  assert.equal(secondDoc.status, 200, "문서 revision은 표 저장과 무관하다");
  const replay = await f.req(`/sheet-clones/${id}`, "PATCH", request);
  assert.equal(
    replay.status,
    200,
    "표 응답 유실 후 재시도는 중간 문서 저장과 무관하다",
  );
  assert.equal(
    (await f.req(`/sheet-clones/${id}/tasks/${f.task.id}/document`)).data
      .markdown,
    "표 저장 후 문서 저장",
  );
  assert.equal(
    (
      await f.req(`/sheet-clones/${id}`, "PATCH", {
        ...request,
        operationId: randomUUID(),
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await f.req(`/sheet-clones/${id}`, "PATCH", {
        operationId: randomUUID(),
        revision: savedSheet.data.revision,
        operations: [
          {
            kind: "document",
            at: now(),
            taskId: f.task.id,
            markdown: "표 요청에 섞은 문서",
          },
        ],
      })
    ).status,
    400,
  );
});

test("이미지 업로드는 권한·실제 형식·크기를 검사하고 팀별 파일을 재사용한다", async (t) => {
  const f = await fixture(t, { imagesFromEnv: true });
  const png = await sharp({
    create: { width: 48, height: 32, channels: 4, background: "#347d73" },
  })
    .png()
    .toBuffer();
  const upload = (
    role = "member",
    taskId = f.task.id,
    bytes = png,
    filename = "메모.png",
  ) => {
    const body = new FormData();
    body.append("image", new Blob([bytes], { type: "image/png" }), filename);
    return f.req(`/tasks/${taskId}/document/images`, "POST", body, role);
  };
  for (const role of ["viewer", "outsider"])
    assert.equal((await upload(role)).status, 403);
  assert.equal((await upload(null)).status, 401);
  assert.equal(
    existsSync(f.images),
    false,
    "권한 없는 요청은 파일을 남기지 않는다",
  );
  for (const bytes of [
    Buffer.from("not an image"),
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><script>alert(1)</script></svg>',
    ),
  ])
    assert.equal((await upload("member", f.task.id, bytes)).status, 400);
  assert.equal(
    (await upload("member", f.task.id, Buffer.alloc(10 * 1024 * 1024 + 1)))
      .status,
    413,
  );
  const first = await upload();
  assert.equal(first.status, 201);
  const url = first.data.url;
  assert.equal((await upload("member", f.unassigned.id)).data.url, url);
  assert.match(
    url,
    new RegExp(`^/api/document-images/${f.teamId}/[a-f0-9]{64}\\.webp$`),
  );
  assert.equal(
    (await upload("supporter", f.task.id, png, "다른이름.png")).data.url,
    url,
  );
  assert.equal(readdirSync(join(f.images, f.teamId)).length, 1);
  const image = await f.req(url.slice(4), "GET", undefined, "viewer");
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("content-type"), "image/webp");
  assert.match(image.headers.get("cache-control"), /no-store/);
  assert.equal((await sharp(image.data).metadata()).width, 48);
  assert.equal(
    (await f.req(url.slice(4), "GET", undefined, "outsider")).status,
    403,
  );
  assert.equal((await f.req(url.slice(4), "GET", undefined, null)).status, 401);
  assert.equal((await f.save(`![메모](${url})`, 0, "member")).status, 200);
  const missing = url.replace(/[a-f0-9]{64}\.webp$/, "0".repeat(64) + ".webp");
  assert.equal(
    (await f.save(`![다른 팀](${url.replace(f.teamId, randomUUID())})`, 1))
      .status,
    400,
  );
  assert.equal(
    (await f.save(`\`![예제](${missing})\``, 1)).status,
    200,
    "코드에 쓴 예제 URL은 실제 이미지가 아니다",
  );
  // A missing image is shown as missing in the document, never refused.
  assert.equal((await f.save(`![없음](${missing})`, 2)).status, 200);
  assert.deepEqual(documentImageUrls(`![메모][ref]\n\n[ref]: ${url}`), [url]);
  assert.equal(
    f.db.prepare("SELECT count(*) AS n FROM document_versions").get().n,
    1,
  );
});

test("문서 이미지가 스냅샷·행 복사·JSON·설정 경로의 백업 복구에서 보존된다", async (t) => {
  const f = await fixture(t);
  const png = await sharp({
    create: { width: 100, height: 60, channels: 3, background: "#caebda" },
  })
    .png()
    .toBuffer();
  const form = () => {
    const body = new FormData();
    body.append("image", new Blob([png]), "image.png");
    return body;
  };
  const uploaded = await f.req(
    `/tasks/${f.task.id}/document/images`,
    "POST",
    form(),
  );
  assert.equal(uploaded.status, 201);
  const url = uploaded.data.url;
  const markdown = `# 이미지 문서\n\n![붙여넣은 메모](${url}#width=64)\n\n![다른 크기로 보기](${url}#width=96)`;
  assert.deepEqual(
    documentImageUrls(markdown),
    [url],
    "표시 너비가 달라도 실제 파일은 한 번만 보관한다",
  );
  for (const suffix of [
    "#width=0",
    "#width=31",
    "#width=4097",
    "#width=NaN",
    "#width=1e3",
    "#width=80&x=1",
    "?width=80",
  ]) {
    assert.equal((await f.save(`![잘못된 크기](${url}${suffix})`)).status, 400);
  }
  assert.equal((await f.save(markdown)).status, 200);
  const id = await f.sheetClone();
  const imagePath = `/sheet-clones/${id}/tasks/${f.task.id}/document/images`;
  assert.equal((await f.req(imagePath, "POST", form(), "viewer")).status, 403);
  assert.equal((await f.req(imagePath, "POST", form())).data.url, url);
  assert.equal(
    f.db.prepare("SELECT count(*) AS n FROM document_versions").get().n,
    1,
    "붙여넣기 업로드만으로 문서를 복사하지 않는다",
  );
  assert.equal(
    (await f.saveSheetClone(id, markdown + "\n\n보관 메모")).status,
    200,
  );
  await f.save("원본에서 이미지 삭제", 1);
  const copied = await f.req("/tasks", "POST", {
    teamId: f.teamId,
    year: 2026,
    copiedRow: {
      cells: { title: { value: "보관 문서 복사", style: {} } },
      defaultStyle: {},
      documents: [{ id: "main", title: "문서 1", markdown }],
    },
  });
  assert.equal(copied.status, 201);
  const exported = await f.req("/export", "POST", {
    teamId: f.teamId,
    year: 2026,
    format: "json",
    scope: "all",
  });
  assert.equal(exported.status, 200);
  assert.equal(exported.data.documentImages.length, 1);
  assert.equal(exported.data.documentImages[0].url, url);
  assert.deepEqual(
    Buffer.from(exported.data.documentImages[0].base64, "base64"),
    readFileSync(documentImagePath(f.images, url)),
  );
  assert.equal(readdirSync(join(f.images, f.teamId)).length, 1);
  const backup = join(f.dir, "bundle.sqlite");
  backupDatabase(f.path, backup, { documentImagesDir: f.images });
  assert.ok(existsSync(documentImagePath(backup + ".images", url)));
  const restoredImages = join(f.dir, "restored-assets");
  const restoredPath = restoreDatabase(backup, join(f.dir, "restored.sqlite"), {
    documentImagesDir: restoredImages,
  });
  assert.deepEqual(
    readFileSync(documentImagePath(restoredImages, url)),
    readFileSync(documentImagePath(f.images, url)),
  );
  const restored = openDatabase(restoredPath);
  try {
    assert.match(
      sheetCloneDocumentContents(
        restored,
        readSheetClone(
          restored,
          restored.prepare("SELECT * FROM sheet_clones WHERE id=?").get(id),
        ),
      ).tasks[0].documents[0].markdown,
      /api\/document-images/,
    );
    assert.equal(
      restored.prepare("SELECT count(*) AS n FROM sessions").get().n,
      0,
    );
  } finally {
    restored.close();
  }
  writeFileSync(documentImagePath(backup + ".images", url), "corrupt");
  const rejectedPath = join(f.dir, "rejected.sqlite");
  assert.throws(
    () =>
      restoreDatabase(backup, rejectedPath, {
        documentImagesDir: join(f.dir, "rejected-assets"),
      }),
    /무결성/,
  );
  assert.equal(existsSync(rejectedPath), false);
  rmSync(documentImagePath(f.images, url));
  const incomplete = join(f.dir, "incomplete.sqlite");
  assert.throws(() =>
    backupDatabase(f.path, incomplete, { documentImagesDir: f.images }),
  );
  assert.equal(existsSync(incomplete), false);
  assert.equal(existsSync(incomplete + ".images"), false);
  assert.equal(
    (await f.req(`/tasks/${f.task.id}/document/images`, "POST", form())).status,
    201,
  );
  assert.equal(existsSync(documentImagePath(f.images, url)), true);
  f.db
    .prepare("UPDATE users SET system_role='admin' WHERE id=?")
    .run(f.people.lead.id);
  assert.equal(
    (await f.req(`/admin/teams/${f.teamId}`, "DELETE", { confirmed: true }))
      .status,
    200,
  );
  assert.equal(existsSync(join(f.images, f.teamId)), false);
  assert.equal(
    existsSync(documentImagePath(backup + ".images", url)),
    true,
    "팀 삭제는 별도 백업 파일을 삭제하지 않는다",
  );
});

test("원본과 사본 문서 제목의 생성·이름 변경은 50자까지 허용하고 초과 입력을 거부한다", async (t) => {
  const f = await fixture(t);
  const copy = await f.sheetClone("제목 제한 사본");
  for (const base of [
    `/tasks/${f.task.id}/documents`,
    `/sheet-clones/${copy}/tasks/${f.task.id}/documents`,
  ]) {
    const id = randomUUID();
    const before = (await f.req(base)).data.documents;
    assert.equal(
      (await f.req(base, "POST", { id, title: "가".repeat(51) })).status,
      400,
    );
    assert.deepEqual((await f.req(base)).data.documents, before);
    assert.equal(
      (await f.req(base, "POST", { id, title: "가".repeat(50) })).status,
      201,
    );
    assert.equal(
      (
        await f.req(`${base}/${id}`, "PATCH", {
          title: "나".repeat(51),
          expectedTitle: "가".repeat(50),
        })
      ).status,
      400,
    );
    assert.equal((await f.req(`${base}/${id}`)).data.title, "가".repeat(50));
    assert.equal(
      (
        await f.req(`${base}/${id}`, "PATCH", {
          title: "나".repeat(50),
          expectedTitle: "가".repeat(50),
        })
      ).status,
      200,
    );
    assert.equal((await f.req(`${base}/${id}`)).data.title, "나".repeat(50));
  }
});

test("여러 문서의 추가·제목·본문·삭제와 사본끼리의 독립성, 분기 API 제거", async (t) => {
  const f = await fixture(t);
  const base = `/tasks/${f.task.id}/documents`,
    second = randomUUID();
  assert.equal((await f.req(base)).data.documents.length, 1);
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM task_documents").get().n,
    0,
    "조회는 문서를 만들지 않는다",
  );
  assert.equal(getTask(f.db, f.task.id).documentCount, 0);
  await f.save("최초 원본");
  assert.equal(
    (await f.req(base, "POST", { id: second, title: "설계" }, "member")).status,
    201,
  );
  assert.equal(
    (await f.req(base, "POST", { id: second, title: "설계" }, "member")).data
      .documents.length,
    2,
    "추가 재시도는 중복을 만들지 않는다",
  );
  assert.equal(getTask(f.db, f.task.id).documentCount, 2);
  const originalList = await f.req(`/tasks?teamId=${f.teamId}&year=2026`);
  assert.equal(
    originalList.data.tasks.find((task) => task.id === f.task.id).documentCount,
    2,
    "표에는 빈 문서 탭을 포함한 개수만 보낸다",
  );
  const put = (path, markdown, revision, role = "member") =>
    f.req(
      path,
      "PUT",
      { markdown, expectedRevision: revision, operationId: randomUUID() },
      role,
    );
  assert.equal((await put(`${base}/${second}`, "두 번째 본문", 0)).status, 200);
  assert.equal(
    (
      await f.req(`${base}/${second}`, "PATCH", {
        title: "설계안",
        expectedTitle: "설계",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await f.req(`${base}/${second}`, "PATCH", {
        title: "오래된 이름",
        expectedTitle: "설계",
      })
    ).status,
    409,
  );
  const first = await f.sheetClone("사본 A"),
    other = await f.sheetClone("사본 B");
  const copyBase = `/sheet-clones/${first}/tasks/${f.task.id}/documents`,
    otherBase = `/sheet-clones/${other}/tasks/${f.task.id}/documents`;
  const originalCopy = (await f.req(`/sheet-clones/${first}`)).data;
  assert.equal(originalCopy.tasks[0].documentCount, 2);
  const initial = (await f.req(`${copyBase}/${second}`)).data;
  assert.equal(
    (await put(`${copyBase}/${second}`, "사본 A만", initial.revision)).status,
    200,
    "담당자가 아니어도 사본은 편집 가능",
  );
  assert.equal(
    (await f.req(`${otherBase}/${second}`)).data.markdown,
    "두 번째 본문",
  );
  assert.equal(
    (await f.req(`${base}/${second}`)).data.markdown,
    "두 번째 본문",
  );
  await put(`${base}/${second}`, "원본만 변경", 1);
  assert.equal(
    (await f.req(`${copyBase}/${second}`)).data.markdown,
    "사본 A만",
  );
  assert.equal(
    (await f.req(`${otherBase}/${second}`)).data.markdown,
    "두 번째 본문",
  );
  const third = randomUUID();
  assert.equal(
    (
      await f.req(
        copyBase,
        "POST",
        { id: third, title: "사본 추가 문서" },
        "member",
      )
    ).status,
    201,
  );
  await put(
    `${copyBase}/${third}`,
    "추가 본문",
    (await f.req(`${copyBase}/${third}`)).data.revision,
  );
  const updatedCopy = (await f.req(`/sheet-clones/${first}`)).data;
  assert.equal(updatedCopy.tasks[0].documentCount, 3);
  assert.equal(
    updatedCopy.revision,
    originalCopy.revision,
    "문서 개수가 바뀌어도 표의 낙관적 잠금은 독립적이다",
  );
  assert.equal(
    (await f.req(`/sheet-clones/${other}`)).data.tasks[0].documentCount,
    2,
  );
  assert.equal((await f.req(base)).data.documents.length, 2);
  assert.equal((await f.req(otherBase)).data.documents.length, 2);
  assert.equal(
    (
      await f.req(
        `${copyBase}/${third}`,
        "DELETE",
        { expectedRevision: 0 },
        "member",
      )
    ).status,
    409,
  );
  const revision = (await f.req(`${copyBase}/${second}`)).data.revision;
  assert.equal(
    (
      await f.req(
        `${copyBase}/${second}`,
        "DELETE",
        { expectedRevision: revision },
        "viewer",
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.req(
        `${copyBase}/${second}`,
        "DELETE",
        { expectedRevision: revision },
        "member",
      )
    ).status,
    200,
  );
  assert.equal((await f.req(`${base}/${second}`)).status, 200);
  assert.equal((await f.req(`${copyBase}/${second}`)).status, 404);
  assert.equal(
    (await f.req(`/tasks/${f.task.id}/document/versions`)).status,
    404,
  );
  const all = (await f.req(`${copyBase}?content=1`)).data.documents;
  assert.equal(all.length, 2);
  assert.equal(all.find((doc) => doc.id === third).markdown, "추가 본문");
  const clone = await f.req(
    "/sheet-clones",
    "POST",
    {
      teamId: f.teamId,
      sourceId: first,
      year: 2026,
      name: "사본 A 복제",
      referenceDate: "2026-10-16",
      view: defaultView(2026),
      taskIds: [],
    },
    "member",
  );
  assert.equal(clone.status, 201, JSON.stringify(clone.data));
  assert.deepEqual(
    (
      await f.req(
        `/sheet-clones/${clone.data.id}/tasks/${f.task.id}/documents?content=1`,
      )
    ).data.documents,
    all,
  );
  const clonedTask = (await f.req(`/sheet-clones/${clone.data.id}`)).data
    .tasks[0];
  assert.equal(clonedTask.documentCount, 2);
  assert.equal(
    clonedTask.documents,
    undefined,
    "표 조회에 본문이나 참조 목록을 싣지 않는다",
  );
  const removed = await f.req(`${base}/${second}`, "DELETE", {
    expectedRevision: (await f.req(`${base}/${second}`)).data.revision,
  });
  assert.equal(removed.status, 200);
  assert.equal(removed.data.documentCount, 1);
  assert.equal(getTask(f.db, f.task.id).documentCount, 1);
  assert.equal(
    (await f.req(`/sheet-clones/${first}`)).data.tasks[0].documentCount,
    2,
  );
});

test("사본을 반복 자동 저장해도 최신 참조만 보관하고 셀 복원은 독립 문서를 되돌리지 않는다", async (t) => {
  const f = await fixture(t);
  await f.save("원본 본문");
  const id = await f.sheetClone(),
    path = `/sheet-clones/${id}`,
    doc = `${path}/tasks/${f.task.id}/document`;
  for (let n = 0; n < 6; n++)
    assert.equal((await f.saveSheetClone(id, `문서 ${n}`)).status, 200);
  assert.equal(
    f.db
      .prepare(
        "SELECT count(*) n FROM sheet_clone_documents WHERE sheet_clone_id=?",
      )
      .get(id).n,
    1,
  );
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM document_versions").get().n,
    2,
    "원본과 사본의 현재 본문만 필요하다",
  );
  const initial = (await f.req(path)).data;
  const patch = async (sheetClone, operations) =>
    f.req(path, "PATCH", {
      operationId: randomUUID(),
      revision: sheetClone.revision,
      operations,
    });
  let saved = await patch(initial, [
    {
      kind: "cells",
      at: now(),
      changes: [
        {
          taskId: f.task.id,
          key: "title",
          value: "사본 제목",
          expectedVersion: 0,
        },
      ],
    },
  ]);
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  await f.saveSheetClone(id, "독립적으로 먼저 저장한 문서");
  saved = await patch(saved.data, [
    { kind: "restore", at: now(), tasks: initial.tasks },
  ]);
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  assert.equal(
    saved.data.tasks[0].cells.title.value,
    initial.tasks[0].cells.title.value,
  );
  assert.equal((await f.req(doc)).data.markdown, "독립적으로 먼저 저장한 문서");
  const restore = {
    ...saved.data.tasks[0],
    documents: (await f.req(`${path}/tasks/${f.task.id}/documents?content=1`))
      .data.documents,
  };
  saved = await patch(saved.data, [
    { kind: "delete", at: now(), taskIds: [f.task.id] },
  ]);
  assert.equal(saved.status, 200);
  assert.equal((await f.req(doc)).status, 404);
  saved = await patch(saved.data, [
    { kind: "restore", at: now(), tasks: [restore] },
  ]);
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  assert.equal((await f.req(doc)).data.markdown, "독립적으로 먼저 저장한 문서");
  assert.equal(getTaskDocument(f.db, f.task.id).markdown, "원본 본문");
  const foreign = { ...restore, teamId: randomUUID() };
  assert.equal(
    (
      await patch(saved.data, [
        { kind: "restore", at: now(), tasks: [foreign] },
      ])
    ).status,
    400,
  );
});

test("사본 이름 변경은 중복·이전 이름 충돌·열람자 권한을 확인한다", async (t) => {
  const f = await fixture(t),
    a = await f.sheetClone("첫 사본"),
    b = await f.sheetClone("둘째 사본");
  const path = `/sheet-clones/${a}/name`;
  assert.equal(
    (
      await f.req(
        path,
        "PATCH",
        { name: "둘째 사본", expectedName: "첫 사본" },
        "member",
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await f.req(
        path,
        "PATCH",
        { name: "새 이름", expectedName: "첫 사본" },
        "viewer",
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.req(
        path,
        "PATCH",
        { name: "새 이름", expectedName: "첫 사본" },
        "member",
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await f.req(
        path,
        "PATCH",
        { name: "덮어쓰기", expectedName: "첫 사본" },
        "member",
      )
    ).status,
    409,
  );
  assert.equal((await f.req(`/sheet-clones/${b}`)).data.name, "둘째 사본");
});

test("사본 생성 응답 유실 재시도는 원래 사본이 삭제되어도 중복 없이 성공한다", async (t) => {
  const f = await fixture(t);
  await f.save("복사할 본문");
  const source = await f.sheetClone("출발 사본");
  const data = {
    id: randomUUID(),
    sourceId: source,
    teamId: f.teamId,
    year: 2026,
    name: "도착 사본",
    referenceDate: "2026-10-16",
    view: defaultView(2026),
    taskIds: [],
  };
  const first = await f.req("/sheet-clones", "POST", data, "member");
  assert.equal(first.status, 201, JSON.stringify(first.data));
  assert.equal(
    (
      await f.req(
        "/sheet-clones",
        "DELETE",
        { teamId: f.teamId, ids: [source] },
        "member",
      )
    ).status,
    200,
  );
  assert.deepEqual(
    await f
      .req("/sheet-clones", "POST", data, "member")
      .then(({ status, data }) => ({ status, data })),
    { status: 201, data: { id: first.data.id } },
  );
  assert.equal(
    (
      await f.req(
        "/sheet-clones",
        "POST",
        { ...data, name: "다른 요청" },
        "member",
      )
    ).status,
    409,
  );
  assert.equal(
    (await f.req("/sheet-clones", "POST", data, "viewer")).status,
    403,
  );
  assert.equal(
    (await f.req(`/sheet-clones?teamId=${f.teamId}`)).data.sheetClones.length,
    1,
  );
  assert.equal(
    (
      await f.req(
        `/sheet-clones/${first.data.id}/tasks/${f.task.id}/documents/main`,
      )
    ).data.markdown,
    "복사할 본문",
  );
});

test("문서 브라우저 집계는 가상 빈 문서를 제외하고 등록된 빈 탭·접힌 사본을 포함한다", async (t) => {
  const f = await fixture(t);
  const base = `/document-browser/sources?teamId=${f.teamId}&year=2026`;
  assert.equal((await f.req(base)).data.sources[0].documentCount, 0);
  const empty = randomUUID();
  await f.req(`/tasks/${f.task.id}/documents`, "POST", {
    id: empty,
    title: "등록한 빈 문서",
  });
  const sheetCloneId = await f.sheetClone();
  const result = (await f.req(base)).data.sources;
  for (const id of ["live", sheetCloneId]) {
    const source = result.find((source) => source.id === id);
    assert.equal(source.taskCount, 1);
    assert.equal(source.documentCount, 2);
    assert.equal(source.data, undefined);
  }
  const list = (
    await f.req(
      `/document-browser/tasks?teamId=${f.teamId}&year=2026&source=live`,
    )
  ).data;
  assert.equal(list.tasks.length, 1);
  assert.equal(list.tasks[0].documents[1].title, "등록한 빈 문서");
  assert.equal(list.tasks[0].documents[1].hasContent, 0);
  assert.equal(JSON.stringify(list).includes('"markdown"'), false);
  await f.req(`/tasks/${f.task.id}/documents/${empty}`, "DELETE", {
    expectedRevision: 0,
  });
  assert.equal(
    (await f.req(base)).data.sources.find((s) => s.id === "live").documentCount,
    1,
  );
  assert.equal(
    (await f.req(base)).data.sources.find((s) => s.id === sheetCloneId)
      .documentCount,
    2,
  );
});

test("작업 이름 검색은 모든 문서를 표시하고 첫 문서 삭제 시 다음 문서로 바뀐다", async (t) => {
  const f = await fixture(t);
  await f.save("첫 문서의 본문");
  const second = randomUUID();
  await f.req(`/tasks/${f.task.id}/documents`, "POST", {
    id: second,
    title: "후속 검색 문서",
  });
  const copy = await f.sheetClone();
  for (const source of ["live", copy]) {
    const path = `/document-browser/tasks?teamId=${f.teamId}&year=2026&source=${source}&q=문서가`;
    const found = (await f.req(path)).data.tasks[0];
    assert.deepEqual(
      found.documents.map((doc) => doc.id),
      ["main", second],
    );
    const main = `${source === "live" ? "" : `/sheet-clones/${source}`}/tasks/${f.task.id}/documents/main`;
    assert.equal(
      (
        await f.req(main, "DELETE", {
          expectedRevision: (await f.req(main)).data.revision,
        })
      ).status,
      200,
    );
    assert.deepEqual(
      (await f.req(path)).data.tasks[0].documents.map((doc) => doc.id),
      [second],
    );
  }
});

test("문서 브라우저는 작업 이름만 검색하고 미리보기는 사본의 최신 독립 참조를 따른다", async (t) => {
  const f = await fixture(t);
  await f.save("원본에만 있는 고유문구");
  const second = randomUUID();
  await f.req(`/tasks/${f.task.id}/documents`, "POST", {
    id: second,
    title: "문서전용검색어",
  });
  const a = await f.sheetClone("첫 사본"),
    b = await f.sheetClone("둘째 사본");
  const blob = f.db
    .prepare("SELECT data FROM sheet_clones WHERE id=?")
    .get(a).data;
  await f.saveSheetClone(a, "사본에서만 찾는 바다별 검색어");
  assert.deepEqual(
    f.db.prepare("SELECT data FROM sheet_clones WHERE id=?").get(a).data,
    blob,
  );
  const list = async (source, q) =>
    (
      await f.req(
        `/document-browser/tasks?teamId=${f.teamId}&year=2026&source=${source}&q=${encodeURIComponent(q)}`,
      )
    ).data;
  for (const source of ["live", a, b]) {
    for (const q of ["고유문구", "바다별", "문서전용검색어", "문서 1"]) {
      const excluded = await list(source, q);
      assert.equal(excluded.matchedTaskCount, 0);
      assert.equal(excluded.matchedDocumentCount, 0);
      assert.deepEqual(excluded.tasks, []);
      assert.equal(excluded.taskCount, 1);
      assert.equal(excluded.documentCount, 2);
    }
    const matched = await list(source, " 문서가 있는 ");
    assert.equal(matched.matchedTaskCount, 1);
    assert.equal(matched.matchedDocumentCount, 2);
    assert.deepEqual(
      matched.tasks[0].documents.map((doc) => doc.id),
      ["main", second],
    );
  }
  const found = await list(a, "문서가 있는");
  assert.equal(found.tasks[0].id, f.task.id);
  assert.equal(found.tasks[0].documents[0].id, "main");
  assert.equal(
    found.tasks[0].documents[0].preview,
    "사본에서만 찾는 바다별 검색어",
  );
  assert.equal(found.tasks[0].documents[0].markdown, undefined);
  for (const source of ["live", b])
    assert.equal(
      (await list(source, "")).tasks[0].documents[0].preview,
      "원본에만 있는 고유문구",
    );
  await f.req(`/sheet-clones/${a}/tasks/${f.task.id}/documents/main`, "PATCH", {
    title: "찾을 제목",
    expectedTitle: "문서 1",
  });
  assert.equal((await list(a, "찾을 제목")).matchedDocumentCount, 0);
  assert.equal((await list(a, "문서가 있는 업무")).matchedTaskCount, 1);
  const sheetClone = (await f.req(`/sheet-clones/${a}`)).data;
  const renamed = await f.req(`/sheet-clones/${a}`, "PATCH", {
    operationId: randomUUID(),
    revision: sheetClone.revision,
    operations: [
      {
        kind: "cells",
        at: now(),
        changes: [
          {
            taskId: f.task.id,
            key: "title",
            value: "검토 Alpha 작업",
            expectedVersion: sheetClone.tasks[0].cells.title.version,
          },
        ],
      },
    ],
  });
  assert.equal(renamed.status, 200);
  assert.equal((await list(a, " alpha ")).matchedDocumentCount, 2);
  assert.equal((await list(a, "문서가 있는 업무")).matchedTaskCount, 0);
  for (const source of ["live", b]) {
    assert.equal((await list(source, "alpha")).matchedTaskCount, 0);
    assert.equal(
      (await list(source, "문서가 있는 업무")).matchedDocumentCount,
      2,
    );
  }
});

test("문서 미리보기는 페이지와 문서별로 구분한 짧은 한 줄이며 긴 본문은 검색 대상에서 제외한다", async (t) => {
  const f = await fixture(t);
  const markdown =
    "# 시작\n\n- **첫 항목**\n- [x] [설계 링크](https://example.com/design)\n\n![설계 이미지](/images/design.png)\n\n" +
    "긴 본문 내용입니다. ".repeat(500) +
    "끝부분고유검색어";
  assert.equal((await f.save(markdown)).status, 200);
  const emptyId = randomUUID();
  await f.req(`/tasks/${f.task.id}/documents`, "POST", {
    id: emptyId,
    title: "빈 문서",
  });
  await f.save("다른 작업의 main 본문", 0, "lead", f.unassigned.id);
  const copy = await f.sheetClone();
  const list = async (source, extra = "") => {
    const response = await f.req(
      `/document-browser/tasks?teamId=${f.teamId}&year=2026&source=${source}${extra}`,
    );
    assert.equal(response.status, 200);
    return response.data;
  };
  for (const source of ["live", copy]) {
    assert.equal(
      (await list(source, "&q=끝부분고유검색어")).matchedDocumentCount,
      0,
    );
    const found = await list(source, "&q=문서가");
    assert.equal(found.matchedDocumentCount, 2);
    const doc = found.tasks[0].documents[0];
    assert.equal(doc.id, "main");
    assert.ok(
      doc.preview.startsWith("시작 첫 항목 설계 링크 설계 이미지 긴 본문"),
    );
    assert.ok(doc.preview.endsWith("…"));
    assert.ok(Array.from(doc.preview).length <= 240);
    assert.equal(/[\n\r#*]|https:|끝부분고유검색어/.test(doc.preview), false);
    assert.equal(doc.markdown, undefined);
    const all = await list(source);
    assert.equal(
      all.tasks
        .find((task) => task.id === f.task.id)
        .documents.find((doc) => doc.id === emptyId).preview,
      "",
    );
  }
  const first = await list("live", "&limit=1");
  assert.equal(first.tasks.length, 1);
  assert.equal(first.nextOffset, 1);
  const second = await list("live", "&limit=1&offset=1");
  assert.equal(second.tasks.length, 1);
  assert.equal(second.nextOffset, null);
  assert.notEqual(first.tasks[0].id, second.tasks[0].id);
  for (const result of [first, second]) {
    const task = result.tasks[0];
    assert.equal(
      task.documents[0].preview.startsWith("다른 작업의 main 본문"),
      task.id === f.unassigned.id,
    );
  }
  assert.equal((await f.save("원본만 갱신한 본문", 1)).status, 200);
  assert.equal(
    (await list("live")).tasks.find((task) => task.id === f.task.id)
      .documents[0].preview,
    "원본만 갱신한 본문",
  );
  assert.ok(
    (await list(copy)).tasks[0].documents[0].preview.startsWith("시작 첫 항목"),
  );
});

test("문서 브라우저 담당자는 원본과 사본의 속성을 따르고 변경·미지정을 반영한다", async (t) => {
  const f = await fixture(t);
  await f.save("담당자를 표시할 문서");
  const copy = await f.sheetClone();
  const owner = async (source) => {
    const list = (
      await f.req(
        `/document-browser/tasks?teamId=${f.teamId}&year=2026&source=${source}`,
      )
    ).data;
    return list.owners[list.tasks[0].ownerId]?.name || "";
  };
  assert.equal(await owner("live"), "member");
  assert.equal(await owner(copy), "member");
  const changeOwner = async (value) =>
    f.req("/cells/batch", "POST", {
      operationId: randomUUID(),
      createdAt: now(),
      changes: [
        {
          taskId: f.task.id,
          key: "owner",
          value,
          expectedVersion: getTask(f.db, f.task.id).cells.owner.version,
        },
      ],
    });
  assert.equal((await changeOwner(f.people.lead.id)).status, 200);
  assert.equal(await owner("live"), "lead");
  assert.equal(await owner(copy), "member");
  const sheetClone = (await f.req(`/sheet-clones/${copy}`)).data;
  const result = await f.req(`/sheet-clones/${copy}`, "PATCH", {
    operationId: randomUUID(),
    revision: sheetClone.revision,
    operations: [
      {
        kind: "cells",
        at: now(),
        changes: [
          {
            taskId: f.task.id,
            key: "owner",
            value: f.people.supporter.id,
            expectedVersion: sheetClone.tasks.find(
              (task) => task.id === f.task.id,
            ).cells.owner.version,
          },
        ],
      },
    ],
  });
  assert.equal(result.status, 200);
  assert.equal(await owner(copy), "supporter");
  assert.equal(await owner("live"), "lead");
  assert.equal((await changeOwner("")).status, 200);
  assert.equal(await owner("live"), "");
  assert.equal(await owner(copy), "supporter");
});

test("문서 브라우저 프로필은 페이지에서 중복하지 않고 사본의 저장된 이름과 현재 아바타를 함께 표시한다", async (t) => {
  const f = await fixture(t);
  await f.save("프로필 검증 첫 문서");
  const copy = await f.sheetClone();
  const blob = f.db
    .prepare("SELECT data FROM sheet_clones WHERE id=?")
    .get(copy).data;
  await f.save("프로필 검증 둘째 문서", 0, "lead", f.unassigned.id);
  f.db
    .prepare("UPDATE cells SET value=? WHERE task_id=? AND key='owner'")
    .run(json(f.people.member.id), f.unassigned.id);
  const image = `data:image/png;base64,${(
    await sharp({
      create: { width: 2, height: 2, channels: 4, background: "#3467bc" },
    })
      .png()
      .toBuffer()
  ).toString("base64")}`;
  f.db
    .prepare(
      "UPDATE users SET name=?,color=?,avatar_initials=?,avatar_image=? WHERE id=?",
    )
    .run("현재 이름", "#3467bc", "M1", image, f.people.member.id);
  const list = async (source, extra = "") =>
    (
      await f.req(
        `/document-browser/tasks?teamId=${f.teamId}&year=2026&source=${source}${extra}`,
      )
    ).data;
  for (const source of ["live", copy]) {
    const result = await list(source);
    assert.equal(Object.keys(result.owners).length, 1);
    const profile = result.owners[f.people.member.id];
    assert.equal(profile.name, source === "live" ? "현재 이름" : "member");
    assert.equal(profile.color, "#3467bc");
    assert.equal(profile.avatarInitials, "M1");
    assert.equal(profile.avatarImage, image);
    assert.equal(JSON.stringify(result).split(image).length - 1, 1);
    assert.equal(profile.username, undefined);
    assert.equal(profile.teamRoles, undefined);
  }
  assert.equal((await list("live")).tasks.length, 2);
  assert.deepEqual((await list("live", "&q=없는검색어")).owners, {});
  f.db
    .prepare("DELETE FROM memberships WHERE team_id=? AND user_id=?")
    .run(f.teamId, f.people.member.id);
  const formerOwner = (await list("live", "&groupBy=owner")).owners[
    f.people.member.id
  ];
  assert.equal(formerOwner.name, "현재 이름");
  assert.equal(formerOwner.avatarImage, image);
  assert.equal(
    (await list("live", "&groupBy=owner")).groups[0].label,
    "현재 이름",
  );
  const detail = await f.req(
    `/document-browser/task?teamId=${f.teamId}&year=2026&source=live&taskId=${f.task.id}`,
  );
  const formerMember = detail.data.users.find(
    (user) => user.id === f.people.member.id,
  );
  assert.equal(formerMember?.name, "현재 이름");
  assert.equal(formerMember.avatarImage, image);
  assert.equal(
    (
      await f.req(
        `/document-browser/tasks?teamId=${f.teamId}&year=2026`,
        "GET",
        undefined,
        "member",
      )
    ).status,
    403,
  );
  assert.equal(
    (await list(copy)).owners[f.people.member.id].avatarImage,
    image,
  );
  assert.deepEqual(
    f.db.prepare("SELECT data FROM sheet_clones WHERE id=?").get(copy).data,
    blob,
  );
});

test("문서 브라우저 모든 조회는 팀 권한·범위·페이지 한도를 검사한다", async (t) => {
  const f = await fixture(t);
  await f.save("검증 본문");
  const copy = await f.sheetClone();
  for (const path of [
    `/document-browser/sources?teamId=${f.teamId}&year=2026`,
    ...["live", copy].flatMap((source) => [
      `/document-browser/tasks?teamId=${f.teamId}&year=2026&source=${source}&q=검증`,
      `/document-browser/task?teamId=${f.teamId}&year=2026&source=${source}&taskId=${f.task.id}`,
    ]),
  ]) {
    assert.equal((await f.req(path, "GET", undefined, "viewer")).status, 200);
    assert.equal((await f.req(path, "GET", undefined, "outsider")).status, 403);
    assert.equal((await f.req(path, "GET", undefined, null)).status, 401);
  }
  const base = `/document-browser/tasks?teamId=${f.teamId}&source=live`;
  assert.equal((await f.req(`${base}&year=2025`)).data.taskCount, 0);
  assert.equal(
    (await f.req(`${base}&year=2025&startMonth=2`)).data.taskCount,
    0,
  );
  for (const year of ["1999", "2101", "2026.5", "invalid"])
    assert.equal((await f.req(`${base}&year=${year}`)).status, 400);
  assert.equal((await f.req(`${base}&year=2026&limit=101`)).status, 400);
  assert.equal((await f.req(`${base}&year=2026&offset=-1`)).status, 400);
  assert.equal(
    (
      await f.req(
        `/document-browser/task?teamId=${f.teamId}&year=2026&source=${copy}&taskId=${f.unassigned.id}`,
      )
    ).status,
    404,
  );
});

test("문서 브라우저 집계·목록·작업 이름 검색은 선택 연도만 조회하고 여러 연도 작업을 중복하지 않는다", async (t) => {
  const f = await fixture(t);
  await f.save("두 연도에 등록한 작업의 문서");
  f.db
    .prepare("UPDATE tasks SET years=? WHERE id=?")
    .run(json([2026, 2027]), f.task.id);
  const currentCopy = await f.sheetClone();
  const nextTask = (
    await f.req("/tasks", "POST", {
      teamId: f.teamId,
      year: 2027,
      fields: { title: "다음 해에만 등록한 작업" },
    })
  ).data.task;
  await f.req(`/tasks/${nextTask.id}/documents/main`, "PUT", {
    markdown: "다음연도전용검색어",
    expectedRevision: 0,
    operationId: randomUUID(),
  });
  const nextCopy = (
    await f.req("/sheet-clones", "POST", {
      teamId: f.teamId,
      year: 2027,
      name: "다음 연도 사본",
      referenceDate: "2027-01-01",
      view: defaultView(2027),
      taskIds: [f.task.id, nextTask.id],
    })
  ).data.id;
  for (const [year, count, copy] of [
    [2026, 1, currentCopy],
    [2027, 2, nextCopy],
  ]) {
    const query = `teamId=${f.teamId}&year=${year}&startMonth=2`;
    const sources = (await f.req(`/document-browser/sources?${query}`)).data
      .sources;
    assert.deepEqual(
      sources.map((s) => s.id),
      ["live", copy],
    );
    for (const source of sources) {
      assert.equal(source.taskCount, count);
      assert.equal(source.documentCount, count);
      const list = (
        await f.req(`/document-browser/tasks?${query}&source=${source.id}`)
      ).data;
      assert.equal(list.taskCount, count);
      assert.equal(list.documentCount, count);
      assert.equal(
        list.tasks.filter((task) => task.id === f.task.id).length,
        1,
      );
      const search = (
        await f.req(
          `/document-browser/tasks?${query}&source=${source.id}&q=다음`,
        )
      ).data;
      assert.equal(search.matchedDocumentCount, year === 2027 ? 1 : 0);
    }
  }
  assert.equal(
    (
      await f.req(
        `/document-browser/tasks?teamId=${f.teamId}&year=2026&source=${nextCopy}`,
      )
    ).status,
    404,
  );
});

test("문서 브라우저 묶음 보기와 페이지는 다중 구성원 조합·미입력·전체 수를 유지한다", async (t) => {
  const f = await fixture(t);
  await f.save("첫 본문");
  await f.save("두 번째 본문", 0, "lead", f.unassigned.id);
  const base = `/document-browser/tasks?teamId=${f.teamId}&year=2026&source=live&groupBy=supporters&limit=1`;
  const first = (await f.req(base)).data;
  assert.equal(first.taskCount, 2);
  assert.equal(first.tasks.length, 1);
  assert.equal(first.groups.length, 2);
  assert.equal(first.groups.at(-1).label, "미입력");
  assert.equal(first.nextOffset, 1);
  const second = (await f.req(`${base}&offset=1`)).data;
  assert.notEqual(second.tasks[0].id, first.tasks[0].id);
  assert.equal(second.nextOffset, null);
  const matched = (await f.req(`${base}&q=다른 사람`)).data;
  assert.equal(matched.taskCount, 2);
  assert.equal(matched.matchedTaskCount, 1);
  assert.equal(matched.groups.at(-1).matchedTaskCount, 1);
  // Reversed selections belong to the same combination, as in the annual grid.
  const members = [f.people.member.id, f.people.supporter.id];
  for (const [taskId, value] of [
    [f.task.id, members],
    [f.unassigned.id, [...members].reverse()],
  ]) {
    const task = (
      await f.req(
        `/document-browser/task?teamId=${f.teamId}&year=2026&source=live&taskId=${taskId}`,
      )
    ).data.task;
    const saved = await f.req("/cells/batch", "POST", {
      operationId: randomUUID(),
      createdAt: now(),
      changes: [
        {
          taskId,
          key: "supporters",
          value,
          expectedVersion: task.cells.supporters?.version || 0,
        },
      ],
    });
    assert.equal(saved.status, 200);
  }
  const combined = (await f.req(base)).data;
  assert.equal(combined.groups.length, 1);
  assert.equal(combined.groups[0].taskCount, 2);
  assert.equal(combined.groups[0].key, [...members].sort().join(","));
});

test("연간 메모는 팀·연도별로 분리하고 권한·충돌·재시도·버전 참조를 보존한다", async (t) => {
  const f = await fixture(t);
  const base = `/teams/${f.teamId}/years/2026/memos`;
  const id = randomUUID(),
    path = `${base}/${id}`;
  assert.deepEqual((await f.req(base)).data.documents, []);
  for (const role of ["viewer", "outsider"])
    assert.equal((await f.req(base, "POST", { id }, role)).status, 403);
  assert.equal((await f.req(base, "POST", { id }, "member")).status, 201);
  assert.equal((await f.req(base, "POST", { id })).data.documents.length, 1);
  assert.equal((await f.req(base)).data.documents[0].title, "메모 1");
  assert.deepEqual(
    (await f.req(`/teams/${f.teamId}/years/2027/memos`)).data.documents,
    [],
  );
  assert.equal(
    (await f.req(`/teams/${f.teamId}/years/2027/memos/${id}`)).status,
    404,
  );
  assert.equal((await f.req(base, "GET", undefined, "outsider")).status, 403);
  assert.equal((await f.req(path, "GET", undefined, "viewer")).status, 200);
  const save = {
    markdown: "# 연간 기록\n\n- [x] 완료",
    expectedRevision: 0,
    operationId: randomUUID(),
  };
  assert.equal((await f.req(path, "PUT", save, "viewer")).status, 403);
  const saved = await f.req(path, "PUT", save, "member");
  assert.equal(saved.status, 200);
  assert.equal(saved.data.revision, 1);
  // The document browser lists memos with short previews, never their bodies.
  const previews = await f.req(`${base}?preview=1`, "GET", undefined, "viewer");
  assert.equal(previews.status, 200);
  assert.deepEqual(previews.data.documents, [
    {
      ...(await f.req(base)).data.documents[0],
      preview: "연간 기록 완료",
    },
  ]);
  assert.equal(
    (await f.req(`${base}?preview=1`, "GET", undefined, "outsider")).status,
    403,
  );
  assert.deepEqual(
    withoutSync((await f.req(path, "PUT", save, "member")).data),
    withoutSync(saved.data),
  );
  const conflict = await f.req(path, "PUT", {
    ...save,
    operationId: randomUUID(),
    markdown: "덮어쓰기",
  });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.data.details.current.markdown, save.markdown);
  assert.equal(
    (
      await f.req(
        path,
        "PATCH",
        { title: "회의록", expectedTitle: "메모 1" },
        "supporter",
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await f.req(path, "PATCH", {
        title: "낡은 이름",
        expectedTitle: "메모 1",
      })
    ).status,
    409,
  );
  // Unrelated task saves prune unused versions but must retain annual memo bodies.
  await f.save("업무 문서 저장");
  assert.equal((await f.req(path)).data.markdown, save.markdown);
  assert.equal(
    (await f.req(path, "DELETE", { expectedRevision: 0 })).status,
    409,
  );
  assert.equal(
    (await f.req(path, "DELETE", { expectedRevision: 1 }, "viewer")).status,
    403,
  );
  assert.equal(
    (await f.req(path, "DELETE", { expectedRevision: 1 }, "supporter")).status,
    200,
  );
  assert.equal((await f.req(path)).status, 404);
  assert.deepEqual((await f.req(base)).data.documents, []);
});

test("연간 메모는 이미지·백업을 보존하고 제목·본문 크기·목록 상한을 검사한다", async (t) => {
  const f = await fixture(t);
  const base = `/teams/${f.teamId}/years/2026/memos`;
  const id = randomUUID(),
    path = `${base}/${id}`;
  assert.equal(
    (await f.req(base, "POST", { id, title: "가".repeat(51) })).status,
    400,
  );
  await f.req(base, "POST", { id });
  const image = new FormData();
  image.append(
    "image",
    new Blob(
      [
        await sharp({
          create: { width: 2, height: 2, channels: 4, background: "#aaccff" },
        })
          .png()
          .toBuffer(),
      ],
      { type: "image/png" },
    ),
    "memo.png",
  );
  assert.equal(
    (await f.req(`${path}/images`, "POST", image, "viewer")).status,
    403,
  );
  const uploaded = await f.req(`${path}/images`, "POST", image, "member");
  assert.equal(uploaded.status, 201);
  const markdown = `# 이미지 메모\n\n![메모](${uploaded.data.url})`;
  const payload = { markdown, expectedRevision: 0, operationId: randomUUID() };
  assert.equal(
    (
      await f.req(path, "PUT", {
        ...payload,
        markdown: "가".repeat(MAX_DOCUMENT_BYTES),
      })
    ).status,
    400,
  );
  assert.equal((await f.req(path, "PUT", payload)).status, 200);
  const backup = backupDatabase(f.path, join(f.dir, "memos.sqlite"), {
    documentImagesDir: f.images,
  });
  const restoredPath = restoreDatabase(
    backup,
    join(f.dir, "memos-restored.sqlite"),
    { documentImagesDir: join(f.dir, "restored-images") },
  );
  const restored = openDatabase(restoredPath);
  try {
    const row = restored
      .prepare("SELECT version_id FROM annual_memos WHERE id=?")
      .get(id);
    assert.equal(
      restored
        .prepare("SELECT markdown FROM document_versions WHERE id=?")
        .get(row.version_id).markdown,
      markdown,
    );
  } finally {
    restored.close();
  }
  for (let n = 1; n < 50; n++)
    assert.equal((await f.req(base, "POST", { id: randomUUID() })).status, 201);
  assert.equal((await f.req(base, "POST", { id: randomUUID() })).status, 400);
  const teamList = `/teams/${f.teamId}/memos`;
  const another = `/teams/${f.teamId}/years/2027/memos`;
  assert.equal(
    (await f.req(another, "POST", { id, title: "새해" })).status,
    201,
  );
  const combined = await f.req(teamList, "GET", undefined, "viewer");
  assert.equal(combined.data.documents.length, 51);
  const ids = combined.data.documents.map((doc) => doc.id);
  assert.deepEqual(ids.slice(0, 2), [`2026:${id}`, `2027:${id}`]);
  const order = { expectedIds: ids, ids: [...ids].reverse() };
  assert.equal(
    (await f.req(teamList, "GET", undefined, "outsider")).status,
    403,
  );
  assert.equal(
    (await f.req(`${teamList}/reorder`, "POST", order, "viewer")).status,
    403,
  );
  assert.equal(
    (await f.req(`${teamList}/reorder`, "POST", order, "member")).status,
    200,
  );
  const clone = await f.sheetClone("연도별 중복 ID");
  const copy = `/sheet-clones/${clone}/memos`;
  const copied = (await f.req(copy)).data.documents;
  const copiedIds = copied.map((doc) => doc.id);
  assert.equal(new Set(copiedIds).size, 51);
  assert.equal(copied.at(-2).title, "새해");
  assert.equal(
    (await f.req(`${copy}/${copiedIds.at(-1)}`)).data.markdown,
    markdown,
  );
  assert.equal(
    (
      await f.req(`${copy}/reorder`, "POST", {
        expectedIds: copiedIds,
        ids: [...copiedIds].reverse(),
      })
    ).status,
    200,
  );
  assert.equal(
    (await f.req(`/teams/${f.teamId}/years/1999/memos`)).status,
    400,
  );
});

test("연간 메모 순서는 권한과 전체 목록을 검증하고 동시 변경·재시도에서 본문을 보존한다", async (t) => {
  const f = await fixture(t);
  const base = `/teams/${f.teamId}/years/2026/memos`;
  const ids = [randomUUID(), randomUUID(), randomUUID()];
  for (const id of ids) await f.req(base, "POST", { id });
  await f.req(`${base}/${ids[0]}`, "PUT", {
    markdown: "# 이동 중 보존할 문서",
    expectedRevision: 0,
    operationId: randomUUID(),
  });
  const before = (await f.req(`${base}/${ids[0]}`)).data;
  const next = [ids[2], ids[0], ids[1]];
  const payload = { ids: next, expectedIds: ids };
  for (const role of ["viewer", "outsider"])
    assert.equal(
      (await f.req(`${base}/reorder`, "POST", payload, role)).status,
      403,
    );
  const saved = await f.req(`${base}/reorder`, "POST", payload, "member");
  assert.equal(saved.status, 200);
  assert.deepEqual(
    saved.data.documents.map((doc) => doc.id),
    next,
  );
  assert.deepEqual(
    (await f.req(`${base}/reorder`, "POST", payload, "member")).data,
    saved.data,
  );
  assert.deepEqual(
    withoutSync((await f.req(`${base}/${ids[0]}`)).data),
    withoutSync(before),
  );
  const stale = await f.req(`${base}/reorder`, "POST", {
    ids: [...ids].reverse(),
    expectedIds: ids,
  });
  assert.equal(stale.status, 409);
  assert.deepEqual(
    stale.data.details.documents.map((doc) => doc.id),
    next,
  );
  for (const bad of [[ids[0], ids[0], ids[1]], [], Array(51).fill(ids[0])])
    assert.equal(
      (await f.req(`${base}/reorder`, "POST", { ids: bad, expectedIds: next }))
        .status,
      400,
    );
  const foreignId = randomUUID();
  await f.req(`/teams/${f.teamId}/years/2027/memos`, "POST", { id: foreignId });
  assert.equal(
    (
      await f.req(`${base}/reorder`, "POST", {
        ids: [ids[0], ids[1], foreignId],
        expectedIds: next,
      })
    ).status,
    409,
  );
  const added = randomUUID();
  await f.req(base, "POST", { id: added });
  assert.equal((await f.req(`${base}/reorder`, "POST", payload)).status, 409);
  assert.deepEqual(
    (await f.req(base)).data.documents.map((doc) => doc.id),
    [...next, added],
  );
  await f.req(`${base}/${ids[1]}`, "DELETE", { expectedRevision: 0 });
  assert.equal(
    (
      await f.req(`${base}/reorder`, "POST", {
        ids: [...next, added],
        expectedIds: [...next, added],
      })
    ).status,
    409,
  );
  const current = [ids[2], ids[0], added];
  assert.equal(
    (
      await f.req(`${base}/reorder`, "POST", {
        ids: [...current].reverse(),
        expectedIds: current,
      })
    ).status,
    200,
  );
  assert.deepEqual(
    withoutSync((await f.req(`${base}/${ids[0]}`)).data),
    withoutSync(before),
  );
});

test("사본 메모는 제목·순서·빈 문서도 복사하고 본문 버전을 공유하며 사본의 최신 참조로 재복사한다", async (t) => {
  const f = await fixture(t);
  const base = `/teams/${f.teamId}/years/2026/memos`;
  const a = randomUUID(),
    b = randomUUID();
  await f.req(base, "POST", { id: a, title: "연간 회의록" });
  await f.req(base, "POST", { id: b, title: "빈 메모" });
  const markdown =
    "# 저장 시점 기록\n\n" + "사본에서 공유할 본문입니다. ".repeat(5000);
  await f.req(`${base}/${a}`, "PUT", {
    markdown,
    expectedRevision: 0,
    operationId: randomUUID(),
  });
  await f.req(`${base}/reorder`, "POST", { ids: [b, a], expectedIds: [a, b] });
  const later = randomUUID();
  await f.req(`/teams/${f.teamId}/years/2027/memos`, "POST", {
    id: later,
    title: "다른 연도 메모",
  });
  const versions = () =>
    f.db.prepare("SELECT COUNT(*) AS n FROM document_versions").get().n;
  const beforeVersions = versions();
  const id = randomUUID();
  const payload = {
    id,
    teamId: f.teamId,
    year: 2026,
    name: "메모 포함 사본",
    referenceDate: "2026-10-18",
    view: defaultView(2026),
    taskIds: [],
  };
  assert.equal((await f.req("/sheet-clones", "POST", payload)).status, 201);
  const copy = `/sheet-clones/${id}/memos`;
  assert.deepEqual(
    (await f.req(copy)).data.documents.map((doc) => [doc.id, doc.title]),
    [
      [b, "빈 메모"],
      [later, "다른 연도 메모"],
      [a, "연간 회의록"],
    ],
  );
  const row = f.db.prepare("SELECT data FROM sheet_clones WHERE id=?").get(id);
  assert.equal(decodeSheetClone(row.data).tasks.length, 0);
  assert.ok(row.data.length < 5000, "사본 표 BLOB에 메모 본문을 넣지 않는다");
  assert.equal(
    versions(),
    beforeVersions,
    "복사 시 기존 본문 버전 참조만 연결한다",
  );
  const originalRef = f.db
    .prepare("SELECT version_id FROM annual_memos WHERE id=?")
    .get(a).version_id;
  assert.equal(
    f.db
      .prepare(
        "SELECT version_id FROM sheet_clone_memos WHERE sheet_clone_id=? AND id=?",
      )
      .get(id, a).version_id,
    originalRef,
  );
  const sheet = (await f.req(`/sheet-clones/${id}`)).data;
  assert.equal(JSON.stringify(sheet).includes("저장 시점 기록"), false);
  assert.equal((await f.req(copy)).data.documents[1].markdown, undefined);
  assert.equal((await f.req(`${copy}/${a}`)).data.markdown, markdown);
  await f.req(`${base}/${a}`, "PUT", {
    markdown: "원본 이후 수정",
    expectedRevision: 1,
    operationId: randomUUID(),
  });
  assert.equal((await f.req("/sheet-clones", "POST", payload)).status, 201);
  assert.equal(
    (await f.req(`${copy}/${a}`)).data.markdown,
    markdown,
    "생성 응답 유실 재시도는 메모를 다시 복사하지 않는다",
  );
  const edit = {
    markdown: "사본에서만 수정한 내용",
    expectedRevision: 0,
    operationId: randomUUID(),
  };
  assert.equal((await f.req(`${copy}/${a}`, "PUT", edit)).status, 200);
  assert.equal((await f.req(`${copy}/${a}`, "PUT", edit)).data.revision, 1);
  assert.equal((await f.req(`${base}/${a}`)).data.markdown, "원본 이후 수정");
  assert.equal(
    (
      await f.req(`${copy}/${a}`, "PATCH", {
        title: "사본 회의록",
        expectedTitle: "연간 회의록",
      })
    ).status,
    200,
  );
  await f.req(`${copy}/reorder`, "POST", {
    ids: [a, b, later],
    expectedIds: [b, later, a],
  });
  const beforeClone = versions();
  const clone = await f.req("/sheet-clones", "POST", {
    ...payload,
    id: randomUUID(),
    name: "메모 재복사",
    sourceId: id,
  });
  assert.equal(clone.status, 201);
  assert.equal(versions(), beforeClone);
  const cloned = `/sheet-clones/${clone.data.id}/memos`;
  assert.deepEqual(
    (await f.req(cloned)).data.documents.map((doc) => [doc.id, doc.title]),
    [
      [a, "사본 회의록"],
      [b, "빈 메모"],
      [later, "다른 연도 메모"],
    ],
  );
  assert.equal((await f.req(`${cloned}/${a}`)).data.markdown, edit.markdown);
  assert.deepEqual(
    f.db.prepare("SELECT data FROM sheet_clones WHERE id=?").get(id).data,
    row.data,
    "메모 본문·제목·순서는 표 BLOB을 다시 쓰지 않는다",
  );
  assert.equal(
    (await f.req(`/sheet-clones/${id}`)).data.revision,
    sheet.revision,
  );
  assert.equal(
    (await f.req(`${copy}/${a}`, "DELETE", { expectedRevision: 1 })).status,
    200,
  );
  assert.equal((await f.req(`${cloned}/${a}`)).data.markdown, edit.markdown);
  assert.equal((await f.req(`${base}/${a}`)).data.markdown, "원본 이후 수정");
});

test("사본 메모의 편집·재정렬 권한과 충돌은 표 편집과 분리하고 삭제·추가를 원본에 반영하지 않는다", async (t) => {
  const f = await fixture(t);
  const original = `/teams/${f.teamId}/years/2026/memos`;
  const a = randomUUID(),
    b = randomUUID();
  await f.req(original, "POST", { id: a });
  await f.req(original, "POST", { id: b });
  const id = await f.sheetClone("메모 권한 사본");
  const base = `/sheet-clones/${id}/memos`;
  const sheet = (await f.req(`/sheet-clones/${id}`)).data;
  for (const role of ["viewer", "outsider"]) {
    const expectStatus = role === "viewer" ? 200 : 403;
    assert.equal(
      (await f.req(base, "GET", undefined, role)).status,
      expectStatus,
    );
    assert.equal(
      (await f.req(`${base}/${a}`, "GET", undefined, role)).status,
      expectStatus,
    );
    for (const [path, method, body] of [
      [base, "POST", { id: randomUUID() }],
      [
        `${base}/${a}`,
        "PUT",
        {
          markdown: "권한 없는 수정",
          expectedRevision: 0,
          operationId: randomUUID(),
        },
      ],
      [`${base}/${a}`, "PATCH", { title: "변경", expectedTitle: "메모 1" }],
      [`${base}/${a}`, "DELETE", { expectedRevision: 0 }],
      [`${base}/reorder`, "POST", { ids: [b, a], expectedIds: [a, b] }],
    ])
      assert.equal((await f.req(path, method, body, role)).status, 403);
  }
  const saved = await f.req(
    `${base}/${a}`,
    "PUT",
    {
      markdown: "사본 독립 저장",
      expectedRevision: 0,
      operationId: randomUUID(),
    },
    "member",
  );
  assert.equal(saved.status, 200);
  assert.deepEqual(
    (
      await f.req(`${base}?preview=1`, "GET", undefined, "viewer")
    ).data.documents.map(({ id, hasContent, preview, markdown }) => ({
      id,
      hasContent: !!hasContent,
      preview,
      markdown,
    })),
    [
      {
        id: a,
        hasContent: true,
        preview: "사본 독립 저장",
        markdown: undefined,
      },
      { id: b, hasContent: false, preview: "", markdown: undefined },
    ],
  );
  assert.deepEqual(
    (await f.req(`${original}?preview=1`)).data.documents.map(
      (doc) => doc.preview,
    ),
    ["", ""],
  );
  const conflict = await f.req(`${base}/${a}`, "PUT", {
    markdown: "낡은 입력",
    expectedRevision: 0,
    operationId: randomUUID(),
  });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.data.details.current.markdown, "사본 독립 저장");
  assert.equal(
    (await f.req(`${base}/${a}`, "DELETE", { expectedRevision: 0 })).status,
    409,
  );
  const c = randomUUID();
  assert.equal((await f.req(base, "POST", { id: c })).status, 201);
  assert.equal((await f.req(base, "POST", { id: c })).data.documents.length, 3);
  assert.equal(
    (
      await f.req(`${base}/reorder`, "POST", {
        ids: [c, b, a],
        expectedIds: [a, b, c],
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await f.req(`${base}/reorder`, "POST", {
        ids: [a, c, b],
        expectedIds: [a, b, c],
      })
    ).status,
    409,
  );
  const edited = await f.req(`/sheet-clones/${id}`, "PATCH", {
    operationId: randomUUID(),
    revision: sheet.revision,
    operations: [
      {
        kind: "cells",
        at: now(),
        changes: [
          {
            taskId: f.task.id,
            key: "title",
            value: "표도 독립 저장",
            expectedVersion: sheet.tasks[0].cells.title.version,
          },
        ],
      },
    ],
  });
  assert.equal(edited.status, 200, "메모 저장으로 표 revision을 바꾸지 않는다");
  assert.equal((await f.req(`${base}/${a}`)).data.markdown, "사본 독립 저장");
  assert.equal((await f.req(`${original}/${a}`)).data.markdown, "");
  assert.equal((await f.req(`${original}/${c}`)).status, 404);
  assert.equal(
    (await f.req(`/sheet-clones/${randomUUID()}/memos`)).status,
    404,
  );
  await f.req(`${base}/${a}`, "DELETE", { expectedRevision: 1 });
  assert.equal((await f.req(`${original}/${a}`)).status, 200);
  const otherYear = await f.req("/sheet-clones", "POST", {
    teamId: f.teamId,
    year: 2027,
    name: "다음 연도 사본",
    referenceDate: "2026-10-18",
    view: defaultView(2027),
    taskIds: [],
  });
  assert.deepEqual(
    (
      await f.req(`/sheet-clones/${otherYear.data.id}/memos`)
    ).data.documents.map((doc) => doc.id),
    [a, b],
  );
});

test("사본에서만 참조하는 메모 이미지·본문은 정리·JSON 반출·백업 후 보존하고 마지막 사본 삭제 시 정리한다", async (t) => {
  const f = await fixture(t);
  const original = `/teams/${f.teamId}/years/2026/memos`;
  const memoId = randomUUID();
  await f.req(original, "POST", { id: memoId });
  const image = new FormData();
  image.append(
    "image",
    new Blob(
      [
        await sharp({
          create: { width: 3, height: 3, channels: 4, background: "#7bbcff" },
        })
          .png()
          .toBuffer(),
      ],
      { type: "image/png" },
    ),
    "memo.png",
  );
  const url = (await f.req(`${original}/${memoId}/images`, "POST", image)).data
    .url;
  const markdown = `# 사본에 보존할 이미지\n\n![기록](${url})`;
  await f.req(`${original}/${memoId}`, "PUT", {
    markdown,
    expectedRevision: 0,
    operationId: randomUUID(),
  });
  const id = await f.sheetClone("이미지 메모 사본");
  const base = `/sheet-clones/${id}/memos`;
  const versionId = f.db
    .prepare(
      "SELECT version_id FROM sheet_clone_memos WHERE sheet_clone_id=? AND id=?",
    )
    .get(id, memoId).version_id;
  await f.req(`${original}/${memoId}`, "DELETE", { expectedRevision: 1 });
  await f.save("무관한 업무 문서 정리");
  assert.equal((await f.req(`${base}/${memoId}`)).data.markdown, markdown);
  assert.equal(
    (await f.req(`${base}/${memoId}/images`, "POST", image, "viewer")).status,
    403,
  );
  assert.equal(
    (await f.req(`${base}/${memoId}/images`, "POST", image, "member")).status,
    201,
  );
  const sheetClone = (await f.req(`/sheet-clones/${id}`)).data;
  for (const source of [undefined, id]) {
    const exported = await f.req("/export", "POST", {
      teamId: f.teamId,
      year: 2026,
      format: "json",
      scope: "all",
      ...(source
        ? { sheetCloneId: source, revision: sheetClone.revision }
        : {}),
    });
    assert.equal(exported.status, 200);
    assert.equal(exported.data.schemaVersion, 7);
    const memos = source
      ? exported.data.memos
      : exported.data.sheetClones.find((row) => row.name === "이미지 메모 사본")
          .data.memos;
    assert.deepEqual(memos, [{ id: memoId, title: "메모 1", markdown }]);
    assert.ok(exported.data.documentImages.some((item) => item.url === url));
  }
  const backup = backupDatabase(f.path, join(f.dir, "copy-memos.sqlite"), {
    documentImagesDir: f.images,
  });
  const restoredPath = restoreDatabase(
    backup,
    join(f.dir, "copy-memos-restored.sqlite"),
    { documentImagesDir: join(f.dir, "copy-memos-images") },
  );
  const restored = openDatabase(restoredPath);
  try {
    assert.equal(
      restored
        .prepare("SELECT markdown FROM document_versions WHERE id=?")
        .get(versionId).markdown,
      markdown,
    );
    assert.equal(
      restored
        .prepare(
          "SELECT version_id FROM sheet_clone_memos WHERE sheet_clone_id=? AND id=?",
        )
        .get(id, memoId).version_id,
      versionId,
    );
  } finally {
    restored.close();
  }
  assert.equal(
    (await f.req("/sheet-clones", "DELETE", { teamId: f.teamId, ids: [id] }))
      .status,
    200,
  );
  assert.equal(
    f.db
      .prepare("SELECT 1 FROM sheet_clone_memos WHERE sheet_clone_id=?")
      .get(id),
    undefined,
  );
  assert.equal(
    f.db.prepare("SELECT 1 FROM document_versions WHERE id=?").get(versionId),
    undefined,
  );
});

for (const transport of ["direct", "shared"])
  for (const kind of ["task", "sheet-clone-task", "memo", "sheet-clone-memo"]) {
    test(`${transport} ${kind} 문서 SSE는 별도 문서 격리·UUID/숫자 순서·재연결·권한 회수를 보장한다`, async (t) => {
      const { documentStream } =
        await import("../support/document-events-helper.mjs");
      const f = await fixture(t);
      const sheetCloneId = await f.sheetClone();
      const memoId = randomUUID();
      const collection =
        kind === "memo"
          ? `/teams/${f.teamId}/years/2026/memos`
          : `/sheet-clones/${sheetCloneId}/memos`;
      if (kind.endsWith("memo"))
        assert.equal(
          (await f.req(collection, "POST", { id: memoId })).status,
          201,
        );
      const path =
        kind === "task"
          ? `/tasks/${f.task.id}/documents/main`
          : kind === "sheet-clone-task"
            ? `/sheet-clones/${sheetCloneId}/tasks/${f.task.id}/documents/main`
            : `${collection}/${memoId}`;
      assert.equal(
        (await f.req(`${path}/events`, "GET", undefined, "outsider")).status,
        403,
      );
      const connect = async () => {
        if (transport === "direct")
          return documentStream(t, f.baseURL, path, f.people.viewer.token);
        const stream = await documentStream(
          t,
          f.baseURL,
          "",
          f.people.viewer.token,
          "",
          { streams: [{ id: 1, path: `/api${path}/events` }] },
        );
        return {
          close: stream.close,
          async next() {
            const { event, data } = await stream.next();
            assert.equal(event, "stream");
            assert.equal(data.id, 1);
            return { event: data.event, data: JSON.parse(data.data) };
          },
        };
      };
      const stream = await connect();
      const initial = (await stream.next()).data;
      const first = await f.req(path, "PUT", {
        markdown: "첫 본문",
        expectedRevision: initial.revision,
        operationId: randomUUID(),
      });
      assert.equal(first.status, 200);
      const remote = (await stream.next()).data;
      assert.equal(remote.markdown, "첫 본문");
      assert.ok(remote.sync.sequence > initial.sync.sequence);
      assert.deepEqual(remote.sync, first.data.sync);
      assert.equal(
        typeof remote.revision,
        kind === "sheet-clone-task" ? "string" : "number",
      );
      // Copies are isolated even where their source task/document IDs match.
      const otherPath =
        kind === "task"
          ? `/sheet-clones/${sheetCloneId}/tasks/${f.task.id}/documents/main`
          : `/tasks/${f.task.id}/documents/main`;
      assert.equal((await f.req(otherPath)).data.markdown, "");
      stream.close();
      const second = await f.req(path, "PUT", {
        markdown: "재연결 본문",
        expectedRevision: remote.revision,
        operationId: randomUUID(),
      });
      const reconnected = await connect();
      assert.equal((await reconnected.next()).data.markdown, "재연결 본문");
      f.db
        .prepare("DELETE FROM memberships WHERE team_id=? AND user_id=?")
        .run(f.teamId, f.people.viewer.id);
      await f.req(path, "PUT", {
        markdown: "비공개",
        expectedRevision: second.data.revision,
        operationId: randomUUID(),
      });
      assert.equal((await reconnected.next()).event, "access-revoked");
    });
  }

test("팀·사본·문서 목록 변경 알림은 권한을 검사하고 실패와 개인 보기는 제외한다", async (t) => {
  const { documentStream } =
    await import("../support/document-events-helper.mjs");
  const f = await fixture(t);
  const path = `/teams/${f.teamId}`;
  assert.equal(
    (await f.req(`${path}/events`, "GET", undefined, "outsider")).status,
    403,
  );
  const stream = await documentStream(
    t,
    f.baseURL,
    path,
    f.people.viewer.token,
  );
  const initial = (await stream.next()).data.revision;
  await f.req(`/tasks/${f.task.id}`, "PATCH", {
    updatedAt: "stale",
    years: [2026, 2027],
  });
  await f.req("/views", "PUT", {
    teamId: f.teamId,
    name: "__current",
    data: defaultView(2026),
  });
  const unchanged = await documentStream(
    t,
    f.baseURL,
    path,
    f.people.viewer.token,
  );
  assert.equal((await unchanged.next()).data.revision, initial);
  const collection = `/tasks/${f.task.id}/documents`;
  const list = await documentStream(
    t,
    f.baseURL,
    collection,
    f.people.viewer.token,
  );
  await list.next();
  const documentId = randomUUID();
  await f.req(collection, "POST", { id: documentId }, "lead", {
    "X-Client-ID": "test-client",
  });
  assert.equal((await list.next()).data.clientId, "test-client");
  assert.equal((await stream.next()).data.clientId, "test-client");
  assert.equal((await unchanged.next()).data.clientId, "test-client");
  const sheetCloneId = await f.sheetClone();
  const sheetClone = await documentStream(
    t,
    f.baseURL,
    `/sheet-clones/${sheetCloneId}`,
    f.people.viewer.token,
  );
  await sheetClone.next();
  await f.req(`/sheet-clones/${sheetCloneId}/name`, "PATCH", {
    name: "다른 이름",
    expectedName: "보존 보고본",
  });
  assert.equal((await sheetClone.next()).event, "document");
});

test(`POST 공유 SSE는 셀·목록·본문을 분리 전달하고 커서 복구·개별 권한 회수를 유지한다`, async (t) => {
  const { documentStream } =
    await import("../support/document-events-helper.mjs");
  const f = await fixture(t);
  const docPath = `/tasks/${f.task.id}/documents/main`;
  await f.save("공유 연결 본문");
  const snapshot = await f.req(`/tasks?teamId=${f.teamId}&year=2026`);
  const subscriptions = [
    {
      id: 1,
      path: `/api/cells/events?teamId=${f.teamId}&year=2026&after=${snapshot.headers.get("X-Cell-Event-ID")}`,
    },
    { id: 2, path: `/api/tasks/${f.task.id}/documents/events` },
    { id: 3, path: `/api${docPath}/events` },
    { id: 4, path: `/api/teams/${randomUUID()}/events` },
  ];
  const connect = () =>
    documentStream(t, f.baseURL, "", f.people.viewer.token, "", {
      streams: subscriptions,
    });
  const stream = await connect();
  const initial = [];
  for (let i = 0; i < 5; i++) initial.push(await stream.next());
  assert.deepEqual(
    initial.map(({ event, data }) => [event, data.id, data.event]),
    [
      ["stream", 1, "ready"],
      ["stream", 2, "document"],
      ["stream", 3, "document"],
      ["stream", 4, "access-revoked"],
      ["closed", 4, undefined],
    ],
  );
  assert.equal(JSON.parse(initial[2].data.data).markdown, "공유 연결 본문");
  const rename = await f.req(docPath, "PATCH", {
    title: "변경 제목",
    expectedTitle: "문서 1",
  });
  assert.equal(rename.status, 200);
  const list = (await stream.next()).data;
  assert.equal(list.id, 2);
  assert.equal(list.event, "document");
  const changeCell = (value) =>
    f.req("/cells/batch", "POST", {
      operationId: randomUUID(),
      createdAt: new Date().toISOString(),
      changes: [
        {
          taskId: f.task.id,
          key: "title",
          value,
          expectedVersion: getTask(f.db, f.task.id).cells.title.version,
        },
      ],
    });
  assert.equal((await changeCell("연결 중 변경")).status, 200);
  const cell = (await stream.next()).data;
  assert.equal(cell.id, 1);
  assert.equal(cell.event, "cells");
  assert.equal(unpack(JSON.parse(cell.data)).cells[0].value, "연결 중 변경");
  stream.close();
  assert.equal((await changeCell("연결 단절 중 변경")).status, 200);
  subscriptions[0].lastEventId = cell.lastEventId;
  subscriptions.pop();
  const reconnected = await connect();
  const replayed = (await reconnected.next()).data;
  assert.equal(replayed.event, "cells");
  assert.equal(
    unpack(JSON.parse(replayed.data)).cells[0].value,
    "연결 단절 중 변경",
  );
  assert.notEqual(replayed.lastEventId, cell.lastEventId);
  assert.equal((await reconnected.next()).data.event, "ready");
  assert.equal((await reconnected.next()).data.id, 2);
  assert.equal((await reconnected.next()).data.id, 3);
  f.db
    .prepare("DELETE FROM memberships WHERE team_id=? AND user_id=?")
    .run(f.teamId, f.people.viewer.id);
  assert.equal((await f.save("회수 이후 비공개 본문", 1)).status, 200);
  const denied = await reconnected.next();
  assert.equal(denied.data.id, 3);
  assert.equal(denied.data.event, "access-revoked");
  assert.deepEqual(JSON.parse(denied.data.data), { status: 403 });
  assert.equal((await reconnected.next()).event, "closed");
  assert.equal((await changeCell("회수 이후 비공개 셀")).status, 200);
  const cellDenied = (await reconnected.next()).data;
  assert.equal(cellDenied.event, "access-revoked");
  assert.deepEqual(JSON.parse(cellDenied.data), { status: 403 });
  assert.equal((await reconnected.next()).event, "closed");
});

test("공유 SSE는 인증과 구독 경로·중복·개수 제한을 검사한다", async (t) => {
  const { documentStream } =
    await import("../support/document-events-helper.mjs");
  const f = await fixture(t);
  const valid = { id: 1, path: `/api/tasks/${f.task.id}/documents/events` };
  const request = (streams, role = "lead") =>
    f.req("/events", "POST", { streams }, role);
  assert.equal((await request([valid], null)).status, 401);
  for (const streams of [
    [],
    [valid, valid],
    Array.from({ length: 257 }, (_, id) => ({ ...valid, id })),
    [{ id: 1, path: "/api/bootstrap" }],
    [{ id: 1, path: "/api/events" }],
    [{ id: 1, path: "https://example.com/api/events" }],
    [{ ...valid, lastEventId: "a".repeat(129) }],
    [{ id: 1, path: "/api/teams/%E0%A4%A/events" }],
  ])
    assert.equal((await request(streams)).status, 400);
  const denied = await documentStream(
    t,
    f.baseURL,
    "",
    f.people.outsider.token,
    "",
    { streams: [valid] },
  );
  assert.equal((await denied.next()).data.event, "access-revoked");
  assert.equal((await denied.next()).event, "closed");
  await assert.rejects(denied.next(), /stream ended before event/);
});

test("POST 공유 SSE는 긴 구독 목록을 URL 없이 받고 인증·출처·개수 제한을 유지한다", async (t) => {
  const { documentStream } =
    await import("../support/document-events-helper.mjs");
  const f = await fixture(t);
  const subscriptions = Array.from({ length: 70 }, (_, id) => ({
    id,
    path: `/api/tasks/${f.task.id}/documents/events?unused=${"x".repeat(100)}`,
  }));
  const stream = await documentStream(
    t,
    f.baseURL,
    "",
    f.people.viewer.token,
    "",
    { streams: subscriptions },
  );
  for (let id = 0; id < subscriptions.length; id++) {
    const message = await stream.next();
    assert.equal(message.event, "stream");
    assert.equal(message.data.id, id);
    assert.equal(message.data.event, "document");
  }
  assert.equal(
    (await f.req("/events", "POST", { streams: subscriptions }, null)).status,
    401,
  );
  assert.equal(
    (
      await f.req("/events", "POST", { streams: subscriptions }, "lead", {
        "X-Requested-With": "",
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await f.req("/events", "POST", {
        streams: Array.from({ length: 257 }, (_, id) => ({
          ...subscriptions[0],
          id,
        })),
      })
    ).status,
    400,
  );
});

test("공유 SSE의 큰 초기 본문은 버퍼를 비우며 모두 전달하고 연결 중단 후 구독을 정리한다", async (t) => {
  const { documentStream } =
    await import("../support/document-events-helper.mjs");
  const f = await fixture(t);
  const markdown = "가".repeat(85000);
  await f.save(markdown);
  const subscriptions = Array.from({ length: 70 }, (_, id) => ({
    id,
    path: `/api/tasks/${f.task.id}/documents/main/events`,
  }));
  const stream = await documentStream(
    t,
    f.baseURL,
    "",
    f.people.viewer.token,
    "",
    { streams: subscriptions },
  );
  for (let id = 0; id < subscriptions.length; id++) {
    const message = await stream.next();
    assert.equal(message.event, "stream");
    assert.equal(message.data.id, id);
    assert.equal(JSON.parse(message.data.data).markdown, markdown);
  }
  stream.close();
  const reconnect = await documentStream(
    t,
    f.baseURL,
    "",
    f.people.viewer.token,
    "",
    { streams: [subscriptions[0]] },
  );
  assert.equal(
    JSON.parse((await reconnect.next()).data.data).markdown,
    markdown,
  );
});

test("공유 SSE 재구독은 변경 없는 시트·목록·본문을 생략하고 무구독 중 변경은 보존한다", async (t) => {
  const { documentStream } =
    await import("../support/document-events-helper.mjs");
  const f = await fixture(t);
  await f.save("최초 본문");
  const subscriptions = [
    { id: 1, path: `/api/teams/${f.teamId}/events` },
    { id: 2, path: `/api/tasks/${f.task.id}/documents/events` },
    { id: 3, path: `/api/tasks/${f.task.id}/documents/main/events` },
  ];
  const connect = (streams) =>
    documentStream(t, f.baseURL, "", f.people.viewer.token, "", { streams });
  const first = await connect(subscriptions);
  for (const subscription of subscriptions) {
    const frame = (await first.next()).data;
    assert.equal(frame.id, subscription.id);
    assert.ok(frame.lastEventId);
    subscription.lastEventId = frame.lastEventId;
  }
  first.close();
  f.app.locals.documentEvents.close(); // Ensure there are no remaining hub listeners.
  const sentinel = {
    id: 4,
    path: `/api/tasks/${f.unassigned.id}/documents/main/events`,
  };
  const resumed = await connect([...subscriptions, sentinel]);
  assert.equal(
    (await resumed.next()).data.id,
    4,
    "변경 없는 세 채널은 초기 프레임이 없다",
  );
  await f.save("연결 중 갱신", 1);
  const changed = (await resumed.next()).data;
  assert.equal(changed.id, 3);
  assert.equal(JSON.parse(changed.data).markdown, "연결 중 갱신");
  subscriptions[2].lastEventId = changed.lastEventId;
  resumed.close();
  f.app.locals.documentEvents.close();
  await f.req(`/tasks/${f.task.id}/documents/main`, "PATCH", {
    title: "무구독 중 이름 변경",
    expectedTitle: "문서 1",
  });
  await f.save("무구독 중 본문 갱신", 2);
  const reconnect = await connect(subscriptions);
  const frames = [];
  for (let i = 0; i < 3; i++) frames.push((await reconnect.next()).data);
  assert.deepEqual(
    frames.map((f) => f.id),
    [1, 2, 3],
  );
  assert.equal(JSON.parse(frames[2].data).markdown, "무구독 중 본문 갱신");
});

test("공유 SSE의 잘못된 조회 조건과 핸들러 오류는 해당 채널만 거부한다", async (t) => {
  const { documentStream } =
    await import("../support/document-events-helper.mjs");
  const { registerEventRoute } =
    await import("../../server/events/event-streams.mjs");
  const f = await fixture(t);
  registerEventRoute(f.app, "/api/failure/events", async () => {
    throw new Error("fixture failure");
  });
  for (const status of [401, 403, 404])
    registerEventRoute(f.app, `/api/denied-${status}/events`, async () => {
      throw Object.assign(new Error("fixture access failure"), { status });
    });
  const stream = await documentStream(
    t,
    f.baseURL,
    "",
    f.people.viewer.token,
    "",
    {
      streams: [
        { id: 1, path: `/api/cells/events?teamId=${f.teamId}&year=invalid` },
        { id: 2, path: "/api/failure/events" },
        { id: 4, path: "/api/denied-401/events" },
        { id: 5, path: "/api/denied-403/events" },
        { id: 6, path: "/api/denied-404/events" },
        { id: 3, path: `/api/tasks/${f.task.id}/documents/main/events` },
      ],
    },
  );
  for (const [id, status] of [
    [1, 400],
    [2, 500],
    [4, 401],
    [5, 403],
    [6, 404],
  ]) {
    const failure = (await stream.next()).data;
    assert.equal(failure.id, id);
    assert.equal(
      failure.event,
      [401, 403, 404].includes(status) ? "access-revoked" : "rejected",
    );
    assert.equal(JSON.parse(failure.data).status, status);
    assert.deepEqual(await stream.next(), { event: "closed", data: { id } });
  }
  assert.equal((await stream.next()).data.id, 3);
  await f.save("정상 채널은 계속 수신");
  assert.equal(
    JSON.parse((await stream.next()).data.data).markdown,
    "정상 채널은 계속 수신",
  );
});

test("공유 SSE의 400 응답은 거부된 구독 ID를 식별하며 요청 프로토타입을 유지한다", async (t) => {
  const { documentStream } =
    await import("../support/document-events-helper.mjs");
  const { registerEventRoute } =
    await import("../../server/events/event-streams.mjs");
  const f = await fixture(t);
  registerEventRoute(f.app, "/api/request-check/:id/events", (req, res) => {
    assert.equal(req.app, f.app);
    assert.equal(typeof req.once, "function");
    assert.equal(typeof req.ip, "string");
    assert.ok(req.accepts("json"));
    assert.equal(req.header("X-Requested-With"), "WeeklyPlan");
    assert.equal(req.params.id, "한글");
    assert.equal(req.query.check, "yes");
    assert.equal(req.path, "/api/request-check/%ED%95%9C%EA%B8%80/events");
    assert.equal(req.get("Last-Event-ID"), "cursor:1");
    res.write('event: document\ndata: {"ok":true}\n\n');
  });
  const valid = {
    id: 1,
    path: "/api/request-check/%ED%95%9C%EA%B8%80/events?check=yes",
    lastEventId: "cursor:1",
  };
  for (const invalid of [
    { id: 2, path: "/api/bootstrap" },
    { id: 2, path: "/api/teams/%E0%A4%A/events" },
    { id: 2, path: "/api/events" },
    { ...valid, id: 2, lastEventId: "x".repeat(129) },
  ]) {
    const result = await f.req("/events", "POST", {
      streams: [valid, invalid],
    });
    assert.equal(result.status, 400);
    assert.deepEqual(result.data.rejectedIds, [2]);
  }
  const stream = await documentStream(
    t,
    f.baseURL,
    "",
    f.people.viewer.token,
    "",
    { streams: [valid] },
  );
  assert.deepEqual(JSON.parse((await stream.next()).data.data), { ok: true });
  assert.equal(
    (await f.req("/events")).status,
    404,
    "미사용 GET 집계 경로는 제거한다",
  );
});

test("허브 종료의 단독 closed 뒤 커서로 다시 구독하면 셀·시트·문서 동기화가 복구된다", async (t) => {
  const { documentStream } =
    await import("../support/document-events-helper.mjs");
  const f = await fixture(t);
  await f.save("종료 전 본문");
  const response = await f.req(`/tasks?teamId=${f.teamId}&year=2026`);
  const snapshot = response.data;
  const subscriptions = [
    {
      id: 1,
      path: `/api/cells/events?teamId=${f.teamId}&year=2026`,
      lastEventId: response.headers.get("X-Cell-Event-ID"),
    },
    { id: 2, path: `/api/teams/${f.teamId}/events` },
    { id: 3, path: `/api/tasks/${f.task.id}/documents/events` },
    { id: 4, path: `/api/tasks/${f.task.id}/documents/main/events` },
  ];
  const connect = () =>
    documentStream(t, f.baseURL, "", f.people.viewer.token, "", {
      streams: subscriptions,
    });
  const before = await connect();
  for (let i = 0; i < subscriptions.length; i++) {
    const frame = await before.next();
    assert.equal(frame.event, "stream");
    subscriptions.find((s) => s.id === frame.data.id).lastEventId =
      frame.data.lastEventId;
  }
  f.app.locals.cellEvents.close();
  f.app.locals.documentEvents.close();
  const closed = [];
  for (let i = 0; i < subscriptions.length; i++)
    closed.push(await before.next());
  assert.deepEqual(
    closed,
    subscriptions.map(({ id }) => ({ event: "closed", data: { id } })),
  );
  await assert.rejects(before.next(), /stream ended before event/);
  const after = await connect();
  assert.equal((await after.next()).data.event, "ready");
  const current = snapshot.tasks.find((task) => task.id === f.task.id).cells
    .title;
  assert.equal(
    (
      await f.req("/cells/batch", "POST", {
        operationId: randomUUID(),
        createdAt: now(),
        changes: [
          {
            taskId: f.task.id,
            key: "title",
            value: "종료 후 셀 변경",
            expectedVersion: current.version,
          },
        ],
      })
    ).status,
    200,
  );
  assert.equal((await f.save("종료 후 본문", 1)).status, 200);
  assert.equal(
    (
      await f.req(`/tasks/${f.task.id}/documents/main`, "PATCH", {
        title: "종료 후 문서 제목",
        expectedTitle: "문서 1",
      })
    ).status,
    200,
  );
  const recovered = new Map();
  while (recovered.size < subscriptions.length) {
    const frame = (await after.next()).data;
    recovered.set(frame.id, frame);
  }
  assert.equal(recovered.get(1).event, "cells");
  assert.equal(JSON.parse(recovered.get(4).data).markdown, "종료 후 본문");
  assert.deepEqual([...recovered.keys()].sort(), [1, 2, 3, 4]);
});

for (const status of [401, 403]) {
  test(`열린 공유 SSE는 ${status === 401 ? "세션 만료" : "팀 접근 상실"}를 access-revoked ${status}로 구분한다`, async (t) => {
    const { documentStream } =
      await import("../support/document-events-helper.mjs");
    const f = await fixture(t);
    const snapshot = await f.req(`/tasks?teamId=${f.teamId}&year=2026`);
    const streams = [
      {
        id: 1,
        path: `/api/cells/events?teamId=${f.teamId}&year=2026`,
        lastEventId: snapshot.headers.get("X-Cell-Event-ID"),
      },
      { id: 2, path: `/api/teams/${f.teamId}/events` },
      { id: 3, path: `/api/tasks/${f.task.id}/documents/events` },
      { id: 4, path: `/api/tasks/${f.task.id}/documents/main/events` },
    ];
    const stream = await documentStream(
      t,
      f.baseURL,
      "",
      f.people.viewer.token,
      "",
      { streams },
    );
    for (const { id } of streams) {
      const initial = await stream.next();
      assert.equal(initial.event, "stream");
      assert.equal(initial.data.id, id);
    }
    if (status === 401)
      f.db
        .prepare("UPDATE sessions SET expires_at=? WHERE user_id=?")
        .run(Date.now() - 1, f.people.viewer.id);
    else
      f.db
        .prepare("DELETE FROM memberships WHERE user_id=? AND team_id=?")
        .run(f.people.viewer.id, f.teamId);
    // Writes from a different, still authorized session exercise each hub's
    // per-send authorization without sleeping through a heartbeat interval.
    assert.equal(
      (
        await f.req("/cells/batch", "POST", {
          operationId: randomUUID(),
          createdAt: now(),
          changes: [
            {
              taskId: f.task.id,
              key: "title",
              value: "접근 상실 뒤 변경",
              expectedVersion: getTask(f.db, f.task.id).cells.title.version,
            },
          ],
        })
      ).status,
      200,
    );
    assert.equal((await f.save("접근 상실 뒤 본문")).status, 200);
    assert.equal(
      (
        await f.req(`/tasks/${f.task.id}/documents`, "POST", {
          id: randomUUID(),
          title: "다음 문서",
        })
      ).status,
      201,
    );
    const revoked = [],
      closed = [];
    for (let i = 0; i < streams.length * 2; i++) {
      const frame = await stream.next();
      if (frame.event === "closed") closed.push(frame.data.id);
      else {
        assert.equal(frame.data.event, "access-revoked");
        assert.deepEqual(JSON.parse(frame.data.data), { status });
        revoked.push(frame.data.id);
      }
    }
    assert.deepEqual(revoked.sort(), [1, 2, 3, 4]);
    assert.deepEqual(closed.sort(), [1, 2, 3, 4]);
    await assert.rejects(stream.next(), /stream ended before event/);
  });
}
