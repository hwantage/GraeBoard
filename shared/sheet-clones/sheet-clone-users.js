import { propertiesFor } from "../domain.js";

// Task detail needs current roles for the picker but saved names for labels.
export function sheetCloneEditorUsers(teamUsers, saved) {
  const people = new Map(teamUsers.map((user) => [user.id, user]));
  for (const { id, name } of saved)
    people.set(id, { ...people.get(id), id, name });
  return [...people.values()];
}

export function sheetCloneMemberKeys(settings) {
  return new Set([
    "owner",
    "supporters",
    ...propertiesFor(settings, true)
      .filter((property) => property.kind === "member")
      .map((property) => property.id),
  ]);
}

// A partial row edit supplies just the member cells of the untouched rows.
// Neither the team's current roster nor its profiles belong to a snapshot.
export function sheetCloneUsers(
  { tasks, users, view, settings },
  otherRows = [],
) {
  const keys = sheetCloneMemberKeys(settings);
  const referenced = new Set();
  const remember = (value) => {
    for (const id of Array.isArray(value) ? value : [value])
      if (id) referenced.add(id);
  };
  for (const rows of [tasks, otherRows])
    for (const task of rows)
      for (const key of keys) remember(task.cells[key]?.value);
  for (const key of keys) remember(view.propertyFilters?.[key]);
  // Keep the saved name and order when callers append new candidates.
  return users
    .filter((user) => referenced.delete(user.id))
    .map(({ id, name }) => ({ id, name }));
}
