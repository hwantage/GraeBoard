import { forwardRef } from "react";
import {
  teamMemoId,
  teamMemoOwner,
} from "../../shared/documents/document-routes.js";
import DocumentPanel, {
  type DocumentPanelHandle,
  type DocumentPanelProps,
} from "./DocumentPanel";

type MemoOwner = { teamId: string; sheetCloneId?: string };
export function annualMemoPath({ teamId, sheetCloneId }: MemoOwner) {
  return sheetCloneId
    ? `/sheet-clones/${sheetCloneId}/memos`
    : `/teams/${teamId}/memos`;
}
export function memoLink({ teamId, sheetCloneId }: MemoOwner, key: string) {
  if (sheetCloneId)
    return { kind: "sheet-clone-memo", sheetCloneId, id: key } as const;
  const { year, documentId } = teamMemoOwner(key);
  return { kind: "memo", teamId, year, id: documentId } as const;
}
// A memo's unsaved draft, shared by its card, browser tab and link page.
export function annualMemoDraftKey({
  userId,
  teamId,
  sheetCloneId,
  documentId,
}: MemoOwner & { userId: string; documentId: string }) {
  // Original list IDs already contain the stored year, as existing drafts do.
  return `weekly-plan:memo:${userId}:${teamId}:${sheetCloneId ? sheetCloneId + ":" : ""}${documentId}`;
}
type Props = {
  teamId: string;
  year: number;
  sheetCloneId?: string;
  userId: string;
} & Omit<DocumentPanelProps, "path" | "draftKey" | "documentLink" | "label">;
// The tail memos of an original or a copy, as cards under the annual table
// (AnnualMemoPanel) or as tabs in the document browser. Both share the list,
// drafts and links.
export default forwardRef<DocumentPanelHandle, Props>(
  function AnnualMemoDocumentPanel(
    { teamId, year, sheetCloneId, userId, ...props },
    ref,
  ) {
    return (
      <DocumentPanel
        {...props}
        ref={ref}
        label="연간 업무 메모"
        path={annualMemoPath({ teamId, sheetCloneId })}
        createDocumentId={
          sheetCloneId ? undefined : () => teamMemoId(year, crypto.randomUUID())
        }
        bodyPath={
          sheetCloneId
            ? undefined
            : (key) => {
                const owner = teamMemoOwner(key);
                return `/teams/${teamId}/years/${owner.year}/memos/${owner.documentId}`;
              }
        }
        draftKey={(documentId) =>
          annualMemoDraftKey({
            userId,
            teamId,
            sheetCloneId,
            documentId,
          })
        }
        documentLink={(id) => memoLink({ teamId, sheetCloneId }, id)}
      />
    );
  },
);
