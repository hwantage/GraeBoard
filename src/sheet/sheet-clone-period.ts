import { viewSchema } from "../../shared/validation.js";
import type { View } from "../types";

// Hidden weeks and collapsed months also determine the selected date columns.
// Keep them with the window that gives the month indices their meaning.
export function splitSheetCloneView(view: View) {
  const {
    year,
    startMonth,
    fromMonth,
    toMonth,
    fromWeek,
    toWeek,
    hiddenWeeks,
    collapsedMonths,
    ...shared
  } = view;
  return {
    period: {
      year,
      startMonth,
      fromMonth,
      toMonth,
      fromWeek,
      toWeek,
      hiddenWeeks,
      collapsedMonths,
    },
    shared,
  };
}

function periodKey(userId: string, teamId: string, id: string) {
  return `weekly-plan:sheet-clone-period:${userId}:${teamId}:${id}`;
}

export function restoreSheetClonePeriod(
  userId: string,
  teamId: string,
  id: string,
  view: View,
): View {
  try {
    const raw = localStorage.getItem(periodKey(userId, teamId, id));
    if (raw) {
      const { shared } = splitSheetCloneView(view);
      const result = viewSchema.safeParse({ ...JSON.parse(raw), ...shared });
      if (result.success)
        return { ...view, ...splitSheetCloneView(result.data).period };
    }
  } catch {
    // Fall back to the copy's initial period if storage is unavailable.
  }
  return view;
}

export function rememberSheetClonePeriod(
  userId: string,
  teamId: string,
  id: string,
  period: ReturnType<typeof splitSheetCloneView>["period"],
) {
  try {
    localStorage.setItem(periodKey(userId, teamId, id), JSON.stringify(period));
  } catch {
    // The current tab can still change its period without storage.
  }
}
