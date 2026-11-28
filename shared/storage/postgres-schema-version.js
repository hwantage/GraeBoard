// Runtime manifest: kept separate from the Node-only migration loader for Workers.
export const POSTGRES_CHECKSUMS = Object.freeze({
  control: "4fd51af986baa021025c0be7a8bccbabfb57e6f756db81826aa53e5acaccf52a",
  team: "fa8f2cbdd8db268cc984ea3a516a67ec21b068482cccc665834dd380a2b9c2e3",
  site: "3d7c378b0c446e515e8f2615ce5f8e7321086e150433fe80801f7c0da37ab58d",
});

export function postgresLayout(scope, site = false) {
  if (!["control", "team"].includes(scope))
    throw new Error("Invalid PostgreSQL scope");
  return scope === "control" && site
    ? { schema: "graeboard_site", migrationScope: "site" }
    : { schema: "graeboard", migrationScope: scope };
}

export const SITE_KEY_CHECKSUM =
  "36ac6929900353521f57dda03ab45d11066ad869329d5efa4bcea251029974ad";
export const TEAM_MAINTENANCE_CHECKSUM =
  "ceb14347ad6c7a237694b61202f4384bc07aaf08e7c6998f0c325adc10228acc";
export const TEAM_SHEET_CLONE_CHECKSUM =
  "a1402e8af7795797b8e6ddfce63a3ee859b25bfd4f3ec9d31ae6daacb7bafd7a";
export const ACCESS_TOKEN_CHECKSUM =
  "93267cbac2c6ec29df185703716f1a557241b9a9309790ecd0a17e3436478bb1";
export const TEAM_CONFLICT_SUMMARIES_CHECKSUM =
  "d7dbacf2417e398ed118a1b433e29290ba63e33345746c94e558b13d8ab3f9d8";
export const TEAM_CONFLICT_BODIES_CHECKSUM =
  "a92da8dafcd96d7b4208853569c45417936c8e435df2a060a1231b0df0f0c440";
export function postgresHistoryVersion(
  rows,
  scope,
  {
    allowPreviousSite = false,
    allowPreviousTeam = false,
    allowPreviousControl = false,
  } = {},
) {
  const expected = [
    POSTGRES_CHECKSUMS[scope],
    ...(scope === "site" ? [SITE_KEY_CHECKSUM, ACCESS_TOKEN_CHECKSUM] : []),
    ...(scope === "team"
      ? [
          TEAM_MAINTENANCE_CHECKSUM,
          TEAM_SHEET_CLONE_CHECKSUM,
          TEAM_CONFLICT_SUMMARIES_CHECKSUM,
          TEAM_CONFLICT_BODIES_CHECKSUM,
        ]
      : []),
    ...(scope === "control" ? [ACCESS_TOKEN_CHECKSUM] : []),
  ];
  const allowPrevious =
    (allowPreviousSite && scope === "site") ||
    (allowPreviousTeam && scope === "team") ||
    (allowPreviousControl && scope === "control");
  const length =
    allowPrevious && rows.length >= 1 && rows.length < expected.length
      ? rows.length
      : expected.length;
  if (
    !POSTGRES_CHECKSUMS[scope] ||
    rows.length !== length ||
    rows.some(
      (row, index) =>
        row.scope !== scope ||
        Number(row.version) !== index + 1 ||
        row.checksum !== expected[index],
    )
  )
    throw new Error("PostgreSQL schema scope/version/checksum mismatch");
  return length;
}
