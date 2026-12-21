import { channel } from "node:diagnostics_channel";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { sheetCloneUsers } from "../../../shared/sheet-clones/sheet-clone-users.js";
import { sheetCloneSplitter, applicationEntities } from "../core/versions.mjs";
import { expandStyle } from "../../../shared/formatting/compact.js";
import {
  packSheetCloneData,
  unpackSheetCloneData,
} from "../../../shared/sheet-clones/sheet-clone-sync-data.js";
import {
  parse,
  teamSettings,
  readFormatting,
  styleWriter,
  writeFormatting,
  nextTaskStamp,
  json,
} from "../../db.mjs";
import {
  readSheetClone,
  withSheetCloneDocumentReferences,
  sheetCloneDocumentContents,
  storeDocumentVersion,
  syncSheetCloneDocuments,
  storeSheetCloneDocuments,
} from "../../documents/document-storage.mjs";
import {
  encodeSheetClone,
  decodeSheetClone,
} from "../../sheet-clones/sheet-clones.mjs";
import { hasDocumentContent } from "../../../shared/documents/task-documents.js";
import { calendarSchedule } from "../../../shared/calendar/calendar.js";
import {
  entityId,
  initialToken,
  payloadEqual,
  protocolMarker,
  PROTOCOL,
  SPLIT_PROTOCOL,
} from "../core/protocol.mjs";
import { isExcluded } from "../core/retention.mjs";

const sheetCloneDecoded = channel("graeboard.sync.sheetClone.decode");
const one = (db, sql, ...args) => db.prepare(sql).get(...args);
const rows = (db, sql, ...args) => db.prepare(sql).all(...args);
// 동기화로 받은 사람 참조(tasks.created_by, calendar_entries.user_id, *.actor_id 등)는
// users 행이 있어야 FK를 통과한다. 보내는 쪽이 person을 빠뜨렸거나 아직 오지 않은
// ID는 ID를 이름으로 하는 자리표시 행(password '!', active 0)으로 두어 수신을
// 멈추지 않는다. 실제 person이 오면 자리표시의 이름만 갱신하고 로컬 실제 계정은
// 건드리지 않는다.
const placeholderUser =
  "INSERT INTO users(id,username,name,password,active,created_at) VALUES(?,?,?,'!',0,?)";
const personRefs =
  "INSERT INTO sync_person_refs(team_id,person_id,profile,local_user_id) VALUES(?,?,?,?)";
const placeholderUsername = (id) => "sync-" + id + "@invalid.local";
export function materializePerson(db, teamId, id, name, stamp) {
  db.prepare(
    placeholderUser +
      " ON CONFLICT(id) DO UPDATE SET name=excluded.name WHERE users.password='!' AND users.active=0",
  ).run(id, placeholderUsername(id), name, stamp);
  db.prepare(
    personRefs +
      " ON CONFLICT(team_id,person_id) DO UPDATE SET profile=excluded.profile",
  ).run(teamId, id, JSON.stringify({ name }), id);
}
// Returns the referenced ID once a users row exists for it, creating a
// placeholder named by the ID when needed; null for an absent reference.
export function ensurePersonReference(db, teamId, id, stamp) {
  if (typeof id !== "string" || !id) return null;
  const existing = one(
    db,
    "SELECT name,password,active FROM users WHERE id=?",
    id,
  );
  if (!existing)
    db.prepare(placeholderUser + " ON CONFLICT(id) DO NOTHING").run(
      id,
      placeholderUsername(id),
      id,
      stamp,
    );
  if (!existing || (existing.password === "!" && !existing.active))
    db.prepare(personRefs + " ON CONFLICT(team_id,person_id) DO NOTHING").run(
      teamId,
      id,
      JSON.stringify({ name: existing ? existing.name : id }),
      id,
    );
  return id;
}
// Received documents carry no author. They are recorded under one placeholder
// actor per team rather than an arbitrary local account.
export const SYNC_ACTOR_NAME = "외부 동기화";
export function syncActorId(teamId) {
  const hex = createHash("sha256")
    .update("graeboard:sync-actor:" + teamId)
    .digest("hex");
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
function syncActor(db, teamId, stamp) {
  const id = syncActorId(teamId);
  if (
    !one(
      db,
      "SELECT 1 FROM sync_person_refs WHERE team_id=? AND person_id=?",
      teamId,
      id,
    )
  )
    materializePerson(db, teamId, id, SYNC_ACTOR_NAME, stamp);
  return id;
}
const style = (db, id, cache) => {
  if (cache?.has(id)) return cache.get(id);
  const value = expandStyle(
    JSON.parse(one(db, "SELECT data FROM styles WHERE id=?", id)?.data || "{}"),
  );
  cache?.set(id, value);
  return value;
};
// One immutable sheetClone snapshot per capture phase. Before and after phases
// own separate maps, so a changed BLOB can never reuse an earlier decoded body.
function sheetCloneSnapshot(db, teamId, sheetCloneId, cache) {
  const key = teamId + ":" + sheetCloneId;
  if (cache?.has(key)) return cache.get(key);
  const row = one(
    db,
    "SELECT * FROM sheet_clones WHERE team_id=? AND id=?",
    teamId,
    sheetCloneId,
  );
  if (!row) {
    cache?.set(key, null);
    return null;
  }
  const data = decodeSheetClone(row.data),
    tasks = new Map(),
    documents = new Map();
  sheetCloneDecoded.publish({ teamId, sheetCloneId });
  for (const task of data.tasks) {
    tasks.set(task.id, task);
    for (const [position, document] of (task.documents || []).entries())
      documents.set(JSON.stringify([task.id, document.id]), {
        ...document,
        position,
      });
  }
  const bodies = new Map(
    rows(
      db,
      "SELECT d.task_id,d.document_id,v.markdown FROM sheet_clone_documents d JOIN document_versions v ON v.id=d.version_id WHERE d.sheet_clone_id=?",
      sheetCloneId,
    ).map((entry) => [
      JSON.stringify([entry.task_id, entry.document_id]),
      entry.markdown,
    ]),
  );
  const result = { row, data, tasks, documents, bodies };
  cache?.set(key, result);
  return result;
}
export function readEntity(
  db,
  teamId,
  entity,
  key,
  { styles, sheetClones } = {},
) {
  let r, p;
  const [a, b, c, d] = key;
  switch (entity) {
    case "team":
      r = one(db, "SELECT * FROM teams WHERE id=?", teamId);
      if (r) {
        const settings = teamSettings(r);
        delete settings.revision;
        p = { name: r.name, settings };
      }
      break;
    case "person":
      r = one(db, "SELECT name FROM users WHERE id=?", a);
      if (r) p = { name: r.name };
      break;
    case "task":
      r = one(db, "SELECT * FROM tasks WHERE id=? AND team_id=?", a, teamId);
      if (r)
        p = {
          years: parse(r.years),
          position: r.position,
          defaultStyle: style(db, r.default_style, styles),
          rowStyle: style(db, r.row_style, styles),
          createdBy: r.created_by,
          createdAt: r.created_at,
          deletedAt: r.deleted_at,
        };
      break;
    case "cell":
      r = one(
        db,
        "SELECT c.* FROM cells c JOIN tasks t ON t.id=c.task_id WHERE t.team_id=? AND c.task_id=? AND c.key=?",
        teamId,
        a,
        b,
      );
      if (r)
        p = { value: parse(r.value, ""), style: style(db, r.style_id, styles) };
      break;
    case "formats":
      p = { rules: readFormatting(db, teamId).rules };
      break;
    case "document": {
      if (a === "task")
        r = one(
          db,
          "SELECT d.*,v.markdown FROM task_documents d JOIN tasks t ON t.id=d.task_id JOIN document_versions v ON v.id=d.version_id WHERE t.team_id=? AND d.task_id=? AND d.id=?",
          teamId,
          b,
          c,
        );
      if (a === "annual")
        r = one(
          db,
          "SELECT d.*,v.markdown FROM annual_memos d JOIN document_versions v ON v.id=d.version_id WHERE d.team_id=? AND d.year=? AND d.id=?",
          teamId,
          Number(b),
          c,
        );
      if (a === "sheetCloneMemo")
        r = one(
          db,
          "SELECT d.*,v.markdown FROM sheet_clone_memos d JOIN sheet_clones t ON t.id=d.sheet_clone_id JOIN document_versions v ON v.id=d.version_id WHERE t.team_id=? AND d.sheet_clone_id=? AND d.id=?",
          teamId,
          b,
          c,
        );
      if (a === "calendar")
        r = one(
          db,
          "SELECT e.title,0 AS position,COALESCE(v.markdown,'') AS markdown FROM calendar_entries e LEFT JOIN document_versions v ON v.id=e.version_id WHERE e.team_id=? AND e.id=?",
          teamId,
          b,
        );
      if (a === "sheetClone") {
        const snapshot = sheetCloneSnapshot(db, teamId, b, sheetClones),
          id = JSON.stringify([c, d]),
          document = snapshot?.documents.get(id);
        if (document && snapshot.bodies.has(id))
          r = {
            title: document.title,
            position: document.position,
            markdown: snapshot.bodies.get(id),
          };
      }
      if (r) p = { title: r.title, position: r.position, markdown: r.markdown };
      break;
    }
    case "sheetClone": {
      const snapshot = sheetCloneSnapshot(db, teamId, a, sheetClones);
      if (snapshot) {
        const r = snapshot.row,
          data = {
            ...snapshot.data,
            tasks: withSheetCloneDocumentReferences(
              db,
              r.id,
              snapshot.data.tasks,
              true,
            ).map((t) => ({
              ...t,
              documents: (t.documents || []).map((doc) => ({
                id: doc.id,
                title: doc.title,
              })),
            })),
          };
        // 동기화 payload도 저장 BLOB과 같은 공유 사전 형태를 쓴다. 업무마다 반복되는
        // 공통 서식 규칙·셀 서식을 한 번만 직렬화한다.
        p = {
          year: r.year,
          name: r.name,
          referenceDate: r.reference_date,
          createdBy: r.created_by,
          createdAt: r.created_at,
          data: packSheetCloneData(data),
        };
      }
      break;
    }
    case "calendar":
      r = one(
        db,
        "SELECT * FROM calendar_entries WHERE team_id=? AND id=?",
        teamId,
        a,
      );
      if (r)
        p = {
          userId: r.user_id,
          date: r.date,
          endDate: r.end_date,
          lane: r.lane,
          title: r.title,
          deletedAt: r.deleted_at,
          tags: rows(
            db,
            "SELECT tag_id AS id,checked FROM calendar_entry_tags WHERE entry_id=? ORDER BY position",
            a,
          ).map((x) => ({ ...x, checked: !!x.checked })),
          ...calendarSchedule(r.start_time, parse(r.reminders, [])),
        };
      break;
    case "tag":
      r = one(
        db,
        "SELECT * FROM calendar_tags WHERE team_id=? AND id=?",
        teamId,
        a,
      );
      if (r)
        p = { userId: r.user_id, name: r.name, color: r.color, kind: r.kind };
      break;
    case "rule":
      r = one(db, "SELECT * FROM calendar_rules WHERE team_id=?", teamId);
      if (r)
        p = {
          propertyId: r.property_id,
          values: parse(r.filter_values),
          mode: r.filter_mode,
        };
      break;
    case "weekly":
      r = one(
        db,
        "SELECT title,imported_at FROM calendar_weekly_items WHERE team_id=? AND user_id=? AND week_start=? AND task_id=?",
        teamId,
        a,
        b,
        c,
      );
      if (r) {
        const time = Date.parse(r.imported_at);
        p = Number.isFinite(time)
          ? { title: r.title, importedAt: new Date(time).toISOString() }
          : { title: r.title };
      }
      break;
    case "filter":
      r = one(
        db,
        "SELECT name,data FROM saved_filters WHERE team_id=? AND id=? AND scope='team'",
        teamId,
        a,
      );
      if (r) p = { name: r.name, data: parse(r.data) };
      break;
    default:
      throw new Error("Unknown sync entity");
  }
  return p === undefined
    ? null
    : {
        entity,
        key,
        payload: p,
        deleted: ["task", "calendar"].includes(entity) && !!p.deletedAt,
      };
}
// A calendar entry's "main" document is a shared entity only once its body has
// been saved (2026-11-02). SQLite reads every entry's document with an empty
// body, so its existence is decided by shared state, never by that read.
export const isCalendarDocument = (entity, key) =>
  entity === "document" && key[0] === "calendar";
// The internal site keeps no title or position for a calendar document; it
// shows the entry's title. Only the body is compared with shared state, so a
// title the other site keeps never rewrites the local body.
export function localPayloadEqual(entity, key, a, b) {
  if (isCalendarDocument(entity, key) && a && b)
    return a.markdown === b.markdown;
  return payloadEqual(entity, a, b);
}
function allEntityKeys(db, teamId, sheetClones, calendarDocuments) {
  const keys = [
    ["team", []],
    ["formats", []],
  ];
  const add = (type, key) => keys.push([type, key]);
  for (const r of rows(db, "SELECT * FROM tasks WHERE team_id=?", teamId)) {
    add("task", [r.id]);
    for (const x of rows(db, "SELECT key FROM cells WHERE task_id=?", r.id))
      add("cell", [r.id, x.key]);
    for (const x of rows(
      db,
      "SELECT id FROM task_documents WHERE task_id=?",
      r.id,
    ))
      add("document", ["task", r.id, x.id]);
  }
  for (const r of rows(
    db,
    "SELECT * FROM annual_memos WHERE team_id=?",
    teamId,
  ))
    add("document", ["annual", String(r.year), r.id]);
  for (const r of rows(
    db,
    "SELECT * FROM sheet_clones WHERE team_id=?",
    teamId,
  )) {
    add("sheetClone", [r.id]);
    for (const t of sheetCloneSnapshot(db, teamId, r.id, sheetClones).data
      .tasks)
      for (const d of t.documents || [])
        add("document", ["sheetClone", r.id, t.id, d.id]);
    for (const m of rows(
      db,
      "SELECT id FROM sheet_clone_memos WHERE sheet_clone_id=?",
      r.id,
    ))
      add("document", ["sheetCloneMemo", r.id, m.id]);
  }
  for (const r of rows(
    db,
    "SELECT id,version_id IS NOT NULL AS saved FROM calendar_entries WHERE team_id=?",
    teamId,
  )) {
    add("calendar", [r.id]);
    const key = ["calendar", r.id, "main"];
    if (calendarDocuments(key, !!r.saved)) add("document", key);
  }
  for (const r of rows(
    db,
    "SELECT id FROM calendar_tags WHERE team_id=?",
    teamId,
  ))
    add("tag", [r.id]);
  if (one(db, "SELECT team_id FROM calendar_rules WHERE team_id=?", teamId))
    add("rule", []);
  for (const r of rows(
    db,
    "SELECT * FROM calendar_weekly_items WHERE team_id=?",
    teamId,
  ))
    add("weekly", [r.user_id, r.week_start, r.task_id]);
  for (const r of rows(
    db,
    "SELECT id FROM saved_filters WHERE team_id=? AND scope='team'",
    teamId,
  ))
    add("filter", [r.id]);
  // Display references, never passwords, activation or membership permissions.
  const people = new Set(
    rows(db, "SELECT user_id FROM memberships WHERE team_id=?", teamId).map(
      (r) => r.user_id,
    ),
  );
  // Values are visited once. The complete entity pass below also gathers
  // historical/non-member display references without a users×cells scan.
  for (const id of people) add("person", [id]);
  return keys;
}
// calendarDocuments(key, saved) says which calendar entries' main documents to
// include. By default those whose body was saved (calendar_entries.version_id);
// a caller that knows shared state also keeps the ones it holds.
export function allEntities(
  db,
  link,
  { calendarDocuments = (key, saved) => saved } = {},
) {
  const result = {},
    sheetClones = new Map(),
    styles = new Map(),
    people = new Set(),
    known = new Set(rows(db, "SELECT id FROM users").map((row) => row.id));
  const remember = (value) => {
    if (typeof value === "string") {
      if (known.has(value)) people.add(value);
    } else if (Array.isArray(value)) value.forEach(remember);
    else if (value && typeof value === "object")
      Object.values(value).forEach(remember);
  };
  const add = (entity, key) => {
    const record = readEntity(db, link.team_id, entity, key, {
      sheetClones,
      styles,
    });
    if (!record) return;
    const token = initialToken(link.bootstrap_id, entity, key);
    result[entityId(entity, key)] = {
      ...record,
      generation: token,
      version: token,
    };
    if (entity === "weekly") remember(key[0]);
    remember(record.payload);
  };
  for (const [entity, key] of allEntityKeys(
    db,
    link.team_id,
    sheetClones,
    calendarDocuments,
  ))
    add(entity, key);
  for (const id of people)
    if (!result[entityId("person", [id])]) add("person", [id]);
  // Shared state names its protocol; before the first publication the
  // genesis starts at protocol 3 with a deterministic marker.
  const row = one(
      db,
      "SELECT generation,version,payload,deleted FROM sync_entities WHERE team_id=? AND entity='protocol' AND entity_key='[]'",
      link.team_id,
    ),
    marker = row
      ? {
          entity: "protocol",
          key: [],
          generation: row.generation,
          version: row.version,
          payload: JSON.parse(row.payload),
          deleted: !!row.deleted,
        }
      : protocolMarker(
          PROTOCOL,
          initialToken(link.bootstrap_id, "protocol", []),
        );
  const split = sheetCloneSplitter(marker.payload.version);
  if (split) {
    const expanded = {};
    for (const record of Object.values(result))
      for (const child of split(record)) {
        const token = initialToken(link.bootstrap_id, child.entity, child.key);
        expanded[entityId(child.entity, child.key)] = {
          ...child,
          generation: token,
          version: token,
        };
      }
    expanded[entityId("protocol", [])] = marker;
    return expanded;
  }
  result[entityId("protocol", [])] = marker;
  return result;
}
const COPY_FORMATTING = ["sheetCloneFormat", "sheetCloneRule"];

// SQLite omits unreferenced people, while older external copies can still
// carry them. Restore only an exact projection of the original roster. A
// changed name, order or assignment must reach the normal conflict checks.
export function withSharedSheetCloneUsers(record, users, original) {
  if (!record || record.deleted || !original) return record;
  const data = unpackSheetCloneData(record.payload.data);
  if (
    users.length <= data.users.length ||
    !isDeepStrictEqual(sheetCloneUsers({ ...original, users }), data.users)
  )
    return record;
  return {
    ...record,
    payload: {
      ...record.payload,
      data: packSheetCloneData({ ...data, users }),
    },
  };
}
// The local data as the after-image of `before`, shared state with this site's
// pending commands, for the command that reconnection and recovery make of the
// changes never captured. A shared record missing locally is a deletion except:
// - this site's local retention removed it,
// - it is a tombstone or a display reference to an unused person, or
// - it is a protocol 5 format or rule of a copy that lives. Those stay while
//   their copy lives, as capture and the external site keep them, because a
//   command or the other site may still name them (see validateIncrement).
export function localAfterImage(db, link, before, exclusions = []) {
  // A calendar document with no saved body is published only when shared
  // state already has it.
  const after = allEntities(db, link, {
    calendarDocuments: (key, saved) =>
      saved || !!before[entityId("document", key)],
  });
  const living = new Set(
    Object.values(after)
      .filter((record) => record.entity === "sheetClone" && !record.deleted)
      .map((record) => record.key[0]),
  );
  let copies;
  for (const [key, previous] of Object.entries(before)) {
    if (isExcluded(previous, before, exclusions)) delete after[key];
    else if (!after[key])
      after[key] =
        previous.deleted ||
        previous.entity === "person" ||
        (COPY_FORMATTING.includes(previous.entity) &&
          living.has(previous.key[0]))
          ? previous
          : null;
    else if (previous.entity === "sheetClone" && !previous.deleted) {
      const users = unpackSheetCloneData(previous.payload.data).users;
      if (
        users.length >
        unpackSheetCloneData(after[key].payload.data).users.length
      ) {
        copies ??= applicationEntities(before);
        after[key] = withSharedSheetCloneUsers(
          after[key],
          users,
          unpackSheetCloneData(copies[key].payload.data),
        );
      }
    }
  }
  return after;
}
function documentTarget(key) {
  const [type, a, b, c] = key;
  if (type === "task")
    return {
      table: "task_documents",
      where: "task_id=? AND id=?",
      args: [a, b],
      columns: ["task_id", "id"],
    };
  if (type === "annual")
    return {
      table: "annual_memos",
      where: "team_id=? AND year=? AND id=?",
      args: [null, Number(a), b],
      columns: ["team_id", "year", "id"],
    };
  if (type === "sheetCloneMemo")
    return {
      table: "sheet_clone_memos",
      where: "sheet_clone_id=? AND id=?",
      args: [a, b],
      columns: ["sheet_clone_id", "id"],
    };
  return null;
}
export function materializeEntity(
  db,
  teamId,
  e,
  { actorId, stamp = new Date().toISOString() } = {},
) {
  const [a, b, c, d] = e.key,
    p = e.payload,
    dead = e.deleted;
  let sql, args, r;
  const ownedTables = {
    task: "tasks",
    sheetClone: "sheet_clones",
    calendar: "calendar_entries",
    tag: "calendar_tags",
    filter: "saved_filters",
  };
  const ownedTable = ownedTables[e.entity];
  if (ownedTable) {
    const owner = one(db, `SELECT team_id FROM ${ownedTable} WHERE id=?`, a);
    if (owner && owner.team_id !== teamId)
      throw new Error("Foreign team entity identity collision");
  }

  if (e.entity === "person") {
    materializePerson(db, teamId, a, p.name, stamp);
    return;
  }
  const creator = ensurePersonReference(db, teamId, p?.createdBy, stamp);
  actorId = ensurePersonReference(db, teamId, actorId, stamp) ?? creator;
  const author = () => actorId ?? (actorId = syncActor(db, teamId, stamp));
  if (e.entity === "team") {
    if (dead) throw new Error("Remote team deletion forbidden");
    r = one(db, "SELECT settings FROM teams WHERE id=?", teamId);
    const settings = {
      ...p.settings,
      revision: (r ? teamSettings(r).revision || 0 : 0) + 1,
    };
    db.prepare("UPDATE teams SET name=?,settings=? WHERE id=?").run(
      p.name,
      json(settings),
      teamId,
    );
    return;
  }
  if (e.entity === "task") {
    r = one(
      db,
      "SELECT updated_at FROM tasks WHERE team_id=? AND id=?",
      teamId,
      a,
    );
    const write = styleWriter(db);
    db.prepare(
      "INSERT INTO tasks(id,team_id,years,position,deleted_at,default_style,row_style,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET years=excluded.years,position=excluded.position,deleted_at=excluded.deleted_at,default_style=excluded.default_style,row_style=excluded.row_style,updated_at=excluded.updated_at",
    ).run(
      a,
      teamId,
      json(p.years),
      p.position,
      dead ? p.deletedAt || stamp : null,
      write(p.defaultStyle),
      write(p.rowStyle),
      creator ?? author(),
      p.createdAt,
      r ? nextTaskStamp(r.updated_at) : stamp,
    );
    return;
  }
  if (e.entity === "cell") {
    r = one(db, "SELECT version FROM cells WHERE task_id=? AND key=?", a, b);
    const high =
      one(
        db,
        "SELECT revision FROM site_entity_revisions WHERE team_id=? AND entity=? AND entity_key=?",
        teamId,
        "cell",
        JSON.stringify(e.key),
      )?.revision || 0;
    db.prepare(
      "INSERT INTO cells(task_id,key,value,style_id,version) VALUES(?,?,?,?,?) ON CONFLICT(task_id,key) DO UPDATE SET value=excluded.value,style_id=excluded.style_id,version=excluded.version",
    ).run(
      a,
      b,
      json(dead ? "" : p.value),
      styleWriter(db)(dead ? {} : p.style),
      Math.max(r?.version || 0, high) + 1,
    );
    return;
  }
  if (e.entity === "formats") {
    writeFormatting(db, teamId, {
      rules: dead ? [] : p.rules,
      revision: readFormatting(db, teamId).revision + 1,
    });
    return;
  }
  if (e.entity === "sheetClone") {
    if (dead) {
      db.prepare("DELETE FROM sheet_clones WHERE team_id=? AND id=?").run(
        teamId,
        a,
      );
      return;
    }
    const bodies = new Map(
      rows(
        db,
        "SELECT d.task_id,d.document_id,v.markdown FROM sheet_clone_documents d JOIN document_versions v ON v.id=d.version_id WHERE d.sheet_clone_id=?",
        a,
      ).map((row) => [
        JSON.stringify([row.task_id, row.document_id]),
        row.markdown,
      ]),
    );
    // 수신한 data는 공유 사전 형태 또는 기존 평문이다. 앱 저장 경로는 푼 객체를 받는다.
    const source = unpackSheetCloneData(p.data);
    const data = {
      ...source,
      tasks: source.tasks.map((t) => ({
        ...t,
        documents: (t.documents || []).map((doc) => ({
          ...doc,
          markdown: bodies.get(JSON.stringify([t.id, doc.id])) || "",
        })),
      })),
    };
    data.tasks = storeSheetCloneDocuments(db, data.tasks, teamId, author());
    db.prepare(
      "INSERT INTO sheet_clones VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET year=excluded.year,name=excluded.name,reference_date=excluded.reference_date,data=excluded.data",
    ).run(
      a,
      teamId,
      p.year,
      p.name,
      p.referenceDate,
      creator ?? author(),
      p.createdAt,
      encodeSheetClone(data),
    );
    syncSheetCloneDocuments(db, a, data.tasks);
    return;
  }
  if (e.entity === "document") {
    const target = documentTarget(e.key);
    if (target) {
      if (a === "annual") target.args[0] = teamId;
      r = one(
        db,
        `SELECT revision FROM ${target.table} WHERE ${target.where}`,
        ...target.args,
      );
      if (dead) {
        db.prepare(`DELETE FROM ${target.table} WHERE ${target.where}`).run(
          ...target.args,
        );
        return;
      }
      const high =
        one(
          db,
          "SELECT revision FROM site_entity_revisions WHERE team_id=? AND entity=? AND entity_key=?",
          teamId,
          "document",
          JSON.stringify(e.key),
        )?.revision || 0;
      const version = storeDocumentVersion(db, {
        teamId,
        documentId: JSON.stringify(e.key),
        markdown: p.markdown,
        actorId: author(),
      });
      const cols = [
        ...target.columns,
        "title",
        "position",
        "version_id",
        "has_content",
        "revision",
        "updated_at",
        "actor_id",
      ];
      db.prepare(
        `INSERT INTO ${target.table}(${cols}) VALUES(${cols.map(() => "?")}) ON CONFLICT(${target.columns}) DO UPDATE SET title=excluded.title,position=excluded.position,version_id=excluded.version_id,has_content=excluded.has_content,revision=excluded.revision,updated_at=excluded.updated_at,actor_id=excluded.actor_id,operation_id=NULL,request_hash=NULL`,
      ).run(
        ...target.args,
        p.title,
        p.position,
        version,
        Number(hasDocumentContent(p.markdown)),
        Math.max(r?.revision || 0, high) + 1,
        stamp,
        author(),
      );
      return;
    }
    if (a === "calendar") {
      if (dead) return;
      const v = storeDocumentVersion(db, {
        teamId,
        documentId: JSON.stringify(e.key),
        markdown: p.markdown,
        actorId: author(),
      });
      db.prepare(
        "UPDATE calendar_entries SET version_id=?,revision=revision+1,preview=?,updated_at=?,actor_id=?,operation_id=NULL,request_hash=NULL WHERE team_id=? AND id=?",
      ).run(v, p.markdown.slice(0, 200), stamp, author(), teamId, b);
      return;
    }
    if (a === "sheetClone") {
      if (dead) {
        db.prepare(
          "DELETE FROM sheet_clone_documents WHERE sheet_clone_id=? AND task_id=? AND document_id=?",
        ).run(b, c, d);
        return;
      }
      const v = storeDocumentVersion(db, {
        teamId,
        documentId: JSON.stringify(e.key),
        markdown: p.markdown,
        actorId: author(),
      });
      db.prepare(
        "INSERT INTO sheet_clone_documents VALUES(?,?,?,?) ON CONFLICT(sheet_clone_id,task_id,document_id) DO UPDATE SET version_id=excluded.version_id",
      ).run(b, c, d, v);
      return;
    }
  }
  if (e.entity === "calendar") {
    db.prepare(
      "INSERT INTO calendar_entries(id,team_id,user_id,date,end_date,lane,title,updated_at,actor_id,deleted_at,start_time,reminders) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET user_id=excluded.user_id,date=excluded.date,end_date=excluded.end_date,lane=excluded.lane,title=excluded.title,deleted_at=excluded.deleted_at,updated_at=excluded.updated_at,actor_id=excluded.actor_id,start_time=excluded.start_time,reminders=excluded.reminders,revision=calendar_entries.revision+1",
    ).run(
      a,
      teamId,
      ensurePersonReference(db, teamId, p.userId, stamp),
      p.date,
      p.endDate,
      p.lane,
      p.title,
      stamp,
      author(),
      dead ? p.deletedAt || stamp : null,
      p.time ?? null,
      p.reminders?.length ? JSON.stringify(p.reminders) : null,
    );
    db.prepare("DELETE FROM calendar_entry_tags WHERE entry_id=?").run(a);
    for (const [i, t] of (p.tags || []).entries())
      db.prepare("INSERT INTO calendar_entry_tags VALUES(?,?,?,?)").run(
        a,
        t.id,
        i,
        Number(t.checked),
      );
    return;
  }
  if (e.entity === "tag") {
    if (dead) {
      db.prepare("DELETE FROM calendar_tags WHERE team_id=? AND id=?").run(
        teamId,
        a,
      );
      return;
    }
    db.prepare(
      "INSERT INTO calendar_tags VALUES(?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET name=excluded.name,color=excluded.color,kind=excluded.kind,revision=calendar_tags.revision+1",
    ).run(
      a,
      teamId,
      ensurePersonReference(db, teamId, p.userId, stamp),
      p.name,
      p.color,
      p.kind,
    );
    return;
  }
  if (e.entity === "rule") {
    if (dead) {
      db.prepare("DELETE FROM calendar_rules WHERE team_id=?").run(teamId);
      return;
    }
    db.prepare(
      "INSERT INTO calendar_rules VALUES(?,?,?,?,1) ON CONFLICT(team_id) DO UPDATE SET property_id=excluded.property_id,filter_values=excluded.filter_values,filter_mode=excluded.filter_mode,revision=calendar_rules.revision+1",
    ).run(teamId, p.propertyId, json(p.values), p.mode);
    return;
  }
  if (e.entity === "weekly") {
    if (dead)
      db.prepare(
        "DELETE FROM calendar_weekly_items WHERE team_id=? AND user_id=? AND week_start=? AND task_id=?",
      ).run(teamId, a, b, c);
    else {
      ensurePersonReference(db, teamId, a, stamp);
      // Without a shared importedAt the item keeps its local order.
      db.prepare(
        "INSERT INTO calendar_weekly_items VALUES(?,?,?,?,?,?) ON CONFLICT(team_id,user_id,week_start,task_id) DO UPDATE SET title=excluded.title,imported_at=COALESCE(?,calendar_weekly_items.imported_at)",
      ).run(
        teamId,
        a,
        b,
        c,
        p.title,
        p.importedAt ?? stamp,
        p.importedAt ?? null,
      );
    }
    return;
  }
  if (e.entity === "filter") {
    if (dead)
      db.prepare(
        "DELETE FROM saved_filters WHERE team_id=? AND id=? AND scope='team'",
      ).run(teamId, a);
    else
      db.prepare(
        "INSERT INTO saved_filters VALUES(?,?,'team',NULL,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,data=excluded.data,updated_at=excluded.updated_at",
      ).run(a, teamId, p.name, json(p.data), stamp);
    return;
  }
  throw new Error("Unsupported materialization " + e.entity);
}
export function materialize(db, teamId, entities, previous = {}, options = {}) {
  entities = applicationEntities(entities);
  previous = applicationEntities(previous);
  const retiredKeys = new Set(options.retiredKeys || []);
  const order = [
    "person",
    "team",
    "task",
    "tag",
    "formats",
    "sheetClone",
    "calendar",
    "cell",
    "document",
    "rule",
    "weekly",
    "filter",
  ];
  const changes = Object.entries(entities).filter(
    ([k, e]) =>
      !localPayloadEqual(e.entity, e.key, e.payload, previous[k]?.payload) ||
      e.deleted !== previous[k]?.deleted,
  );
  changes.sort(
    ([aKey, a], [bKey, b]) =>
      (retiredKeys.has(aKey)
        ? -100 - order.indexOf(a.entity)
        : a.deleted && !["task", "calendar"].includes(a.entity)
          ? 100 - order.indexOf(a.entity)
          : order.indexOf(a.entity)) -
      (retiredKeys.has(bKey)
        ? -100 - order.indexOf(b.entity)
        : b.deleted && !["task", "calendar"].includes(b.entity)
          ? 100 - order.indexOf(b.entity)
          : order.indexOf(b.entity)),
  );
  for (const [, e] of changes) materializeEntity(db, teamId, e, options);
  return changes.map(([key]) => key);
}
