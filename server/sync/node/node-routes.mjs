import { installSetupKeyRoutes } from "./setup-key-issuer.mjs";
import { SQLITE_VERSION } from "../../migrations/sqlite.mjs";
import { siteInitializeSql } from "../../migrations/site-initialize-sql.mjs";
import { createReadStream, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { profileToken, sealToken } from "./credentials.mjs";
import { createSyncSetupConfig } from "./setup-config.mjs";
import { GitCliTransport } from "./git-cli.mjs";
import { transaction } from "../../db.mjs";
import { requireThat } from "../../../shared/validation.js";
import { canContribute } from "../../../shared/domain.js";
import {
  conflictOpIds,
  conflictOrigin,
  conflictPeople,
  CONFLICT_PAGE_SIZE,
  conflictPage,
  pendingResolutions,
  resolvesAny,
} from "../../../shared/sync/conflict-origin.js";
import { plainConflictPayloads } from "../../../shared/sheet-clones/sheet-clone-sync-data.js";

import { createSyncStatusReader } from "./node-status.mjs";
import {
  SYNC_LOG_LEVELS,
  SYNC_LOG_RETENTION_DAYS,
  syncLogDate,
} from "./sync-log.mjs";
const id = (req) => req.params.id;
// Parse each of this page's JSON documents once in SQLite, and return only
// metadata to Node. Large before/after images are fetched on expansion.
const CONFLICT_SUMMARIES = `WITH conflicts AS MATERIALIZED (
  SELECT conflict_id, jsonb(payload) p FROM sync_conflicts
  WHERE team_id=? AND conflict_id IN (SELECT value FROM json_each(?))
)
SELECT json_object(
  'conflictId', p->'$.conflictId', 'opId', p->'$.opId', 'reason', p->'$.reason',
  'resolution', CASE WHEN json_extract(p, '$.resolution') IS NOT NULL AND json_extract(p, '$.resolution') <> 0 THEN 1 END,
  'operation', json(jsonb_set(jsonb_extract(p, '$.operation'), '$.changes', jsonb((
    SELECT json_group_array(json_object('entity', jsonb_extract(p, fullkey||'.entity'), 'key', json(jsonb_extract(p, fullkey||'.key'))))
    FROM json_each(p, '$.operation.changes'))))),
  'current', CASE WHEN json_type(p, '$.current')='object' THEN json((
    SELECT json_group_object(key, json(CASE WHEN type='object' THEN jsonb_remove(jsonb_extract(p, fullkey), '$.payload') ELSE jsonb_extract(p, fullkey) END))
    FROM json_each(p, '$.current'))) END
) payload FROM conflicts ORDER BY conflict_id`;
// Records who asked for a synchronization action and how it ended. Only an
// authorized request is written, so the log holds no attempts by outsiders.
const logged = (sync, authorize, action, handler) => async (req, res) => {
  authorize(req);
  let failure;
  try {
    return await handler(req, res);
  } catch (error) {
    failure = error;
    throw error;
  } finally {
    sync.log.write(id(req), {
      kind: "action",
      action,
      actor: { id: req.user.id, name: req.user.name },
      ok: !failure,
      ...(failure
        ? { error: { message: String(failure.message || failure) } }
        : {}),
    });
  }
};
export function installSyncRoutes(app, options) {
  installSetupKeyRoutes(app, options);
  installConnectionRoutes(app, options);
  installTeamSyncRoutes(app, options);
}
function installConnectionRoutes(
  app,
  { db, sync, managedTeam, requireSystemAdmin },
) {
  const setup = createSyncSetupConfig({ db, sync, path: sync.setupConfigPath });
  app.get("/api/admin/teams/:id/sync-setup", (req, res) => {
    requireSystemAdmin(req.user);
    managedTeam(req.user, id(req));
    res.set("Cache-Control", "no-store").json(setup.status(id(req)));
  });
  app.put("/api/admin/teams/:id/sync-setup", (req, res) => {
    requireSystemAdmin(req.user);
    managedTeam(req.user, id(req));
    res.set("Cache-Control", "no-store").json(setup.save(id(req), req.body));
  });
  // The operator pastes this into the new site's Supabase SQL Editor.
  app.get("/api/admin/teams/:id/external-db-sql", (req, res) => {
    requireSystemAdmin(req.user);
    const team = managedTeam(req.user, id(req));
    res
      .set("Cache-Control", "no-store")
      .json({ sql: siteInitializeSql(team.id, team.name) });
  });
  app.put("/api/admin/teams/:id/sync-credential", (req, res) => {
    requireSystemAdmin(req.user);
    managedTeam(req.user, id(req));
    const profile = sync.profiles.find(
      (p) => p.teamId === id(req) && p.profileId === req.body.profileId,
    );
    requireThat(profile, 400, "재시작 후 설치된 해당 팀 프로필을 선택하세요.");
    requireThat(
      !sync.isBusy(id(req)),
      409,
      "동기화 작업이 진행 중입니다. 작업이 끝난 뒤 토큰을 다시 저장하세요.",
    );
    requireThat(
      typeof req.body.token === "string" &&
        /^[A-Za-z0-9_]{1,10000}$/.test(req.body.token),
      400,
      "GitHub 토큰 형식을 확인하세요.",
    );
    requireThat(
      Buffer.from(process.env.GRAEBOARD_SYNC_KEY || "", "base64").length === 32,
      409,
      "동기화 암호화 키 등록 후 서버를 재시작하세요.",
    );
    const encrypted = sealToken(req.body.token, profile.profileId);
    db.prepare(
      "INSERT INTO sync_credentials VALUES(?,?,?) ON CONFLICT(profile_id) DO UPDATE SET ciphertext=excluded.ciphertext,updated_at=excluded.updated_at",
    ).run(profile.profileId, encrypted, new Date().toISOString());
    sync.clear(id(req));
    res.set("Cache-Control", "no-store").json({ ok: true });
  });
  app.post(
    "/api/admin/teams/:id/sync-reset",
    logged(
      sync,
      (req) => {
        requireSystemAdmin(req.user);
        managedTeam(req.user, id(req));
      },
      "reset",
      (req, res) => {
        requireThat(
          req.body?.confirmed === true,
          400,
          "연결 기록 초기화를 확인하세요.",
        );
        sync.forget(id(req), req.user.id);
        res.set("Cache-Control", "no-store").json({ ok: true });
      },
    ),
  );
  app.delete("/api/admin/teams/:id/sync-credential", (req, res) => {
    requireSystemAdmin(req.user);
    managedTeam(req.user, id(req));
    const profile = sync.profiles.find(
      (p) => p.teamId === id(req) && p.profileId === req.body.profileId,
    );
    requireThat(profile, 400, "재시작 후 설치된 해당 팀 프로필을 선택하세요.");
    requireThat(
      !sync.isBusy(id(req)),
      409,
      "동기화 작업이 진행 중입니다. 작업이 끝난 뒤 토큰 삭제를 다시 시도하세요.",
    );
    db.prepare("DELETE FROM sync_credentials WHERE profile_id=?").run(
      profile.profileId,
    );
    sync.clear(id(req));
    res.set("Cache-Control", "no-store").json({ ok: true });
  });
  app.get("/api/admin/service-connections", (req, res) => {
    requireSystemAdmin(req.user);
    res.json({
      site: "internal",
      access: { issuer: "", audience: "", configured: false },
      database: { provider: "SQLite", version: SQLITE_VERSION, status: "ok" },
      siteName: "내부 서버",
      runtime: "internal",
      appOrigin: process.env.APP_ORIGIN || "",
      installationId: sync.installationId || "",
      guideUrl: "/api/admin/service-connections/guide",
      profiles: sync.profiles.map(sync.safeProfile),
      checks: [
        { name: "SQLite", status: "ok", message: `v${SQLITE_VERSION}` },
        {
          name: "설치 식별자",
          status: sync.installationId ? "ok" : "pending",
          message: sync.installationId
            ? "등록됨"
            : "GRAEBOARD_INSTALLATION_ID를 등록하세요.",
        },
      ],
    });
  });
  app.post("/api/admin/service-connections/check", (req, res) => {
    requireSystemAdmin(req.user);
    res.json({
      ready: !!sync.installationId,
      checks: [
        { name: "SQLite", status: "ok", message: `v${SQLITE_VERSION}` },
        {
          name: "설치 식별자",
          status: sync.installationId ? "ok" : "pending",
          message: sync.installationId ? "등록됨" : "설정 필요",
        },
      ],
    });
  });
  app.get("/api/admin/service-connections/guide", (req, res) => {
    requireSystemAdmin(req.user);
    res
      .type("text/plain")
      .send(
        readFileSync(
          new URL("../../../docs/CLOUD_SETUP.md", import.meta.url),
          "utf8",
        ),
      );
  });
  app.get("/api/admin/teams/:id/connection", (req, res) => {
    managedTeam(req.user, id(req));
    const l = sync.store(id(req)).readLink();
    res.json({
      profileId: l?.profile_id || "",
      revision: l?.generation || 0,
      profiles: sync.profiles
        .filter((p) => p.teamId === id(req))
        .map(sync.safeProfile),
    });
  });
  app.put("/api/admin/teams/:id/connection", async (req, res) => {
    managedTeam(req.user, id(req));
    const teamId = id(req),
      profile = sync.profiles.find(
        (p) => p.profileId === req.body.profileId && p.teamId === teamId,
      );
    requireThat(profile, 400, "설치된 해당 팀 프로필을 선택하세요.");
    requireThat(
      sync.installationId,
      400,
      "GRAEBOARD_INSTALLATION_ID를 등록하세요.",
    );
    const store = sync.store(teamId),
      old = store.readLink();
    requireThat(
      (old?.generation || 0) === req.body.expectedRevision,
      409,
      "연결 상태가 변경되었습니다.",
    );
    if (old && old.profile_id !== profile.profileId) {
      requireThat(
        profile.replaces === old.profile_id &&
          old.mode === "paused" &&
          !old.lease_owner,
        409,
        "기존 연결을 일시정지하고 replaces 프로필을 준비하세요.",
      );
      requireThat(
        !db
          .prepare(
            "SELECT 1 FROM site_maintenance_jobs WHERE team_id=? AND phase NOT IN ('complete','cancelled')",
          )
          .get(teamId),
        409,
        "정리·백업 작업을 먼저 완료하세요.",
      );
      const transport = new GitCliTransport({
        directory: resolve(
          process.env.GRAEBOARD_SYNC_DIR || "data/sync",
          profile.profileId,
        ),
        repository: profile.repository,
        token: profileToken(db, profile),
        log: (entry) => sync.log.git(teamId, entry),
      });
      await transport.check();
      const head = await transport.readHead();
      requireThat(
        head === old.canonical_head && head,
        409,
        "새 저장소는 마지막 확정 head와 동일한 검증된 복사본이어야 합니다.",
      );
      const manifest = JSON.parse(
        (await transport.readFile(head, "manifest.json")).toString("utf8"),
      );
      requireThat(
        manifest.teamId === teamId &&
          manifest.repoId === old.repo_id &&
          manifest.bootstrapId === old.bootstrap_id,
        409,
        "새 저장소 신원이 일치하지 않습니다.",
      );
      transaction(db, () => {
        const current = store.readLink();
        requireThat(
          current.generation === old.generation &&
            current.mode === "paused" &&
            !current.lease_owner,
          409,
          "검사 중 연결 상태가 변경되었습니다.",
        );
        store.writeLink({
          profile_id: profile.profileId,
          mode: "recovery",
          generation: old.generation + 1,
          remote_status: null,
          last_error: "연결 복사본 검증 완료. sync:recover 점검 후 재개하세요.",
        });
      });
    } else if (!old)
      store.writeLink({
        repo_id: randomUUID(),
        bootstrap_id: randomUUID(),
        installation_id: sync.installationId,
        writer_epoch: randomUUID(),
        profile_id: profile.profileId,
        mode: "paused",
        updated_at: new Date().toISOString(),
      });
    sync.clear(teamId);
    res.json({ ok: true, mode: store.readLink().mode });
  });
}
function installTeamSyncRoutes(
  app,
  { db, sync, teamAccess, managedTeam, requireSystemAdmin, refreshUser },
) {
  const status = createSyncStatusReader({ db, sync });
  const managed = (req) => managedTeam(req.user, id(req));
  app.get("/api/teams/:id/sync", (req, res) => {
    teamAccess(req.user, id(req));
    res.json(status(id(req)));
  });
  app.post(
    "/api/teams/:id/sync/reconnect",
    logged(sync, managed, "reconnect", async (req, res) => {
      const teamId = id(req);
      await sync.reconnect(teamId, req.user.id, () =>
        managedTeam(refreshUser(req), teamId),
      );
      res.json(status(teamId));
    }),
  );
  app.post(
    "/api/teams/:id/sync/check",
    logged(sync, managed, "check", checkConnection),
  );
  async function checkConnection(req, res) {
    const service = sync.get(id(req));
    // Without any token GitHub answers 401/404, which reads like a permission
    // problem of an existing token.
    requireThat(
      service.transport.token ||
        !service.transport.repository?.startsWith("https://github.com/"),
      409,
      "이 팀의 내부 GitHub 토큰이 등록되지 않았습니다. 시스템 관리자가 외부 동기화 설정의 GitHub 저장소 단계에서 토큰을 저장한 뒤 다시 검사하세요.",
    );
    const checked = await service.transport.check(),
      head = checked.head;
    if (head) {
      const manifest = JSON.parse(
        (await service.transport.readFile(head, "manifest.json")).toString(
          "utf8",
        ),
      );
      const link = sync.store(id(req)).readLink();
      requireThat(
        manifest.teamId === id(req) &&
          manifest.repoId === link.repo_id &&
          manifest.bootstrapId === link.bootstrap_id,
        409,
        "저장소의 팀 또는 연결 신원이 다릅니다.",
      );
    }
    res.json({
      ready: true,
      checks: [
        {
          name: "Git",
          status: "ok",
          message: checked.fixture
            ? "로컬 검증 저장소"
            : head
              ? "비공개 저장소·쓰기 probe·팀 신원 확인"
              : "비공개 저장소·쓰기 probe 확인, 초기 게시 대기",
        },
        { name: "SQLite", status: "ok", message: "팀 저장소 확인" },
      ],
    });
  }
  for (const action of [
    "enable",
    "pause",
    "resume",
    "run",
    "disconnect",
    "checkpoint",
  ])
    app.post(
      "/api/teams/:id/sync/" + action,
      logged(sync, managed, action, (req, res) => runAction(action, req, res)),
    );
  async function runAction(action, req, res) {
    const teamId = id(req),
      link = sync.store(teamId).readLink();
    requireThat(link, 400, "연결 프로필을 선택하세요.");
    if (action === "pause" || action === "disconnect") {
      db.prepare(
        "UPDATE team_sync_links SET mode=?,generation=generation+1 WHERE team_id=?",
      ).run(action === "pause" ? "paused" : "disconnected", teamId);
      sync.capture.refresh();
      try {
        await sync.get(teamId).run({ receiveOnly: true });
      } catch {}
    } else {
      requireThat(
        link.mode !== "disconnected",
        409,
        "연결 해제된 자료는 복구 대조가 필요합니다.",
      );
      if (action === "enable" || action === "resume") {
        requireThat(
          link.mode !== "recovery",
          409,
          "복구 점검을 먼저 완료하세요.",
        );
        db.prepare(
          "UPDATE team_sync_links SET mode=?,generation=generation+1 WHERE team_id=?",
        ).run(link.canonical_head ? "active" : "initializing", teamId);
        sync.capture.refresh();
      }
      let result;
      if (action === "checkpoint") {
        requireThat(
          link.mode === "active" && link.canonical_head,
          409,
          "활성 동기화의 공유본에서만 checkpoint를 만들 수 있습니다.",
        );
        result = await sync.get(teamId).checkpoint();
      } else
        result = await sync.get(teamId).run({
          initialize: !link.canonical_head,
        });
      sync.schedule(teamId);
      // Another run holding the lease means this request did nothing.
      if (result?.busy) return res.json({ ...status(teamId), busy: true });
    }
    res.json(status(teamId));
  }
  app.post(
    "/api/teams/:id/sync/upgrade",
    logged(
      sync,
      (req) => {
        requireSystemAdmin(req.user);
        managed(req);
      },
      "upgrade",
      upgrade,
    ),
  );
  async function upgrade(req, res) {
    const teamId = id(req);
    requireThat(
      !db
        .prepare(
          "SELECT 1 FROM site_maintenance_jobs WHERE team_id=? AND phase NOT IN ('complete','cancelled')",
        )
        .get(teamId),
      409,
      "정리·백업 작업을 먼저 완료하세요.",
    );
    requireThat(
      req.body.target === undefined || [5, 6].includes(req.body.target),
      400,
      "전환 대상은 프로토콜 5 또는 6입니다.",
    );
    const result = await sync.get(teamId).upgrade({
      expectedHead: req.body.expectedHead,
      expectedHash: req.body.expectedHash,
      peersStopped: req.body.peersStopped,
      target: req.body.target,
    });
    sync.clear(teamId);
    res.json(result);
  }
  // The synchronization log of this server: the team's lead reads and
  // downloads it, the system administrator also sets how much is written.
  app.get("/api/teams/:id/sync/log", async (req, res) => {
    managed(req);
    const teamId = id(req),
      today = syncLogDate(),
      dates = [...new Set([today, ...sync.log.dates(teamId)])].sort().reverse(),
      date = dates.includes(req.query.date) ? req.query.date : today,
      before = /^\d+$/.test(req.query.before || "")
        ? Number(req.query.before)
        : undefined;
    const page = await sync.log.read(teamId, {
      date,
      problems: req.query.problems === "1",
      ...(before !== undefined ? { before } : {}),
    });
    res.set("Cache-Control", "no-store").json({
      level: sync.log.level(teamId),
      levels: SYNC_LOG_LEVELS,
      canSetLevel: req.user.systemRole === "admin",
      retentionDays: SYNC_LOG_RETENTION_DAYS,
      date,
      dates,
      ...page,
    });
  });
  app.post("/api/teams/:id/sync/log/download", (req, res) => {
    managed(req);
    const file = sync.log.file(id(req), req.body?.date);
    requireThat(file, 404, "해당 날짜의 동기화 로그가 없습니다.");
    // Streamed: a day of every Git command can be large.
    const stream = createReadStream(file);
    stream.once("error", () => {
      // The file was pruned between the check and the read.
      if (res.headersSent) res.destroy();
      else
        res.status(404).json({ error: "해당 날짜의 동기화 로그가 없습니다." });
    });
    stream.once("open", () => {
      res
        .set("Cache-Control", "no-store")
        .type("application/x-ndjson")
        .attachment(`sync-log-${req.body.date}.jsonl`);
      stream.pipe(res);
    });
  });
  app.put("/api/admin/teams/:id/sync-log-level", (req, res) => {
    requireSystemAdmin(req.user);
    managed(req);
    const teamId = id(req),
      level = req.body?.level;
    requireThat(
      SYNC_LOG_LEVELS.includes(level),
      400,
      "로그 수준을 확인하세요.",
    );
    requireThat(
      sync.log.directory,
      409,
      "이 서버는 동기화 로그를 기록하지 않습니다.",
    );
    const from = sync.log.level(teamId);
    sync.log.setLevel(teamId, level);
    sync.log.write(teamId, {
      kind: "action",
      action: "log-level",
      actor: { id: req.user.id, name: req.user.name },
      ok: true,
      from,
      to: level,
    });
    res.set("Cache-Control", "no-store").json({ level });
  });
  // Whoever edits the team's work settles its conflicts, not only its lead.
  const conflictTeam = (user, teamId) => {
    teamAccess(user, teamId);
    requireThat(
      canContribute(user, teamId),
      403,
      "충돌 보관함은 팀장·팀원만 사용할 수 있습니다.",
    );
  };
  // The list carries no values: a conflict over a sheet copy holds megabytes
  // per side. One conflict (`conflictId`) is sent whole.
  const conflictViews = async (req, conflictId = null) => {
    conflictTeam(req.user, id(req));
    const page = conflictPage(req.query),
      ids = conflictId
        ? [conflictId]
        : db
            .prepare(
              `SELECT conflict_id FROM sync_conflicts WHERE team_id=? AND body_state='full' AND conflict_id>?${page.status === "all" ? "" : page.status === "resolved" ? " AND resolution IS NOT NULL" : " AND resolution IS NULL"} ORDER BY conflict_id LIMIT ?`,
            )
            .all(id(req), page.after, CONFLICT_PAGE_SIZE + 1)
            .map((row) => row.conflict_id),
      next =
        ids.length > CONFLICT_PAGE_SIZE ? ids[CONFLICT_PAGE_SIZE - 1] : null;
    const s = sync.store(id(req)),
      conflicts = db
        .prepare(
          conflictId
            ? "SELECT payload FROM sync_conflicts WHERE team_id=? AND conflict_id=? AND body_state='full'"
            : CONFLICT_SUMMARIES,
        )
        .all(
          id(req),
          conflictId || JSON.stringify(ids.slice(0, CONFLICT_PAGE_SIZE)),
        )
        .map((row) => JSON.parse(row.payload)),
      link = s.readLink(),
      head = link?.canonical_head;
    // This site's own operations among the held ones and the current writers;
    // anything else came from the external site.
    const local = new Map(
        db
          .prepare(
            "SELECT op_id,json_extract(payload,'$.actorRef') actor_ref,json_extract(payload,'$.createdAt') created_at FROM sync_outbox WHERE team_id=? AND op_id IN (SELECT value FROM json_each(?))",
          )
          .all(id(req), JSON.stringify(conflictOpIds(conflicts)))
          .map((row) => [
            row.op_id,
            { actorRef: row.actor_ref, createdAt: row.created_at },
          ]),
      ),
      open = conflicts.filter((c) => !c.resolution);
    // External operations among them: their authors come from this site's
    // Git clone, for this page's conflicts in either tab. The list still
    // works without them.
    let remote = new Map();
    try {
      remote = await sync.readOperationAuthors(
        id(req),
        conflictOpIds(conflicts).filter((opId) => !local.has(opId)),
      );
    } catch {
      // Authors stay unknown; sites are still shown.
    }
    const names = new Map(
        db
          .prepare(
            "SELECT entity_key,json_extract(payload,'$.name') name FROM sync_entities WHERE team_id=? AND entity='person' AND entity_key IN (SELECT value FROM json_each(?))",
          )
          .all(
            id(req),
            JSON.stringify(
              conflictPeople(conflicts, local, remote).map((person) =>
                JSON.stringify([person]),
              ),
            ),
          )
          .map((row) => [JSON.parse(row.entity_key)[0], row.name]),
      ),
      // Only this page's unpublished resolutions need full later values.
      pending = open.length
        ? db
            .prepare(
              "SELECT payload FROM sync_outbox WHERE team_id=? AND status<>'acknowledged' AND EXISTS (SELECT 1 FROM json_each(payload, '$.resolves') WHERE value IN (SELECT value FROM json_each(?))) ORDER BY local_seq",
            )
            .all(id(req), JSON.stringify(open.map((c) => c.conflictId)))
            .map((row) => JSON.parse(row.payload))
        : [],
      decided = open.filter((c) => resolvesAny(pending, [c.conflictId])),
      resolutions = pendingResolutions(
        conflictId || !decided.length
          ? decided
          : db
              .prepare(
                "SELECT payload FROM sync_conflicts WHERE team_id=? AND conflict_id IN (SELECT value FROM json_each(?))",
              )
              .all(id(req), JSON.stringify(decided.map((c) => c.conflictId)))
              .map((row) => JSON.parse(row.payload)),
        pending,
      );
    return {
      next,
      conflicts: conflicts.map((c) => ({
        conflictId: c.conflictId,
        opId: c.opId,
        createdAt: c.operation.createdAt,
        result: c.reason,
        target: c.operation.changes
          .map((x) => x.entity + " " + x.key.join("/"))
          .join(", "),
        ...(conflictId ? plainConflictPayloads(c) : {}),
        resolved: !!c.resolution,
        expectedHead: head,
        origin: conflictOrigin(c, {
          site: "internal",
          local,
          remote,
          names,
          writerEpoch: link?.writer_epoch,
        }),
        pendingResolution: resolutions.get(c.conflictId) || null,
      })),
    };
  };
  app.get("/api/teams/:id/sync/conflicts", async (req, res) => {
    res.json(await conflictViews(req));
  });
  app.get("/api/teams/:id/sync/conflicts/:conflictId", async (req, res) => {
    const {
      conflicts: [conflict],
    } = await conflictViews(req, req.params.conflictId);
    requireThat(conflict, 404, "충돌을 찾을 수 없습니다.");
    res.json(conflict);
  });
  app.post(
    "/api/teams/:id/sync/conflicts/:conflictId/resolve",
    async (req, res) => {
      const teamId = id(req);
      conflictTeam(req.user, teamId);
      const result = await sync.resolveConflict(
        teamId,
        {
          conflictId: req.params.conflictId,
          expectedHead: req.body.expectedHead,
          choice: req.body.choice,
          desired: req.body.desired,
          frontier: req.body.frontier,
          actorRef: req.user.id,
        },
        () => conflictTeam(refreshUser(req), teamId),
      );
      res.json(result);
    },
  );
  app.post("/api/admin/sync/import", (req, res) => {
    requireSystemAdmin(req.user);
    res
      .status(400)
      .json({ error: "외부 서비스 연결 화면에서 가져오기를 실행하세요." });
  });
}
