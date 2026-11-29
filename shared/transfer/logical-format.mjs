import {
  canonical,
  digest,
  isPrunedConflict,
  PRUNED_PROTOCOL,
  entityId,
  stateHash,
} from "../../server/sync/core/protocol.mjs";
import { validateSnapshot } from "../../server/sync/core/reducer.mjs";

// Stable ordering and a closed table allowlist are shared by offline transfer,
// complete backups and the Worker profile-switch workflow.
export const TEAM_TRANSFER_TABLES = [
  ["teams", "id"],
  ["team_sync_links", "team_id"],
  ["sync_entities", "entity,entity_key"],
  ["sync_outbox", "local_seq"],
  ["sync_receipts", "op_id"],
  ["sync_conflicts", "conflict_id"],
  ["sync_objects", "hash"],
  ["sync_person_refs", "person_id"],
  ["site_retention", "site_id,kind,entity_key,generation"],
  ["site_maintenance_jobs", "job_id"],
  ["site_entity_revisions", "entity,entity_key"],
  ["site_events", "cursor"],
  ["site_entities", "entity,entity_key"],
  ["site_audit", "id"],
  ["site_operations", "op_id"],
];
export function portableRow(row) {
  return Object.fromEntries(
    Object.entries(row)
      .filter(
        ([key, value]) =>
          !(
            key === "body_state" &&
            value === "full" &&
            Object.hasOwn(row, "conflict_id")
          ),
      )
      .map(([key, value]) => {
        if (value instanceof Uint8Array)
          return [key, { $bytes: Buffer.from(value).toString("base64") }];
        if (typeof value === "bigint") {
          const n = Number(value);
          if (!Number.isSafeInteger(n))
            throw new Error("Unsafe database integer");
          return [key, n];
        }
        // pg returns bigint columns as strings. Normalize only known numeric fields.
        if (
          (["local_seq", "cursor", "revision", "lease_until"].includes(key) ||
            (key === "generation" && row.repo_id !== undefined)) &&
          typeof value === "string" &&
          /^\d+$/.test(value)
        ) {
          const n = Number(value);
          if (Number.isSafeInteger(n)) return [key, n];
        }
        return [key, value];
      }),
  );
}
export const databaseRow = (row) =>
  Object.fromEntries(
    Object.entries(row).map(([k, v]) => [
      k,
      v &&
      typeof v === "object" &&
      Object.keys(v).length === 1 &&
      typeof v.$bytes === "string"
        ? Buffer.from(v.$bytes, "base64")
        : v,
    ]),
  );
export const portableHash = (value) => digest(canonical(value));
// Version 2 carries sheet clones under their SheetClone names (sync protocol
// 3/4, SQLite v34, PostgreSQL team v3). A version 1 bundle keeps the earlier
// names: it is restored with the release that wrote it into an isolated
// database, which the one-time SheetClone cutover tool then converts.
export const TRANSFER_VERSION = 3;
const pruningTeam = (tables) =>
  tables.sync_entities.some(
    (row) =>
      row.entity === "protocol" &&
      row.entity_key === "[]" &&
      !Number(row.deleted) &&
      JSON.parse(row.payload).version === PRUNED_PROTOCOL,
  );
export function transferState(tables) {
  const state = { entities: {}, receipts: {}, conflicts: {} };
  for (const row of tables.sync_entities) {
    const key = JSON.parse(row.entity_key);
    state.entities[entityId(row.entity, key)] = {
      entity: row.entity,
      key,
      generation: row.generation,
      version: row.version,
      payload: JSON.parse(row.payload),
      deleted: !!row.deleted,
    };
  }
  for (const row of tables.sync_receipts)
    state.receipts[row.op_id] = JSON.parse(row.receipt);
  for (const row of tables.sync_conflicts)
    state.conflicts[row.conflict_id] = JSON.parse(row.payload);
  return state;
}

function verifyConflictBodies(payload, version) {
  const tables = payload.tables;
  const pruning = pruningTeam(tables);
  if (pruning !== (version === TRANSFER_VERSION))
    throw new Error("Conflict transfer protocol mismatch");
  if (!pruning) {
    if (
      tables.sync_conflicts.some(
        (row) =>
          row.body_state === "pruned" ||
          isPrunedConflict(JSON.parse(row.payload)),
      )
    )
      throw new Error("Conflict marker requires transfer version 3");
    return;
  }
  const link = tables.team_sync_links[0];
  if (!link?.repo_id) throw new Error("Missing protocol 6 transfer link");
  const state = transferState(tables);
  if (
    Object.keys(state.entities).length !== tables.sync_entities.length ||
    Object.keys(state.conflicts).length !== tables.sync_conflicts.length ||
    Object.keys(state.receipts).length !== tables.sync_receipts.length
  )
    throw new Error("Duplicate transfer identity");
  for (const row of tables.sync_receipts) {
    const receipt = state.receipts[row.op_id];
    if (
      row.result !== receipt.result ||
      row.payload_hash !== receipt.payloadHash
    )
      throw new Error("Invalid transfer receipt columns");
  }
  for (const row of tables.sync_conflicts) {
    const conflict = state.conflicts[row.conflict_id];
    if (
      row.op_id !== conflict.opId ||
      row.resolution !== conflict.resolution ||
      (row.body_state ?? "full") !==
        (isPrunedConflict(conflict) ? "pruned" : "full")
    )
      throw new Error("Invalid transfer conflict marker or columns");
  }
  validateSnapshot(state, { teamId: payload.teamId, repoId: link.repo_id });
  if (link.canonical_hash && stateHash(state) !== link.canonical_hash)
    throw new Error("Conflict transfer state hash mismatch");
}
export function sealTransfer(payload) {
  return {
    format: "graeboard-team-transfer",
    version: pruningTeam(payload.tables) ? TRANSFER_VERSION : 2,
    payload,
    hash: portableHash(payload),
  };
}
export function verifyTransfer(bundle) {
  if (bundle?.format === "graeboard-team-transfer" && bundle.version === 1)
    throw new Error(
      "Logical transfer version 1 predates SheetClone: restore it with the release that wrote it into an isolated database, then convert that database with the SheetClone cutover tool (npm run cutover:sheet-clone)",
    );
  if (
    bundle?.format !== "graeboard-team-transfer" ||
    ![2, TRANSFER_VERSION].includes(bundle.version) ||
    portableHash(bundle.payload) !== bundle.hash
  )
    throw new Error("Logical transfer checksum or version mismatch");
  const p = bundle.payload;
  if (
    typeof p.teamId !== "string" ||
    !p.tables ||
    Object.keys(p.tables).some(
      (name) => !TEAM_TRANSFER_TABLES.some(([table]) => table === name),
    )
  )
    throw new Error("Invalid logical transfer tables");
  for (const [table] of TEAM_TRANSFER_TABLES) {
    if (!Array.isArray(p.tables[table]))
      throw new Error("Missing logical table " + table);
    for (const row of p.tables[table]) {
      if (Object.keys(row).some((key) => !/^[_a-z]+$/.test(key)))
        throw new Error("Invalid logical column");
      if (table === "teams" ? row.id !== p.teamId : row.team_id !== p.teamId)
        throw new Error("Foreign team in logical transfer");
    }
  }
  if (p.tables.teams.length !== 1 || p.tables.team_sync_links.length > 1)
    throw new Error("Invalid team transfer identity");
  verifyConflictBodies(p, bundle.version);
  return p;
}
