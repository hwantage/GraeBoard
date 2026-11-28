import { diffChars } from "diff";
import { resolveSyncConflict } from "./sync-operation-cache.mjs";
import { forkRecordMap } from "../../../shared/sync/record-map.mjs";
import {
  canonical,
  digest,
  equal,
  payloadEqual,
  normalizedPayload,
  entityId,
  validateOperation,
  validateEntityPayload,
  protocolVersion,
  supportedVersion,
  PROTOCOL,
  ROW_PROTOCOL,
  PRUNED_PROTOCOL,
  prunedConflict,
  isPrunedConflict,
  usesCloneRows,
  SPLIT_PROTOCOL,
} from "./protocol.mjs";

// Reducer 3 keeps protocol 1's difference budget and reducer 4 protocol 2's.
function edits(base, value, reducer = PROTOCOL) {
  const chunks = diffChars(base, value, {
    maxEditLength: SHEET_CLONE_RECORDS.includes(reducer) ? 2000 : 20000,
  }); // deterministic work budget, never wall-clock timeout
  if (!chunks) return null;
  let offset = 0,
    pending = null;
  const changes = [];
  for (const chunk of chunks) {
    if (!chunk.added && !chunk.removed) {
      if (pending) changes.push(pending);
      pending = null;
      offset += chunk.value.length;
    } else {
      pending ||= { start: offset, end: offset, text: "" };
      if (chunk.removed) {
        offset += chunk.value.length;
        pending.end = offset;
      } else pending.text += chunk.value;
    }
  }
  if (pending) changes.push(pending);
  return changes;
}
export function mergeMarkdown(base, current, desired, reducer = PROTOCOL) {
  if (!supportedVersion(reducer))
    throw new Error("Unsupported reducer version");
  if (current === desired || desired === base) return current;
  if (current === base) return desired;
  const a = edits(base, current, reducer),
    b = edits(base, desired, reducer);
  if (!a || !b) return null;
  const result = [...a];
  for (const edit of b) {
    let duplicate = false;
    for (const other of a) {
      if (equal(edit, other)) {
        duplicate = true;
        break;
      }
      if (
        edit.start === other.start ||
        Math.max(edit.start, other.start) < Math.min(edit.end, other.end) ||
        (edit.start > other.start && edit.start < other.end) ||
        (other.start > edit.start && other.start < edit.end)
      )
        return null;
    }
    if (!duplicate) result.push(edit);
  }
  result.sort((x, y) => x.start - y.start || x.end - y.end);
  let text = "",
    offset = 0;
  for (const edit of result) {
    text += base.slice(offset, edit.start) + edit.text;
    offset = edit.end;
  }
  return text + base.slice(offset);
}
// The protocols that keep a sheet clone's rows as their own records.
const SHEET_CLONE_RECORDS = [SPLIT_PROTOCOL, ROW_PROTOCOL, PRUNED_PROTOCOL];
// Protocol 5 row cells and format assignments: different keys merge, the same
// key changed on both sides does not.
function mergeSheetCloneCells(base, current, desired) {
  const result = { ...current };
  for (const key of new Set([
    ...Object.keys(base || {}),
    ...Object.keys(desired || {}),
  ])) {
    const before = base?.[key],
      value = current?.[key],
      next = desired?.[key];
    if (equal(value, next) || equal(next, before)) continue;
    if (!equal(value, before)) return null;
    if (next === undefined) delete result[key];
    else result[key] = next;
  }
  return result;
}
function mergeSheetCloneTask(base, current, desired) {
  const result = { ...current };
  for (const key of new Set([
    ...Object.keys(base || {}),
    ...Object.keys(desired || {}),
  ])) {
    const before = base?.[key],
      value = current?.[key],
      next = desired?.[key];
    if (equal(value, next) || equal(next, before)) continue;
    if (equal(value, before)) {
      if (next === undefined) delete result[key];
      else result[key] = next;
    } else if (
      key === "updatedAt" &&
      [before, value, next].every((item) => typeof item === "string")
    ) {
      result[key] = value > next ? value : next;
    } else return null;
  }
  return result;
}
export function validateSnapshot(state, identity) {
  const plain = (value) =>
    value && Object.getPrototypeOf(value) === Object.prototype;
  const token = (value) =>
    typeof value === "string" && value.length > 0 && value.length <= 512;
  if (
    !plain(state) ||
    !plain(state.entities) ||
    !plain(state.receipts) ||
    !plain(state.conflicts) ||
    Object.keys(state).some(
      (key) => !["entities", "receipts", "conflicts"].includes(key),
    )
  )
    throw new Error("Invalid canonical snapshot");
  if (!supportedVersion(protocolVersion(state)))
    throw new Error("Unsupported canonical protocol");
  for (const [key, record] of Object.entries(state.entities)) {
    if (
      key !== entityId(record.entity, record.key) ||
      !token(record.generation) ||
      !token(record.version) ||
      typeof record.deleted !== "boolean"
    )
      throw new Error("Invalid canonical record");
    validateEntityPayload(
      record.entity,
      record.key,
      record.payload,
      identity.teamId,
      protocolVersion(state),
    );
  }
  for (const [id, conflict] of Object.entries(state.conflicts)) {
    if (isPrunedConflict(conflict)) {
      if (
        protocolVersion(state) !== PRUNED_PROTOCOL ||
        !token(id) ||
        !token(conflict.resolution) ||
        !equal(conflict, prunedConflict(id, conflict.resolution, identity)) ||
        !["conflict", "dependency-blocked"].includes(
          state.receipts[id]?.result,
        ) ||
        !["applied", "noop"].includes(
          state.receipts[conflict.resolution]?.result,
        )
      )
        throw new Error("Invalid pruned conflict or resolution receipt");
      continue;
    }
    if (
      protocolVersion(state) === PRUNED_PROTOCOL &&
      (conflict?.resolution !== null || state.receipts[id]?.conflictId !== id)
    )
      throw new Error("Invalid open conflict or original receipt");
    // A conflict settled under protocol 1 or 2 stays in C as it was recorded,
    // like its receipt: immutable history whose operation hash the receipt
    // binds. Its content is not read again, so it is checked as a record only.
    const archived =
      plain(conflict?.operation) &&
      !supportedVersion(
        conflict.operation.protocol,
        conflict.operation.reducer,
      );
    if (archived) {
      if (
        conflict.operation.teamId !== identity.teamId ||
        conflict.operation.repoId !== identity.repoId ||
        id !== conflict.operation.opId ||
        conflict.conflictId !== id ||
        conflict.opId !== id ||
        !plain(conflict.current) ||
        typeof conflict.reason !== "string" ||
        !token(conflict.resolution) ||
        !state.receipts[conflict.resolution]
      )
        throw new Error("Invalid archived conflict");
      continue;
    }
    validateOperation(conflict.operation, identity);
    if (
      id !== conflict.operation.opId ||
      conflict.conflictId !== id ||
      conflict.opId !== id ||
      !plain(conflict.current) ||
      typeof conflict.reason !== "string" ||
      (conflict.resolution !== null && !token(conflict.resolution))
    )
      throw new Error("Invalid conflict identity");
    for (const [key, record] of Object.entries(conflict.current)) {
      if (record === null) continue;
      if (
        !plain(record) ||
        key !== entityId(record.entity, record.key) ||
        !token(record.generation) ||
        !token(record.version) ||
        typeof record.deleted !== "boolean"
      )
        throw new Error("Invalid conflict base record");
      validateEntityPayload(
        record.entity,
        record.key,
        record.payload,
        identity.teamId,
        conflict.operation.protocol,
      );
    }
    if (conflict.resolution && !state.receipts[conflict.resolution])
      throw new Error("Missing conflict resolution receipt");
  }
  for (const [id, receipt] of Object.entries(state.receipts))
    if (
      id !== receipt.opId ||
      !["applied", "noop", "conflict", "dependency-blocked"].includes(
        receipt.result,
      ) ||
      !/^[a-f0-9]{64}$/.test(receipt.payloadHash) ||
      !plain(receipt.outputTokens) ||
      !Object.values(receipt.outputTokens).every(token) ||
      (["conflict", "dependency-blocked"].includes(receipt.result)
        ? receipt.conflictId !== id ||
          !state.conflicts[id] ||
          (!isPrunedConflict(state.conflicts[id]) &&
            digest(state.conflicts[id].operation) !== receipt.payloadHash)
        : receipt.conflictId !== null)
    )
      throw new Error("Invalid receipt");
  const reason = validateState(state.entities);
  if (reason) throw new Error(reason);
  return state;
}

function validateState(entities) {
  const alive = (entity, key) => !!entities[entityId(entity, key)];
  const unique = new Set();
  for (const e of Object.values(entities)) {
    if (e.entity === "protocol" && e.deleted) return "Deleted protocol marker";
    if (e.deleted) continue;
    const p = e.payload;
    if (e.entity === "cell" && !alive("task", [e.key[0]]))
      return "Missing parent task";
    if (
      ["sheetCloneTask", "sheetCloneFormat", "sheetCloneRule"].includes(
        e.entity,
      ) &&
      !entities[entityId("sheetClone", [e.key[0]])]
    )
      return "Missing parent sheetClone";
    // Protocol 5: a copy names its rows' formatting records.
    if (e.entity === "sheetClone" && p.formats)
      for (const format of new Set(Object.values(p.formats))) {
        const record =
          entities[entityId("sheetCloneFormat", [e.key[0], format])];
        if (!record || record.deleted) return "Missing sheetClone format";
      }
    // ...and a format names its rule records.
    if (e.entity === "sheetCloneFormat" && Array.isArray(p.rules))
      for (const rule of new Set(p.rules)) {
        const record = entities[entityId("sheetCloneRule", [e.key[0], rule])];
        if (!record || record.deleted) return "Missing sheetClone rule";
      }
    if (
      e.entity === "sheetCloneCell" &&
      !entities[entityId("sheetCloneTask", e.key.slice(0, 2))]
    )
      return "Missing parent sheetClone task";
    if (e.entity === "protocol" && e.deleted) return "Deleted protocol marker";
    if (e.entity === "document") {
      const parent =
        e.key[0] === "task"
          ? "task"
          : e.key[0] === "calendar"
            ? "calendar"
            : e.key[0].startsWith("sheetClone")
              ? "sheetClone"
              : null;
      if (parent && !alive(parent, [e.key[1]])) return "Missing document owner";
      if (
        typeof p.markdown !== "string" ||
        Buffer.byteLength(p.markdown) > 256 * 1024
      )
        return "Invalid document body";
    }
    if (e.entity === "calendar") {
      if (p.date > p.endDate || !Number.isSafeInteger(p.lane) || p.lane < 0)
        return "Invalid calendar range";
      for (const tag of p.tags || []) {
        const t = entities[entityId("tag", [tag.id])];
        if (!t || t.deleted || t.payload.userId !== p.userId)
          return "Missing or foreign calendar tag";
      }
    }
    if (["tag", "filter", "sheetClone"].includes(e.entity)) {
      const name =
        e.entity === "tag"
          ? p.name.replace(/[A-Z]/g, (x) => x.toLowerCase())
          : p.name.normalize("NFC");
      const key = canonical([e.entity, p.userId || null, name]);
      if (unique.has(key)) return "Duplicate name";
      unique.add(key);
    }
  }
  return null;
}
export function reduce(
  state,
  op,
  identity = { teamId: op.teamId, repoId: op.repoId },
  context = null,
  // A caller that already serialized op passes canonical(op) and its digest.
  { serialized, hash } = {},
) {
  validateOperation(op, identity, state, {
    serialized,
    onSerialized: (text) => (serialized = text),
  });
  const payloadHash = hash ?? digest(serialized),
    existing = state.receipts[op.opId];
  if (existing) {
    if (existing.payloadHash !== payloadHash)
      throw new Error("Immutable opId payload mismatch");
    return { state, receipt: existing, duplicate: true };
  }
  for (const id of op.dependsOn)
    if (!state.receipts[id]) throw new Error("Unordered dependency");
  let reason = op.dependsOn.some(
    (id) => !["applied", "noop"].includes(state.receipts[id].result),
  )
    ? "Failed dependency"
    : null;
  const entities = context ? context.entities : { ...state.entities },
    outputs = {},
    undo = new Map();
  let changed = false;
  const remember = (key) => {
    if (!undo.has(key)) undo.set(key, entities[key]);
  };
  for (const change of op.changes)
    remember(entityId(change.entity, change.key));
  // Another published resolution can win the entire frontier while ours is queued.
  const alreadyResolved =
    op.protocol === PRUNED_PROTOCOL &&
    op.resolves?.some((id) => !!state.conflicts[id]?.resolution);
  if (!reason && !alreadyResolved)
    for (const c of op.changes) {
      const key = entityId(c.entity, c.key),
        current = entities[key];
      let payload = current?.payload,
        deleted = false,
        generation = current?.generation || c.generation;
      const parent =
        c.entity === "cell"
          ? entities[entityId("task", [c.key[0]])]
          : c.entity === "document" && ["task", "calendar"].includes(c.key[0])
            ? entities[entityId(c.key[0], [c.key[1]])]
            : (SHEET_CLONE_RECORDS.includes(op.protocol) &&
                  c.entity === "sheetCloneTask") ||
                ["sheetCloneFormat", "sheetCloneRule"].includes(c.entity)
              ? entities[entityId("sheetClone", [c.key[0]])]
              : op.protocol === SPLIT_PROTOCOL && c.entity === "sheetCloneCell"
                ? entities[entityId("sheetCloneTask", c.key.slice(0, 2))]
                : null;
      if (
        (parent?.deleted ||
          (op.protocol === SPLIT_PROTOCOL &&
            c.entity === "sheetCloneCell" &&
            entities[entityId("sheetClone", [c.key[0]])]?.deleted)) &&
        c.action !== "delete"
      ) {
        reason = "Parent task deleted";
        break;
      }
      if (c.action === "create") {
        if (current) {
          if (
            !current.deleted &&
            current.generation === c.generation &&
            equal(current.payload, c.desired)
          ) {
            outputs[key] = current.version;
            continue;
          }
          reason = "Entity already exists";
          break;
        }
        payload = c.desired;
      } else if (c.action === "restore") {
        let baseVersion = c.baseVersion;
        for (const dependency of op.dependsOn)
          if (baseVersion?.startsWith(dependency + ":"))
            baseVersion =
              state.receipts[dependency]?.outputTokens?.[key] || baseVersion;
        if (!current?.deleted || current.version !== baseVersion) {
          reason = "Restore base changed";
          break;
        }
        generation = c.generation;
        payload = c.desired;
      } else {
        if (!current || current.generation !== c.generation) {
          reason = "Entity generation changed";
          break;
        }
        if (c.action === "delete") {
          if (current.deleted) {
            outputs[key] = current.version;
            continue;
          }
          if (!payloadEqual(c.entity, current.payload, c.base)) {
            reason = "Delete conflicts with edit";
            break;
          }
          deleted = true;
        } else {
          if (current.deleted) {
            reason = "Entity deleted";
            break;
          }
          payload = { ...current.payload };
          // 사본 data는 평문·공유 사전 형태를 내용으로 비교한다. 과거 평문 이벤트의
          // 재생 결과는 바뀌지 않는다.
          const normalized = normalizedPayload(c.entity, current.payload),
            normalizedBase = normalizedPayload(c.entity, c.base),
            normalizedDesired = normalizedPayload(c.entity, c.desired);
          for (const field of c.fields) {
            const base = normalizedBase?.[field],
              desired = normalizedDesired?.[field],
              value = normalized?.[field];
            // The same object on both sides (successive edits of one copy
            // share it) needs one comparison with the desired value, not two.
            if (
              value === base
                ? equal(desired, base)
                : equal(value, desired) || equal(desired, base)
            )
              continue;
            if (equal(value, base)) {
              if (c.desired?.[field] !== undefined)
                payload[field] = c.desired[field];
              else delete payload[field];
              continue;
            }
            if (
              field === "markdown" &&
              [base, value, desired].every((x) => typeof x === "string")
            ) {
              const merged = mergeMarkdown(base, value, desired, op.reducer);
              if (merged !== null) {
                payload[field] = merged;
                continue;
              }
            }
            // Protocol 5: cells of a row and format assignments of a copy
            // merge key by key.
            if (
              usesCloneRows(op.reducer) &&
              ((c.entity === "sheetCloneTask" && field === "cells") ||
                (c.entity === "sheetClone" && field === "formats"))
            ) {
              const merged = mergeSheetCloneCells(base, value, desired);
              if (merged !== null) {
                payload[field] = merged;
                continue;
              }
            }
            if (
              SHEET_CLONE_RECORDS.includes(op.reducer) &&
              c.entity === "sheetCloneTask" &&
              field === "data"
            ) {
              const merged = mergeSheetCloneTask(base, value, desired);
              if (merged !== null) {
                payload[field] = merged;
                continue;
              }
            }
            reason = "Concurrent field change";
            break;
          }
          if (reason) break;
        }
      }
      const version = op.opId + ":" + op.changes.indexOf(c);
      if (
        !current ||
        deleted !== !!current.deleted ||
        !equal(payload, current.payload) ||
        generation !== current.generation
      ) {
        entities[key] = {
          entity: c.entity,
          key: c.key,
          generation,
          version,
          payload,
          deleted,
        };
        changed = true;
        outputs[key] = version;
      } else outputs[key] = current.version;
      if (["task", "calendar"].includes(c.entity) && c.action === "restore")
        for (const [childId, child] of Object.entries(entities))
          if (
            (c.entity === "task" &&
              child.entity === "cell" &&
              child.key[0] === c.key[0]) ||
            (child.entity === "document" &&
              child.key[0] === c.entity &&
              child.key[1] === c.key[0])
          ) {
            remember(childId);
            entities[childId] = { ...child, generation: version, version };
          }
    }
  reason ||= context
    ? validateIncrement(entities, undo, context)
    : validateState(entities);
  if (reason && context)
    for (const [key, previous] of undo) {
      if (previous) entities[key] = previous;
      else delete entities[key];
    }
  const result = reason
    ? reason === "Failed dependency"
      ? "dependency-blocked"
      : "conflict"
    : changed
      ? "applied"
      : "noop";
  const conflictId = reason ? op.opId : null;
  const receipt = {
    opId: op.opId,
    payloadHash,
    result,
    conflictId,
    outputTokens: reason ? {} : outputs,
  };
  const conflicts = context ? state.conflicts : { ...state.conflicts };
  if (reason)
    conflicts[op.opId] = {
      conflictId: op.opId,
      opId: op.opId,
      operation: op,
      reason,
      current: Object.fromEntries(
        op.changes.map((c) => {
          const k = entityId(c.entity, c.key);
          return [k, (context ? undo.get(k) : state.entities[k]) || null];
        }),
      ),
      resolution: null,
    };
  else if (op.resolves && !alreadyResolved)
    for (const id of op.resolves)
      if (conflicts[id])
        conflicts[id] =
          op.protocol === PRUNED_PROTOCOL
            ? prunedConflict(id, op.opId, identity)
            : resolveSyncConflict(conflicts[id], op.opId);
  const receipts = context ? state.receipts : { ...state.receipts };
  receipts[op.opId] = receipt;
  return {
    state: {
      entities: reason ? state.entities : entities,
      receipts,
      conflicts,
    },
    receipt,
  };
}
export const uniqueName = (record) => {
  if (
    !record ||
    record.deleted ||
    !["tag", "filter", "sheetClone"].includes(record.entity)
  )
    return null;
  const p = record.payload,
    name =
      record.entity === "tag"
        ? p.name.replace(/[A-Z]/g, (c) => c.toLowerCase())
        : p.name.normalize("NFC");
  return canonical([record.entity, p.userId || null, name]);
};
function validationContext(entities) {
  const names = new Map(),
    tagUsers = new Map();
  for (const [id, record] of Object.entries(entities)) {
    const name = uniqueName(record);
    if (name) names.set(name, id);
    if (record.entity === "calendar" && !record.deleted)
      for (const tag of record.payload.tags || []) {
        if (!tagUsers.has(tag.id)) tagUsers.set(tag.id, new Set());
        tagUsers.get(tag.id).add(id);
      }
  }
  return { entities, names, tagUsers };
}
function validateIncrement(entities, undo, context) {
  const touched = new Set(undo.keys());
  for (const id of undo.keys()) {
    const record = entities[id];
    if (record?.entity === "tag")
      for (const user of context.tagUsers.get(record.key[0]) || [])
        touched.add(user);
  }
  for (const id of touched) {
    const e = entities[id];
    // Protocol 5: format and rule records are named by their content and are
    // removed only with their copy. The copy that names a format, or the
    // format that names a rule, may be untouched by this command, so its own
    // check below would not see the record go.
    if (
      e?.deleted &&
      ["sheetCloneFormat", "sheetCloneRule"].includes(e.entity) &&
      entities[entityId("sheetClone", [e.key[0]])]?.deleted === false
    )
      return e.entity === "sheetCloneFormat"
        ? "Missing sheetClone format"
        : "Missing sheetClone rule";
    if (!e || e.deleted) continue;
    const p = e.payload;
    if (e.entity === "cell" && !entities[entityId("task", [e.key[0]])])
      return "Missing parent task";
    if (
      ["sheetCloneTask", "sheetCloneFormat", "sheetCloneRule"].includes(
        e.entity,
      ) &&
      !entities[entityId("sheetClone", [e.key[0]])]
    )
      return "Missing parent sheetClone";
    // Protocol 5: a copy names its rows' formatting records.
    if (e.entity === "sheetClone" && p.formats)
      for (const format of new Set(Object.values(p.formats))) {
        const record =
          entities[entityId("sheetCloneFormat", [e.key[0], format])];
        if (!record || record.deleted) return "Missing sheetClone format";
      }
    // ...and a format names its rule records.
    if (e.entity === "sheetCloneFormat" && Array.isArray(p.rules))
      for (const rule of new Set(p.rules)) {
        const record = entities[entityId("sheetCloneRule", [e.key[0], rule])];
        if (!record || record.deleted) return "Missing sheetClone rule";
      }
    if (
      e.entity === "sheetCloneCell" &&
      !entities[entityId("sheetCloneTask", e.key.slice(0, 2))]
    )
      return "Missing parent sheetClone task";
    if (e.entity === "protocol" && e.deleted) return "Deleted protocol marker";
    if (e.entity === "document") {
      const parent =
        e.key[0] === "task"
          ? "task"
          : e.key[0] === "calendar"
            ? "calendar"
            : e.key[0].startsWith("sheetClone")
              ? "sheetClone"
              : null;
      if (parent && !entities[entityId(parent, [e.key[1]])])
        return "Missing document owner";
      if (
        typeof p.markdown !== "string" ||
        Buffer.byteLength(p.markdown) > 256 * 1024
      )
        return "Invalid document body";
    }
    if (e.entity === "calendar") {
      if (p.date > p.endDate || !Number.isSafeInteger(p.lane) || p.lane < 0)
        return "Invalid calendar range";
      for (const tag of p.tags || []) {
        const target = entities[entityId("tag", [tag.id])];
        if (!target || target.deleted || target.payload.userId !== p.userId)
          return "Missing or foreign calendar tag";
      }
    }
  }
  const names = new Map(context.names);
  for (const [id, old] of undo) {
    const name = uniqueName(old);
    if (name && names.get(name) === id) names.delete(name);
  }
  for (const id of undo.keys()) {
    const name = uniqueName(entities[id]);
    if (name) {
      if (names.has(name) && names.get(name) !== id) return "Duplicate name";
      names.set(name, id);
    }
  }
  context.names = names;
  for (const [id, old] of undo) {
    if (old?.entity === "calendar")
      for (const tag of old.payload.tags || [])
        context.tagUsers.get(tag.id)?.delete(id);
    const next = entities[id];
    if (next?.entity === "calendar" && !next.deleted)
      for (const tag of next.payload.tags || []) {
        if (!context.tagUsers.has(tag.id))
          context.tagUsers.set(tag.id, new Set());
        context.tagUsers.get(tag.id).add(id);
      }
  }
  return null;
}

// One working copy for an ordered replay. Each command retains atomic rollback,
// receipts and conflicts; only the temporary projection mutates. This avoids
// copying and validating hundreds of thousands of unrelated cells per keystroke.
export function reduceMany(state, operations, identity, options = {}) {
  let result = {
    entities: { ...state.entities },
    receipts: options.persistentReceipts
      ? forkRecordMap(state.receipts)
      : { ...state.receipts },
    conflicts: { ...state.conflicts },
  };
  const context = validationContext(result.entities);
  for (const op of operations)
    result = reduce(
      result,
      op,
      identity || { teamId: op.teamId, repoId: op.repoId },
      context,
    ).state;
  return result;
}
export function project(state, pending) {
  // Projection consumers read shared immutable records; an empty P needs no
  // entity/receipt/conflict map copies or validation index.
  if (!pending.length) return { entities: state.entities, held: [] };
  const projected = reduceMany(state, pending);
  const held = pending
    .filter(
      (op) => !["applied", "noop"].includes(projected.receipts[op.opId].result),
    )
    .map((op) => op.opId);
  return {
    entities: projected.entities,
    held,
    // The conflict reason each held operation would be archived with; only
    // a non-empty P can hold one.
    reasons: Object.fromEntries(
      held.map((id) => [id, projected.conflicts[id]?.reason ?? null]),
    ),
  };
}
