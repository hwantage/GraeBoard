import test from "node:test";
import { markedState } from "../support/sync-state-fixture.mjs";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  rmSync,
  existsSync,
  mkdirSync,
  readFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { migratePostgres } from "../../server/migrations/postgres.mjs";
import { PostgresDatabase } from "../../worker/storage/postgres.mjs";
import { createWorker } from "../../worker/entry.mjs";
import {
  materialize,
  boundStore,
  refreshTeam,
} from "../../worker/sync/sync.mjs";
import {
  entityId,
  digest,
  canonical,
} from "../../server/sync/core/protocol.mjs";
import {
  normalizeSettings,
  DEFAULT_SETTINGS,
  defaultView,
} from "../../shared/domain.js";
import { THEME_IDS } from "../../shared/formatting/themes.js";
import { unpack } from "../../shared/formatting/compact.js";
import { unpackSheetCloneData } from "../../shared/sheet-clones/sheet-clone-sync-data.js";
import { ProtocolError } from "../../server/sync/core/errors.mjs";
import {
  databaseCapacity,
  assertStateCapacity,
  assertDatabaseCapacity,
} from "../../worker/storage/capacity.mjs";
import { replayedResult } from "../support/cell-batch-replay-helper.mjs";
const pgBin = process.env.TEST_PG_BIN || "/tmp/graeboard-pg18/bin";
test(
  "Worker real PostgreSQL API: setup, invitation, all shared domains, atomic retries, tenant isolation and events",
  { skip: !existsSync(join(pgBin, "initdb")), timeout: 120000 },
  async (t) => {
    const directory = mkdtempSync(join(tmpdir(), "gb-worker-")),
      data = join(directory, "db"),
      socket = join(directory, "socket");
    mkdirSync(socket);
    let started = false;
    const nativeFetch = globalThis.fetch,
      unexpectedNetwork = [];
    let networkHandler;
    globalThis.fetch = async (input, init) => {
      if (networkHandler) {
        try {
          return await networkHandler(input, init);
        } catch (error) {
          unexpectedNetwork.push(String(input));
          throw error;
        }
      }
      unexpectedNetwork.push(String(input));
      throw new Error("Unexpected network in Worker API fixture: " + input);
    };
    const command = (bin, args) => {
      const r = spawnSync(join(pgBin, bin), args, { encoding: "utf8" });
      assert.equal(r.status, 0, r.stdout + r.stderr);
    };
    const pools = [];
    const dbname = (name) =>
      `postgresql://postgres@localhost/${name}?host=${encodeURIComponent(socket)}&port=55444`;
    try {
      command("initdb", [
        "-D",
        data,
        "-A",
        "trust",
        "-U",
        "postgres",
        "--no-locale",
        "--encoding=UTF8",
      ]);
      command("pg_ctl", [
        "-D",
        data,
        "-l",
        join(directory, "postgres.log"),
        "-o",
        `-k ${socket} -p 55444 -c listen_addresses=''`,
        "-w",
        "start",
      ]);
      started = true;
      const root = new Pool({ connectionString: dbname("postgres") });
      pools.push(root);
      for (const db of ["control", "team", "replacement", "capacity"])
        await root.query("CREATE DATABASE " + db);
      const control = new Pool({ connectionString: dbname("control") }),
        team = new Pool({ connectionString: dbname("team") });
      pools.push(control, team);
      const teamId = randomUUID(),
        repoId = randomUUID(),
        installationId = randomUUID();
      await migratePostgres(control, { scope: "control", initialize: true });
      await migratePostgres(team, { scope: "team", initialize: true, teamId });
      const env = {
        APP_ORIGIN: "https://board.example.com",
        ACCESS_ISSUER: "https://test.cloudflareaccess.com",
        ACCESS_AUDIENCE: "aud",
        SETUP_TOKEN: "a-secure-random-setup-token-for-test",
        PG_CONTROL: { connectionString: dbname("control") },
        PG_TEAM_A: { connectionString: dbname("team") },
        R2_TEAM_A: {},
        GIT_TEAM_A: "test-token",
        INSTALLATION_ID: installationId,
        SYNC_PROFILES: JSON.stringify([
          {
            profileId: "a",
            teamId,
            repository: "example/private-data",
            databaseBinding: "PG_TEAM_A",
            bucketBinding: "R2_TEAM_A",
            githubSecret: "GIT_TEAM_A",
          },
        ]),
        ASSETS: { fetch: async () => new Response("<html>app</html>") },
      };
      const errors = [],
        work = [];
      const worker = createWorker({
        verify: async (request) => ({
          issuer: env.ACCESS_ISSUER,
          subject: request.headers.get("test-subject") || "admin-sub",
          email: request.headers.get("test-email") || "admin@example.com",
          expiresAt: Date.now() + 3600000,
        }),
        onError: (e) => errors.push(e),
      });
      const request = async (
        path,
        body,
        method = body ? "POST" : "GET",
        identity = {},
      ) => {
        const response = await worker.fetch(
          new Request(env.APP_ORIGIN + "/api" + path, {
            method,
            headers: {
              "X-Requested-With": "WeeklyPlan",
              ...(body ? { "Content-Type": "application/json" } : {}),
              ...identity,
            },
            ...(body ? { body: JSON.stringify(body) } : {}),
          }),
          env,
          { waitUntil: (p) => work.push(p) },
        );
        const json =
          response.status === 304
            ? await response.text()
            : unpack(await response.json());
        if (response.status >= 500 && response.status !== 503)
          throw errors.at(-1);
        return { status: response.status, body: json, response };
      };
      assert.equal((await request("/setup")).body.authMode, "access");
      assert.equal(
        (await request("/auth/setup", { name: "Admin", setupToken: "wrong" }))
          .status,
        403,
      );
      const setup = await request("/auth/setup", {
        name: "Admin",
        setupToken: env.SETUP_TOKEN,
      });
      assert.equal(setup.status, 201);
      assert.deepEqual((await request("/admin/users")).body.teams, []);
      const adminId = setup.body.user.id;
      assert.equal(
        (
          await request("/auth/setup", {
            name: "Other",
            setupToken: env.SETUP_TOKEN,
          })
        ).status,
        409,
      );
      assert.equal(
        (
          await request("/bootstrap", undefined, "GET", {
            "test-subject": "stranger",
            "test-email": "stranger@example.com",
          })
        ).status,
        403,
      );
      await control.query(
        "INSERT INTO graeboard.teams(id,name,profile_id,status) VALUES($1,'Team','a','active')",
        [teamId],
      );
      await control.query(
        "INSERT INTO graeboard.memberships(user_id,team_id,role) VALUES($1,$2,'lead')",
        [adminId, teamId],
      );
      const adapter = new PostgresDatabase(team, { teamId });
      const state = markedState();
      for (const [entity, key, payload] of [
        [
          "team",
          [],
          { name: "Team", settings: normalizeSettings(DEFAULT_SETTINGS) },
        ],
        ["person", [adminId], { name: "Admin" }],
      ])
        state.entities[entityId(entity, key)] = {
          entity,
          key,
          payload,
          generation: randomUUID(),
          version: randomUUID(),
          deleted: false,
        };
      await adapter.withTeamTransaction(teamId, async (tx) => {
        await tx.sync.writeLink({
          repo_id: repoId,
          bootstrap_id: randomUUID(),
          installation_id: installationId,
          writer_epoch: randomUUID(),
          profile_id: "a",
          mode: "paused",
          canonical_head: "a".repeat(40),
          updated_at: new Date().toISOString(),
        });
        await tx.sync.writeState(state, "a".repeat(40));
        await materialize(tx, teamId, { state, pending: [], exclusions: [] });
      });
      assert.equal(
        (await request("/auth/logout", {})).body.logoutUrl,
        "/cdn-cgi/access/logout",
      );
      const guardedStore = boundStore(adapter, teamId);
      assert.equal(await guardedStore.acquire("stale-head-check"), true);
      const beforeCursor = Number(
        (
          await team.query(
            "SELECT MAX(cursor) cursor FROM graeboard.site_events",
          )
        ).rows[0].cursor,
      );
      await assert.rejects(
        guardedStore.commitCanonical("wrong-head", "b".repeat(40), state, [], {
          previousState: state,
        }),
      );
      assert.equal(
        (await adapter.readLink(teamId)).canonical_head,
        "a".repeat(40),
      );
      assert.equal(
        Number(
          (
            await team.query(
              "SELECT MAX(cursor) cursor FROM graeboard.site_events",
            )
          ).rows[0].cursor,
        ),
        beforeCursor,
      );
      await guardedStore.release("stale-head-check");
      const bootResponse = await request("/bootstrap");
      const bootstrap = bootResponse.body;
      const bootTag = bootResponse.response.headers.get("etag");
      assert.ok(bootTag);
      const conditional = { "If-None-Match": "W/" + bootTag };
      const unchangedBoot = await request(
        "/bootstrap",
        undefined,
        "GET",
        conditional,
      );
      assert.equal(unchangedBoot.status, 304);
      assert.equal(unchangedBoot.body, "");
      assert.equal(
        (
          await request("/bootstrap", undefined, "GET", {
            ...conditional,
            "test-subject": "stranger",
            "test-email": "stranger@example.com",
          })
        ).status,
        403,
      );
      assert.equal((await request("/admin/users")).body.teams[0].id, teamId);
      assert.equal(bootstrap.teams[0].id, teamId);
      const task = (
        await request("/tasks", {
          teamId,
          year: 2026,
          fields: { title: "Worker task" },
        })
      ).body.task;
      assert.equal(task.cells.title.value, "Worker task");
      const op = {
        operationId: randomUUID(),
        createdAt: new Date().toISOString(),
        changes: [
          {
            taskId: task.id,
            key: "title",
            expectedVersion: task.cells.title.version,
            value: "Saved outside",
          },
        ],
      };
      const saved = await request("/cells/batch", op);
      assert.equal(saved.status, 200);
      assert.equal(saved.body.cells[0].value, "Saved outside");
      // The row's stamp before the save comes with the live answer only.
      assert.deepEqual(saved.body.previousUpdatedAt, {
        [task.id]: task.updatedAt,
      });
      assert.notEqual(saved.body.updatedAt[task.id], task.updatedAt);
      const stored = replayedResult(saved.body);
      assert.deepEqual((await request("/cells/batch", op)).body, stored);
      assert.equal(
        (await request("/cells/batch", { ...op, operationId: randomUUID() }))
          .status,
        409,
      );
      const pending = await adapter.readPending(teamId);
      assert.equal(pending.length, 2);
      assert.equal(pending[1].dependsOn.includes(pending[0].opId), true);
      const doc = (await request(`/tasks/${task.id}/document`)).body;
      const docSaved = await request(
        `/tasks/${task.id}/document`,
        {
          operationId: randomUUID(),
          expectedRevision: doc.revision,
          markdown: "Worker document",
        },
        "PUT",
      );
      assert.equal(docSaved.body.markdown, "Worker document");
      // R2-1: only actual Markdown image nodes carry dependencies. Plain cell
      // text may contain foreign-looking paths without poisoning durable P.
      const foreignImage = `/api/document-images/${randomUUID()}/${"a".repeat(64)}.webp`;
      let titleVersion = saved.body.cells[0].version;
      for (const value of [
        foreignImage,
        `![literal](${foreignImage})`,
        "Saved outside",
      ]) {
        const changed = await request("/cells/batch", {
          operationId: randomUUID(),
          createdAt: new Date().toISOString(),
          changes: [
            {
              taskId: task.id,
              key: "title",
              value,
              expectedVersion: titleVersion,
            },
          ],
        });
        assert.equal(changed.status, 200, JSON.stringify(changed.body));
        titleVersion = changed.body.cells[0].version;
      }
      const imageBoundaryBefore = canonical(await adapter.readSnapshot(teamId));
      const auditBefore = (
        await team.query("SELECT COUNT(*) n FROM graeboard.site_audit")
      ).rows[0].n;
      for (const markdown of [
        `![foreign](${foreignImage})`,
        `![foreign][pic]\n\n[pic]: ${foreignImage}`,
      ]) {
        const rejected = await request(
          `/tasks/${task.id}/document`,
          {
            operationId: randomUUID(),
            expectedRevision: docSaved.body.revision,
            markdown,
          },
          "PUT",
        );
        assert.equal(rejected.status, 400, JSON.stringify(rejected.body));
      }
      assert.equal(
        canonical(await adapter.readSnapshot(teamId)),
        imageBoundaryBefore,
        "foreign actual image rejection preserves domain state and P atomically",
      );
      assert.equal(
        (await team.query("SELECT COUNT(*) n FROM graeboard.site_audit"))
          .rows[0].n,
        auditBefore,
      );
      assert.equal(
        (await request(`/tasks/${task.id}/document`)).body.markdown,
        "Worker document",
      );
      // R2-5: old audit text is untrusted historical data, never a cross-team
      // dependency or a reason for an administrator listing to fail.
      await team.query(
        "INSERT INTO graeboard.site_audit VALUES($1,$2,$3,'edit',$4,$5,$6)",
        [
          randomUUID(),
          teamId,
          adminId,
          task.id,
          JSON.stringify({
            value: foreignImage,
            markdown: `![old](${foreignImage})`,
          }),
          new Date().toISOString(),
        ],
      );
      const maintenanceListing = await request(
        `/admin/teams/${teamId}/maintenance`,
      );
      assert.equal(
        maintenanceListing.status,
        200,
        JSON.stringify(maintenanceListing.body),
      );
      const memoId = randomUUID();
      assert.equal(
        (await request(`/teams/${teamId}/years/2026/memos`, { id: memoId }))
          .status,
        200,
      );
      assert.equal(
        (await request(`/teams/${teamId}/years/2026/memos`)).body.documents
          .length,
        1,
      );
      // The external route passes the document browser's preview flag.
      assert.deepEqual(
        (
          await request(`/teams/${teamId}/years/2026/memos?preview=1`)
        ).body.documents.map((doc) => [doc.id, doc.preview, doc.markdown]),
        [[memoId, "", undefined]],
      );
      const memoList = `/teams/${teamId}/memos`;
      const otherMemo = `2027:${randomUUID()}`,
        firstMemo = `2026:${memoId}`;
      const combined = await request(memoList, { id: otherMemo });
      assert.deepEqual(
        combined.body.documents.map((doc) => doc.id),
        [firstMemo, otherMemo],
      );
      const moved = await request(`${memoList}/reorder`, {
        expectedIds: [firstMemo, otherMemo],
        ids: [otherMemo, firstMemo],
      });
      assert.deepEqual(
        moved.body.documents.map((doc) => doc.id),
        [otherMemo, firstMemo],
      );
      assert.equal(
        (
          await request(
            `${memoList}/${otherMemo}`,
            {
              title: "Next year",
              expectedTitle: "메모 2",
            },
            "PATCH",
          )
        ).status,
        200,
      );
      const tagId = randomUUID();
      assert.equal(
        (
          await request(`/calendar/teams/${teamId}/tags`, {
            id: tagId,
            userId: adminId,
            name: "Check",
            color: "blue",
            kind: "check",
          })
        ).status,
        200,
      );
      const entryId = randomUUID();
      const entry = await request("/calendar/entries", {
        teamId,
        id: entryId,
        userId: adminId,
        date: "2026-10-27",
        title: "Outside calendar",
        tagIds: [tagId],
        checkedTagIds: [],
      });
      assert.equal(entry.status, 200);
      assert.equal(
        (
          await request(
            `/calendar/entries/${entryId}/tags/${tagId}`,
            { checked: true, expectedChecked: false },
            "PATCH",
          )
        ).body.checked,
        true,
      );
      assert.equal(
        (
          await request("/calendar/weekly", {
            teamId,
            userId: adminId,
            weekStart: "2026-10-25",
            taskIds: [task.id],
          })
        ).body.added,
        1,
      );
      assert.equal(
        (
          await request(
            `/calendar?teamId=${teamId}&userId=${adminId}&from=2026-10-25&to=2026-10-31`,
          )
        ).body.entries[0].title,
        "Outside calendar",
      );
      const sheetCloneId = randomUUID();
      assert.equal(
        (
          await request("/sheet-clones", {
            id: sheetCloneId,
            teamId,
            year: 2026,
            name: "Copy",
            referenceDate: "2026-10-27",
            // The row has no member cells. Only this filter names the admin.
            view: {
              ...defaultView(2026),
              propertyFilters: { owner: [adminId] },
            },
            taskIds: [task.id],
          })
        ).status,
        200,
      );
      assert.deepEqual(
        (
          await request(`/sheet-clones/${sheetCloneId}/memos`)
        ).body.documents.map((doc) => doc.title),
        ["Next year", "메모 1"],
      );
      const sheetCloneOperation = (await adapter.readPending(teamId))
        .flatMap((op) => op.changes)
        .find((c) => c.entity === "sheetClone" && c.key[0] === sheetCloneId);
      // The command carries sheetClone data in the shared-dictionary storage form.
      assert.deepEqual(
        unpackSheetCloneData(sheetCloneOperation.desired.data).users,
        [{ id: adminId, name: "Admin" }],
      );
      assert.doesNotMatch(
        JSON.stringify(sheetCloneOperation.desired),
        /admin@example\.com|admin-sub|systemRole|teamRoles|username|sessionToken/,
      );
      const sheetClone = (await request("/sheet-clones/" + sheetCloneId)).body;
      assert.equal(sheetClone.tasks.length, 1);
      assert.equal(
        (
          await request(`/sheet-clones/${sheetCloneId}/documents/batch`, {
            taskIds: [task.id],
          })
        ).body.tasks[0].documents[0].markdown,
        "Worker document",
      );
      assert.equal(
        (
          await request(
            `/sheet-clones/${sheetCloneId}/tasks/${task.id}/document`,
          )
        ).body.markdown,
        "Worker document",
      );
      assert.equal(
        (
          await request(
            "/sheet-clones/" + sheetCloneId,
            {
              operationId: randomUUID(),
              revision: sheetClone.revision,
              operations: [
                {
                  kind: "cells",
                  at: new Date().toISOString(),
                  changes: [
                    {
                      taskId: task.id,
                      key: "title",
                      expectedVersion: sheetClone.tasks[0].cells.title.version,
                      value: "Copy changed",
                    },
                  ],
                },
              ],
            },
            "PATCH",
          )
        ).body.tasks[0].cells.title.value,
        "Copy changed",
      );
      assert.equal(
        (
          await request(
            "/filters",
            { teamId, scope: "team", name: "Shared", data: {} },
            "PUT",
          )
        ).status,
        200,
      );
      assert.equal(
        (await request("/filters?teamId=" + teamId)).body.filters.length,
        1,
      );
      assert.equal(
        (
          await request(
            "/calendar/preferences",
            { weekdays: [1, 2, 3, 4, 5] },
            "PUT",
          )
        ).body.weekdays.length,
        5,
      );
      const otherId = randomUUID();
      assert.equal(
        (await request("/tasks?teamId=" + otherId + "&year=2026")).status,
        404,
      );
      const invite = await request("/admin/users", {
        username: "viewer@example.com",
        name: "Viewer",
        systemRole: "user",
        memberships: [{ teamId, role: "viewer" }],
      });
      assert.equal(invite.status, 200);
      const viewer = {
        "test-email": "viewer@example.com",
        "test-subject": "viewer-sub",
      };
      assert.equal(
        (await request("/bootstrap", undefined, "GET", viewer)).status,
        200,
      );
      assert.equal(
        (await request("/tasks", { teamId, year: 2026 }, "POST", viewer))
          .status,
        403,
      );
      assert.equal(
        (await request("/admin/service-connections", undefined, "GET", viewer))
          .status,
        403,
      );
      // Whoever edits the team's work opens and settles its conflicts; a
      // viewer does neither.
      const conflicts = `/teams/${teamId}/sync/conflicts`,
        resolveMissing = `${conflicts}/${randomUUID()}/resolve`;
      assert.equal(
        (await request(conflicts, undefined, "GET", viewer)).status,
        403,
      );
      assert.equal(
        (await request(resolveMissing, { choice: "current" }, "POST", viewer))
          .status,
        403,
      );
      assert.equal(
        (
          await request("/admin/users", {
            username: "member@example.com",
            name: "Member",
            systemRole: "user",
            memberships: [{ teamId, role: "member" }],
          })
        ).status,
        200,
      );
      const member = {
        "test-email": "member@example.com",
        "test-subject": "member-sub",
      };
      const listed = await request(conflicts, undefined, "GET", member);
      assert.equal(listed.status, 200, JSON.stringify(listed.body));
      assert.deepEqual(listed.body.conflicts, []);
      // Past the permission check, an unknown conflict is a changed state.
      const missing = await request(
        resolveMissing,
        { choice: "current" },
        "POST",
        member,
      );
      assert.equal(missing.status, 409);
      assert.equal(missing.body.error, "충돌 상태가 변경되었습니다.");
      assert.equal(
        (
          await request(
            "/calendar/entries",
            {
              id: randomUUID(),
              teamId,
              userId: null,
              date: "2026-10-27",
              title: "Shared viewer entry",
            },
            "POST",
            viewer,
          )
        ).status,
        200,
      );
      const streamResponse = await worker.fetch(
        new Request(env.APP_ORIGIN + "/api/events", {
          method: "POST",
          headers: {
            "X-Requested-With": "WeeklyPlan",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            streams: [{ id: 0, path: `/api/tasks/${task.id}/document/events` }],
          }),
        }),
        env,
        { waitUntil: (p) => work.push(p) },
      );
      assert.equal(streamResponse.status, 200);
      const reader = streamResponse.body.getReader();
      const chunk = await reader.read();
      assert.match(new TextDecoder().decode(chunk.value), /Worker document/);
      await reader.cancel();
      await Promise.allSettled(work);
      assert.equal((await adapter.readPending(teamId)).length > 10, true);
      const latestTasks = (
        await request("/tasks?teamId=" + teamId + "&year=2026")
      ).body;
      assert.equal(latestTasks.cellEventId.startsWith("pg:"), true);
      // A cell save produces its delta without a structural reset (M2), including
      // replay from the exact snapshot cursor consumed by the real broker.
      const delta = await request("/cells/batch", {
        operationId: randomUUID(),
        createdAt: new Date().toISOString(),
        changes: [
          {
            taskId: task.id,
            key: "2026-10-26",
            expectedVersion: 0,
            value: "SSE delta",
          },
        ],
      });
      assert.equal(delta.status, 200);
      const events = await worker.fetch(
        new Request(env.APP_ORIGIN + "/api/events", {
          method: "POST",
          headers: {
            "X-Requested-With": "WeeklyPlan",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            streams: [
              {
                id: 3,
                path: `/api/cells/events?teamId=${teamId}&year=2026`,
                lastEventId: latestTasks.cellEventId,
              },
              {
                id: 7,
                path: `/api/tasks/${task.id}/documents/${randomUUID()}/events`,
              },
            ],
          }),
        }),
        env,
        { waitUntil: (p) => work.push(p) },
      );
      const eventReader = events.body.getReader();
      let eventText = "";
      while (!eventText.includes("event: closed")) {
        const next = await eventReader.read();
        assert.equal(next.done, false);
        eventText += new TextDecoder().decode(next.value);
      }
      await eventReader.cancel();
      assert.match(eventText, /"event":"cells"/);
      assert.doesNotMatch(eventText, /"event":"reset"/);
      assert.match(eventText, /event: closed\ndata: \{"id":7\}/);
      assert.doesNotMatch(eventText, /"event":"closed"/);
      const formattingTasks = (
        await request("/tasks?teamId=" + teamId + "&year=2026")
      ).body;
      const formatting = await request("/cells/batch", {
        operationId: randomUUID(),
        createdAt: new Date().toISOString(),
        format: {
          teamId,
          expectedRevision: 0,
          expectedTasks: { [task.id]: formattingTasks.tasks[0].updatedAt },
          scopes: [{ rows: [task.id], keys: ["title"], style: { bold: true } }],
        },
      });
      assert.equal(formatting.status, 200, JSON.stringify(formatting.body));
      assert.ok(formatting.body.formatOperation);
      assert.equal(formatting.body.formatting.rules[0].style.bold, true);
      const undone = await request("/cells/batch", {
        operationId: randomUUID(),
        createdAt: new Date().toISOString(),
        format: {
          teamId,
          expectedRevision: formatting.body.formatRevision,
          restore: formatting.body.formatOperation,
          expectedCells: {},
        },
      });
      assert.equal(undone.status, 200, JSON.stringify(undone.body));
      assert.deepEqual(undone.body.formatting.rules, []);
      const history = (
        await request("/audit?teamId=" + teamId + "&sheetId=original")
      ).body;
      assert.equal(
        history.entries.some(
          (e) => e.action === "cells" && Array.isArray(e.before),
        ),
        true,
      );
      assert.equal(
        history.entries.some(
          (e) => e.action === "format" && e.before.formatting,
        ),
        true,
      );
      const cellHistory = history.entries.find(
          (e) =>
            e.action === "cells" &&
            e.before.some(
              (c) => c.key === "title" && c.value === "Worker task",
            ),
        ),
        currentTask = (await request("/tasks?teamId=" + teamId + "&year=2026"))
          .body.tasks[0];
      assert.equal(
        (
          await request("/audit/" + cellHistory.id + "/restore", {
            versions: { [task.id + ":title"]: currentTask.cells.title.version },
          })
        ).status,
        200,
      );
      let restoredTask = (
        await request("/tasks?teamId=" + teamId + "&year=2026")
      ).body.tasks[0];
      assert.equal(restoredTask.cells.title.value, "Worker task");
      assert.equal(
        (
          await request("/cells/batch", {
            operationId: randomUUID(),
            createdAt: new Date().toISOString(),
            changes: [
              {
                taskId: task.id,
                key: "title",
                expectedVersion: restoredTask.cells.title.version,
                value: "Saved outside",
              },
            ],
          })
        ).status,
        200,
      );
      restoredTask = (await request("/tasks?teamId=" + teamId + "&year=2026"))
        .body.tasks[0];
      assert.equal(
        (
          await request(
            "/tasks/" + task.id,
            { updatedAt: restoredTask.updatedAt },
            "DELETE",
          )
        ).status,
        200,
      );
      const deletion = (
        await request("/audit?teamId=" + teamId + "&sheetId=original")
      ).body.entries.find((e) => e.action === "delete");
      assert.equal(deletion.restorableTaskIds[0], task.id);
      assert.equal(
        (await request("/audit/" + deletion.id + "/restore", {})).status,
        200,
      );
      const calendarCurrent = (
        await request(
          `/calendar?teamId=${teamId}&userId=${adminId}&from=2026-10-25&to=2026-10-31`,
        )
      ).body.entries[0];
      assert.equal(calendarCurrent.id, entryId);
      const exported = await request("/export", {
        teamId,
        year: 2026,
        format: "json",
        scope: "all",
      });
      assert.equal(exported.body.schemaVersion, 7);
      assert.equal(
        exported.body.tasks[0].documents[0].markdown,
        "Worker document",
      );
      assert.ok(Array.isArray(exported.body.documentImages));
      assert.equal(
        (await request("/admin/history-cleanup/storage")).body.scopes.length,
        2,
      );
      const preview = (
        await request(
          "/admin/history-cleanup?scopeId=" + teamId + "&beforeDate=2026-10-20",
        )
      ).body;
      assert.ok(preview.token);
      assert.equal(
        (
          await request("/admin/history-cleanup", {
            token: preview.token,
            confirmed: true,
          })
        ).body.completed,
        true,
      );
      const previousBinding = env.PG_TEAM_A;
      env.PG_TEAM_A = {
        connectionString: "postgresql://unavailable@127.0.0.1:1/unavailable",
      };
      assert.equal((await request("/admin/users")).status, 200);
      assert.equal(
        (await request("/bootstrap")).body.teams[0].connectionError.includes(
          "DB",
        ),
        true,
      );
      env.PG_TEAM_A = previousBinding;
      await Promise.allSettled(work);
      const countBefore = (
          await request("/tasks?teamId=" + teamId + "&year=2026")
        ).body.tasks.length,
        pendingBefore = (await adapter.readPending(teamId)).length;
      const invalidImage = await request("/tasks", {
        teamId,
        year: 2026,
        copiedRow: {
          cells: { title: { value: "Invalid reference", style: {} } },
          defaultStyle: {},
          rowStyle: {},
          documents: [
            {
              id: "main",
              title: "Private",
              markdown:
                "![private](/api/document-images/" +
                randomUUID() +
                "/" +
                "a".repeat(64) +
                ".webp)",
            },
          ],
        },
      });
      assert.equal(invalidImage.status, 400);
      assert.equal(
        (await request("/tasks?teamId=" + teamId + "&year=2026")).body.tasks
          .length,
        countBefore,
      );
      assert.equal((await adapter.readPending(teamId)).length, pendingBefore);
      const cached = await request("/tasks?teamId=" + teamId + "&year=2026"),
        unchanged = await worker.fetch(
          new Request(
            env.APP_ORIGIN + "/api/tasks?teamId=" + teamId + "&year=2026",
            {
              headers: { "If-None-Match": cached.response.headers.get("etag") },
            },
          ),
          env,
          { waitUntil: (p) => work.push(p) },
        );
      assert.equal(unchanged.status, 304);
      assert.equal(
        unchanged.headers.get("x-cell-event-id"),
        cached.response.headers.get("x-cell-event-id"),
      );
      const currentSchemaVersion = Number(
        (
          await team.query(
            "SELECT MAX(version) AS version FROM graeboard.schema_migrations WHERE scope='team'",
          )
        ).rows[0].version,
      );
      await team.query(
        "UPDATE graeboard.schema_migrations SET version=999 WHERE scope='team' AND version=$1",
        [currentSchemaVersion],
      );
      assert.equal(
        (await request("/tasks?teamId=" + teamId + "&year=2026")).status,
        503,
      );
      assert.equal((await request("/admin/users")).status, 200);
      await team.query(
        "UPDATE graeboard.schema_migrations SET version=$1 WHERE scope='team' AND version=999",
        [currentSchemaVersion],
      );
      await Promise.allSettled(work);
      const teamSettings = (await request("/bootstrap")).body.teams[0].settings,
        newTheme = THEME_IDS.find((t) => t !== teamSettings.theme);
      assert.equal(
        (
          await request(
            "/teams/" + teamId,
            {
              name: "Team",
              theme: newTheme,
              settingsRevision: teamSettings.revision,
            },
            "PATCH",
          )
        ).status,
        200,
      );
      assert.equal(
        (await request("/bootstrap")).body.teams[0].settings.theme,
        newTheme,
      );
      assert.equal(
        (
          await request(
            "/teams/" + teamId,
            {
              name: "Team",
              theme: teamSettings.theme,
              settingsRevision: teamSettings.revision,
            },
            "PATCH",
          )
        ).status,
        409,
      );
      await Promise.allSettled(work);
      // The PostgreSQL aggregate and in-memory capacity metric are byte-identical.
      await guardedStore.setError(
        new Error("temporary foreign key constraint identity mismatch"),
      );
      assert.equal(
        (await adapter.readLink(teamId)).mode,
        "paused",
        "transient error words never quarantine a team",
      );
      await guardedStore.setError(
        new ProtocolError("SYNC_HISTORY", "remote rewrite"),
      );
      assert.equal((await adapter.readLink(teamId)).mode, "recovery");
      await team.query(
        "UPDATE graeboard.team_sync_links SET mode='paused' WHERE team_id=$1",
        [teamId],
      );
      await guardedStore.setError(null);
      const capacityState = await adapter.readState(teamId),
        capacityPending = await adapter.readPending(teamId);
      const exactCapacity = assertStateCapacity(
        capacityState,
        undefined,
        capacityPending,
      );
      assert.deepEqual(await databaseCapacity(adapter, teamId), exactCapacity);
      await assertDatabaseCapacity(adapter, teamId, {
        maxBytes: exactCapacity.bytes,
        maxEntities: exactCapacity.entities,
      });
      await assert.rejects(
        assertDatabaseCapacity(adapter, teamId, {
          maxBytes: exactCapacity.bytes - 1,
          maxEntities: exactCapacity.entities,
        }),
        { code: "EXTERNAL_SYNC_CAPACITY" },
      );
      // Reproduce the former near-4MiB mismatch with thousands of actual PG
      // rows, then read the committed state through the production HTTP route.
      const capacityPool = new Pool({ connectionString: dbname("capacity") });
      pools.push(capacityPool);
      await migratePostgres(capacityPool, {
        scope: "team",
        initialize: true,
        teamId,
      });
      const nearLimit = structuredClone(capacityState),
        generation = randomUUID(),
        version = randomUUID();
      const addCapacity = (entity, key, payload) => {
        nearLimit.entities[entityId(entity, key)] = {
          entity,
          key,
          payload,
          generation,
          version,
          deleted: false,
        };
      };
      addCapacity(
        "task",
        [task.id],
        JSON.parse(
          (
            await team.query(
              "SELECT payload FROM graeboard.site_entities WHERE entity='task' AND entity_key=$1",
              [JSON.stringify([task.id])],
            )
          ).rows[0].payload,
        ),
      );
      for (let i = 0; i < 7000; i++)
        addCapacity("cell", [task.id, "capacity-" + i], {
          value: i === 0 ? '한글 \" quote\nline\t\\ slash' : "x".repeat(80),
          style: {},
        });
      const room =
        4 * 1024 * 1024 - 8192 - assertStateCapacity(nearLimit).bytes;
      assert.ok(room > 0);
      addCapacity("document", ["task", task.id, "main"], {
        title: "Boundary",
        position: 0,
        markdown: "x".repeat(room),
      });
      const nearDatabase = new PostgresDatabase(capacityPool, { teamId }),
        nearStore = boundStore(nearDatabase, teamId);
      await nearDatabase.withTeamTransaction(teamId, (tx) =>
        tx.sync.writeLink({
          repo_id: repoId,
          bootstrap_id: randomUUID(),
          installation_id: installationId,
          writer_epoch: randomUUID(),
          profile_id: "a",
          mode: "importing",
          updated_at: new Date().toISOString(),
        }),
      );
      assert.equal(await nearStore.acquire("capacity-commit"), true);
      await nearStore.commitCanonical(null, "c".repeat(40), nearLimit, []);
      await nearDatabase.withTeamTransaction(teamId, (tx) =>
        tx.sync.writeLink({ mode: "paused" }),
      );
      await nearStore.release("capacity-commit");
      const nearSize = assertStateCapacity(nearLimit);
      assert.ok(nearSize.bytes > 3.98 * 1024 * 1024);
      assert.deepEqual(await databaseCapacity(nearDatabase, teamId), nearSize);
      await assertDatabaseCapacity(nearDatabase, teamId);
      const normalBinding = env.PG_TEAM_A;
      env.PG_TEAM_A = { connectionString: dbname("capacity") };
      try {
        assert.equal(
          (await request("/tasks?teamId=" + teamId + "&year=2026")).status,
          200,
        );
        assert.equal(
          (await request("/bootstrap")).body.teams[0].connectionError,
          undefined,
        );
      } finally {
        env.PG_TEAM_A = normalBinding;
      }
      env.SYNC_MAX_STATE_BYTES = 1024;
      assert.equal(
        (await request("/tasks?teamId=" + teamId + "&year=2026")).status,
        200,
        "capacity overflow remains readable",
      );
      assert.equal(
        (await request("/bootstrap")).body.teams[0].connectionError,
        undefined,
      );
      assert.equal((await request(`/teams/${teamId}/sync`)).status, 200);
      const capacityBefore = (await adapter.readPending(teamId)).map(digest);
      assert.equal(
        (
          await request("/tasks", {
            teamId,
            year: 2026,
            fields: { title: "Over limit" },
          })
        ).status,
        413,
      );
      assert.deepEqual(
        (await adapter.readPending(teamId)).map(digest),
        capacityBefore,
      );
      delete env.SYNC_MAX_STATE_BYTES;

      // Reads do not wait behind the advisory write lock held by a sync apply.
      const held = await team.connect();
      await held.query("BEGIN");
      await held.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
        teamId,
      ]);
      try {
        const result = await Promise.race([
          request("/tasks?teamId=" + teamId + "&year=2026"),
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error("Read blocked on sync write lock")),
              1500,
            ),
          ),
        ]);
        assert.equal(result.status, 200);
      } finally {
        await held.query("ROLLBACK");
        held.release();
      }

      // Repeated UI polling plus pre-edit refreshes share one persistent deadline.
      let headChecks = 0;
      networkHandler = async (input, init = {}) => {
        const url = new URL(typeof input === "string" ? input : input.url);
        assert.equal(url.origin, "https://api.github.com");
        assert.equal(
          url.pathname,
          "/repos/example/private-data/git/ref/heads/sync-v1",
        );
        assert.equal(init.method || "GET", "GET");
        headChecks++;
        return Response.json({ object: { sha: "a".repeat(40) } });
      };
      await team.query(
        "UPDATE graeboard.team_sync_links SET mode='active' WHERE team_id=$1",
        [teamId],
      );
      for (let i = 0; i < 8; i++) {
        assert.equal(
          (await request("/tasks?teamId=" + teamId + "&year=2026")).status,
          200,
        );
        assert.equal(
          (await request(`/teams/${teamId}/sync/refresh`, {})).status,
          200,
        );
      }
      assert.deepEqual((await request("/cells/batch", op)).body, stored);
      await Promise.allSettled(work);
      assert.equal(
        headChecks,
        1,
        "no status refs, duplicate publish or canonical loads for unchanged foreground head",
      );
      await team.query(
        "UPDATE graeboard.site_entities SET payload='{\"nextAt\":0}' WHERE entity='syncRefresh'",
      );
      const installedProfile = JSON.parse(env.SYNC_PROFILES)[0];
      // Past the deadline this isolate remembers from the check above.
      const later = { now: Date.now() + 31000 };
      await Promise.all([
        refreshTeam(env, installedProfile, later),
        refreshTeam(env, installedProfile, later),
      ]);
      assert.equal(
        headChecks,
        2,
        "concurrent isolates claim only one next head check",
      );
      await Promise.allSettled(work);
      networkHandler = undefined;
      await team.query(
        "UPDATE graeboard.team_sync_links SET mode='paused',lease_owner='expired',lease_until=1 WHERE team_id=$1",
        [teamId],
      );
      assert.equal(
        (await request(`/teams/${teamId}/sync/pause`, {})).status,
        200,
      );
      assert.equal((await adapter.readLink(teamId)).lease_owner, null);
      await team.query(
        "UPDATE graeboard.team_sync_links SET lease_owner='live',lease_until=$2 WHERE team_id=$1",
        [teamId, Date.now() + 60000],
      );
      assert.equal(
        (await request(`/teams/${teamId}/sync/disconnect`, {})).status,
        409,
      );
      await team.query(
        "UPDATE graeboard.team_sync_links SET lease_owner='expired',lease_until=1 WHERE team_id=$1",
        [teamId],
      );
      // Resume after every bounded migration chunk, preserving all local pending data.
      const replacement = new Pool({ connectionString: dbname("replacement") });
      pools.push(replacement);
      await migratePostgres(replacement, {
        scope: "team",
        initialize: true,
        teamId,
      });
      const bucket = () => {
        const objects = new Map();
        return {
          list: async () => ({
            objects: [...objects.entries()].map(([key, value]) => ({
              key,
              size: value.length,
              uploaded: new Date(),
            })),
            truncated: false,
          }),
          get: async (key) =>
            objects.has(key)
              ? {
                  arrayBuffer: async () =>
                    objects
                      .get(key)
                      .buffer.slice(
                        objects.get(key).byteOffset,
                        objects.get(key).byteOffset +
                          objects.get(key).byteLength,
                      ),
                }
              : null,
          put: async (key, bytes) => objects.set(key, Buffer.from(bytes)),
          delete: async (key) => objects.delete(key),
        };
      };
      env.R2_TEAM_A = bucket();
      env.R2_TEAM_B = bucket();
      env.PG_TEAM_B = { connectionString: dbname("replacement") };
      env.SYNC_PROFILES = JSON.stringify([
        ...JSON.parse(env.SYNC_PROFILES),
        {
          profileId: "b",
          replaces: "a",
          teamId,
          repository: "example/private-data",
          databaseBinding: "PG_TEAM_B",
          bucketBinding: "R2_TEAM_B",
          githubSecret: "GIT_TEAM_A",
        },
      ]);
      const beforePending = (await adapter.readPending(teamId)).map(digest),
        beforeState = await adapter.readState(teamId);
      let migration = await request(
        `/admin/teams/${teamId}/connection/switch`,
        { profileId: "b", expectedRevision: 0 },
      );
      assert.equal(migration.status, 200);
      assert.equal(migration.body.hasMore, true);
      assert.equal(
        (
          await request("/tasks", {
            teamId,
            year: 2026,
            fields: { title: "Blocked" },
          })
        ).status,
        409,
      );
      // A team lead reads the team's connection, as on the internal server,
      // and so sees the running switch that holds back the sync actions.
      // Changing the connection stays with system admins; a lead of another
      // team and a member are refused.
      const otherTeamId = randomUUID(),
        connectionPath = `/admin/teams/${teamId}/connection`;
      await control.query(
        "INSERT INTO graeboard.teams(id,name,status) VALUES($1,'Other team','unconnected')",
        [otherTeamId],
      );
      const identities = {};
      for (const [name, membership] of [
        ["lead", { teamId, role: "lead" }],
        ["other-lead", { teamId: otherTeamId, role: "lead" }],
      ]) {
        const created = await request("/admin/users", {
          username: `${name}@example.com`,
          name,
          systemRole: "user",
          memberships: [membership],
        });
        assert.equal(created.status, 200, JSON.stringify(created.body));
        identities[name] = {
          "test-email": `${name}@example.com`,
          "test-subject": `${name}-sub`,
        };
      }
      const adminConnection = (await request(connectionPath)).body,
        leadConnection = await request(
          connectionPath,
          undefined,
          "GET",
          identities.lead,
        );
      assert.equal(leadConnection.status, 200);
      assert.deepEqual(leadConnection.body, adminConnection);
      // Exactly these fields: no token, binding or other secret of a profile.
      assert.deepEqual(leadConnection.body, {
        switchJob: {
          jobId: migration.body.jobId,
          phase: migration.body.phase,
          hasMore: true,
          profileId: "b",
        },
        teamId,
        profileId: "a",
        revision: adminConnection.revision,
        profiles: [
          {
            profileId: "a",
            name: "a",
            teamId,
            repository: "https://github.com/example/private-data",
          },
          {
            profileId: "b",
            name: "b",
            teamId,
            replaces: "a",
            repository: "https://github.com/example/private-data",
          },
        ],
      });
      for (const identity of [identities["other-lead"], member])
        assert.equal(
          (await request(connectionPath, undefined, "GET", identity)).status,
          403,
        );
      assert.equal(
        (
          await request(
            connectionPath,
            { profileId: "a", expectedRevision: adminConnection.revision },
            "PUT",
            identities.lead,
          )
        ).status,
        403,
      );
      for (let count = 0; migration.body.hasMore && count < 50; count++) {
        migration = await request(
          `/admin/teams/${teamId}/connection/switch/${migration.body.jobId}/resume`,
          {},
        );
        assert.equal(migration.status, 200, JSON.stringify(migration.body));
      }
      assert.equal(migration.body.phase, "complete");
      const destination = new PostgresDatabase(replacement, { teamId });
      assert.deepEqual(
        (await destination.readPending(teamId)).map(digest),
        beforePending,
      );
      assert.deepEqual(await destination.readState(teamId), beforeState);
      assert.equal((await destination.readLink(teamId)).profile_id, "b");
      assert.equal((await adapter.readLink(teamId)).mode, "recovery");
      assert.equal(
        (await request(`/admin/teams/${teamId}/connection`)).body.profileId,
        "b",
      );
      assert.equal(
        (await request("/tasks?teamId=" + teamId + "&year=2026")).body.tasks[0]
          .cells.title.value,
        "Saved outside",
      );
      const abandonedBackup = randomUUID(),
        beforeBackup = await destination.readSnapshot(teamId);
      await destination.withTeamTransaction(teamId, (tx) =>
        tx.query(
          "INSERT INTO site_maintenance_jobs(job_id,team_id,kind,phase,manifest,progress,created_at) VALUES($1,$2,'backup','running','{}','{}',$3)",
          [abandonedBackup, teamId, new Date().toISOString()],
        ),
      );
      assert.equal(
        (
          await request(`/admin/teams/${teamId}/maintenance/recover`, {
            jobId: abandonedBackup,
          })
        ).status,
        400,
      );
      assert.equal(
        (
          await request(`/admin/teams/${teamId}/maintenance/recover`, {
            jobId: abandonedBackup,
            dryRun: true,
          })
        ).body.dryRun,
        true,
      );
      assert.equal(
        (
          await request(`/admin/teams/${teamId}/maintenance/recover`, {
            jobId: abandonedBackup,
            confirmedDrained: true,
          })
        ).body.phase,
        "cancelled",
      );
      const afterBackup = await destination.readSnapshot(teamId);
      for (const key of [
        "entities",
        "pending",
        "receipts",
        "conflicts",
        "exclusions",
        "connection",
      ])
        assert.deepEqual(afterBackup[key], beforeBackup[key]);
      // A persisted old maintenance owner is never cleared by expiry alone.
      const jobId = randomUUID();
      await destination.withTeamTransaction(teamId, (tx) =>
        tx.query(
          "INSERT INTO site_maintenance_jobs(job_id,team_id,kind,phase,manifest,progress,created_at) VALUES($1,$2,'images','deleting','{}',$3,$4)",
          [
            jobId,
            teamId,
            JSON.stringify({ owner: "abandoned", until: 1 }),
            new Date().toISOString(),
          ],
        ),
      );
      assert.equal(
        (await request(`/admin/teams/${teamId}/maintenance/recover`, { jobId }))
          .status,
        400,
      );
      assert.equal(
        (
          await request(`/admin/teams/${teamId}/maintenance/recover`, {
            jobId,
            dryRun: true,
          })
        ).body.ownerPresent,
        true,
      );
      assert.equal(
        (
          await request(`/admin/teams/${teamId}/maintenance/recover`, {
            jobId,
            confirmedDrained: true,
          })
        ).body.phase,
        "failed",
      );
      assert.equal(
        (await request("/tasks", { teamId, year: 2026 })).status,
        409,
      );
      await Promise.allSettled(work);
      assert.deepEqual(
        unexpectedNetwork,
        [],
        "no unexpected live HTTP calls, including swallowed background failures",
      );
    } finally {
      globalThis.fetch = nativeFetch;
      await Promise.all(pools.map((p) => p.end()));
      if (started)
        spawnSync(
          join(pgBin, "pg_ctl"),
          ["-D", data, "-m", "immediate", "-w", "stop"],
          { stdio: "ignore" },
        );
      rmSync(directory, { recursive: true, force: true });
    }
  },
);
