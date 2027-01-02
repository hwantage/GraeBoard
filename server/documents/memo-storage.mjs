import { copyMemoId } from "../../shared/documents/task-documents.js";

// Keep each row's year for retention and writes. Equal positions from
// previously separate lists sort deterministically on both sites.
export function teamMemoRows(db, teamId, visibility) {
  const rows = db
    .prepare(
      `SELECT year,id,title,position,version_id,has_content,revision,updated_at
     FROM annual_memos WHERE team_id=? ORDER BY position,year,id`,
    )
    .all(teamId);
  return visibility
    ? rows.filter(
        (row) =>
          !visibility.hidden("document", ["annual", String(row.year), row.id]),
      )
    : rows;
}

// Copy only metadata and immutable body references. The source and destination
// own independent rows, and later edits replace only the destination reference.
export function copySheetCloneMemos(
  db,
  { sheetCloneId, sourceId, teamId, actorId, visibility },
) {
  const rows = sourceId
    ? visibility.documents(
        db
          .prepare(
            "SELECT id,title,version_id,has_content,updated_at FROM sheet_clone_memos WHERE sheet_clone_id=? ORDER BY position,id",
          )
          .all(sourceId),
        ["sheetCloneMemo", sourceId],
      )
    : teamMemoRows(db, teamId, visibility);
  const ids = new Set();
  const insert = db.prepare(
    `INSERT INTO sheet_clone_memos(sheet_clone_id,id,title,position,version_id,has_content,revision,updated_at,actor_id)
    VALUES(?,?,?,?,?,?,0,?,?)`,
  );
  for (const [position, row] of rows.entries())
    insert.run(
      sheetCloneId,
      copyMemoId(ids, row.id),
      row.title,
      position,
      row.version_id,
      row.has_content,
      row.updated_at,
      actorId,
    );
}

// Bodies are materialized only for explicit JSON export, never for opening a sheet.
export function memoContents(db, { sheetCloneId, teamId, visibility }) {
  if (!sheetCloneId) {
    const body = db.prepare(
      "SELECT markdown FROM document_versions WHERE id=?",
    );
    return teamMemoRows(db, teamId, visibility).map(
      ({ id, title, version_id }) => ({
        id,
        title,
        markdown: body.get(version_id).markdown,
      }),
    );
  }
  return db
    .prepare(
      `SELECT m.id,m.title,v.markdown FROM sheet_clone_memos m
    JOIN document_versions v ON v.id=m.version_id WHERE m.sheet_clone_id=? ORDER BY m.position,m.id`,
    )
    .all(sheetCloneId);
}
