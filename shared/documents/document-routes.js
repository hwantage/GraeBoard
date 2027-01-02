// A memo's UUID is unique within its stored year. Qualify it only in the
// team's combined list, leaving document URLs and sync keys intact.
export const teamMemoId = (year, id) => `${year}:${id}`;
export function teamMemoOwner(key) {
  const match = /^(\d{4}):([^:]+)$/.exec(key);
  return { year: Number(match?.[1]), documentId: match?.[2] || "" };
}

// HTTP path translation only. Authorization and storage belong to repositories.
export function documentRouteScope(path) {
  let m;
  if ((m = /^\/tasks\/([^/]+)\/(document|documents)(?:\/([^/]+))?$/.exec(path)))
    return {
      kind: "task",
      taskId: m[1],
      ...(m[2] === "document"
        ? { documentId: "main" }
        : m[3]
          ? { documentId: m[3] }
          : {}),
    };
  if (
    (m =
      /^\/sheet-clones\/([^/]+)\/tasks\/([^/]+)\/(document|documents)(?:\/([^/]+))?$/.exec(
        path,
      ))
  )
    return {
      kind: "sheetClone",
      sheetCloneId: m[1],
      taskId: m[2],
      ...(m[3] === "document"
        ? { documentId: "main" }
        : m[4]
          ? { documentId: m[4] }
          : {}),
    };
  if (
    (m = /^\/teams\/([^/]+)\/years\/([^/]+)\/memos(?:\/([^/]+))?$/.exec(path))
  )
    return {
      kind: "annual",
      teamId: m[1],
      year: Number(m[2]),
      ...(m[3] ? { documentId: m[3] } : {}),
    };
  if ((m = /^\/teams\/([^/]+)\/memos(?:\/([^/]+))?$/.exec(path)))
    return {
      kind: "annual",
      teamId: m[1],
      allYears: true,
      ...(m[2] === "reorder"
        ? { documentId: m[2] }
        : m[2]
          ? teamMemoOwner(m[2])
          : {}),
    };
  if ((m = /^\/sheet-clones\/([^/]+)\/memos(?:\/([^/]+))?$/.exec(path)))
    return {
      kind: "sheetCloneMemo",
      sheetCloneId: m[1],
      ...(m[2] ? { documentId: m[2] } : {}),
    };
  if ((m = /^\/calendar\/entries\/([^/]+)\/document$/.exec(path)))
    return { kind: "calendar", entryId: m[1], documentId: "main" };
  return null;
}
