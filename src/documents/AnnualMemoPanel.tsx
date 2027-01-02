import {
  forwardRef,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ChevronDown, ChevronUp, FileText, X } from "lucide-react";
import DocumentFullPageButton from "./DocumentFullPageButton";
import DocumentFullWidthButton from "./DocumentFullWidthButton";
import CopyEmojiButton from "./CopyEmojiButton";
import { useDocumentFullPage } from "./useDocumentFullPage";
import { Button } from "../ui/Button";
import type { DocumentPanelHandle } from "./DocumentPanel";
import AnnualMemoDocumentPanel, { memoLink } from "./AnnualMemoDocumentPanel";

// The open accordion is a panel pinned under the table. A height the user
// sets is kept per user and sheet; otherwise CSS gives it about a memo card's
// height. Either way the table keeps its header and a few rows (styles in
// task-document.css use the same limits).
const MIN_HEIGHT = 200;
const TABLE_ROOM = 120;
const panelLimit = (grid: HTMLElement) =>
  Math.max(MIN_HEIGHT, grid.clientHeight - TABLE_ROOM);

export default forwardRef<
  DocumentPanelHandle,
  {
    teamId: string;
    year: number;
    userId: string;
    readOnly: boolean;
    sheetCloneId?: string;
    initialDocumentId?: string;
    onDocumentSelected?: (id: string) => void;
    browserTitleFallback?: string;
    onClose?: () => void;
  }
>(function AnnualMemoPanel(
  {
    teamId,
    year,
    userId,
    readOnly,
    sheetCloneId,
    initialDocumentId,
    onDocumentSelected,
    browserTitleFallback,
    onClose,
  },
  ref,
) {
  const panelKey = (name: string, owner = sheetCloneId || "original") =>
    `weekly-plan:memo-${name}:${userId}:${teamId}:${owner}`;
  const preference = (name: string) =>
    localStorage.getItem(panelKey(name)) ??
    (!sheetCloneId ? localStorage.getItem(panelKey(name, String(year))) : null);
  // Carry over an existing per-year choice before navigation remounts the grid.
  useLayoutEffect(() => {
    if (sheetCloneId || onClose) return;
    try {
      for (const name of ["open", "height"]) {
        if (localStorage.getItem(panelKey(name)) !== null) continue;
        const legacy = localStorage.getItem(panelKey(name, String(year)));
        if (legacy !== null) localStorage.setItem(panelKey(name), legacy);
      }
    } catch {
      // The accordion still works when storage is unavailable.
    }
  }, [userId, teamId, sheetCloneId, year, onClose]);
  const [opened, setOpened] = useState(() => {
    if (onClose) return true;
    try {
      return preference("open") === "true";
    } catch {
      return false;
    }
  });
  const [height, setHeight] = useState<number | null>(() => {
    try {
      const saved = Number(preference("height"));
      return saved >= MIN_HEIGHT ? saved : null;
    } catch {
      return null;
    }
  });
  const currentHeight = useRef(height);
  // The rendered height and its limit, for the separator's value only.
  const [measured, setMeasured] = useState({ height: 0, max: MIN_HEIGHT });
  const resize = useRef<{
    y: number;
    height: number;
    previous: number | null;
    scale: number;
  } | null>(null);
  const [closing, setClosing] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);
  const [scrollable, setScrollable] = useState(false);
  const draggingScroll = useRef(false);
  const panel = useRef<DocumentPanelHandle>(null);
  const section = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(!!onClose);
  const [selectedDocument, setSelectedDocument] = useState(
    initialDocumentId || "",
  );
  // The full page's heading, where DocumentPanel puts the selected memo's
  // link button as the task detail has it beside its title.
  const [linkSlot, setLinkSlot] = useState<HTMLSpanElement | null>(null);
  const {
    fullPage: preferredPage,
    fullWidth,
    mobile,
  } = useDocumentFullPage(expanded);
  const fullPage = opened && preferredPage;
  async function closePage() {
    if (onClose) {
      if ((await panel.current?.flush()) !== false) onClose();
      return;
    }
    if (mobile) return toggle();
    if ((await panel.current?.flush()) !== false) setExpanded(false);
  }
  useLayoutEffect(() => {
    const element = section.current;
    if (!element) return;
    const active = document.activeElement;
    if (fullPage) {
      const show = () => {
        if (element.matches(":modal")) return;
        // A task/link dialog opened above the desktop memo keeps its place
        // when the viewport narrows. Open the memo after that dialog closes.
        if (
          !onClose &&
          !expanded &&
          [...document.querySelectorAll("dialog:modal")].some(
            (other) => !element.contains(other),
          )
        )
          return;
        element.close();
        element.showModal();
        closeButton.current?.focus({ preventScroll: true });
      };
      show();
      const observer = new MutationObserver(show);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["open"],
      });
      return () => observer.disconnect();
    } else if (element.matches(":modal")) {
      // CSS renders the desktop region without an open dialog, keeping the
      // sheet's Escape and presentation handlers active.
      element.close();
      if (active instanceof HTMLElement && element.contains(active))
        element
          .querySelector<HTMLButtonElement>(".toggle-memos")
          ?.focus({ preventScroll: true });
    }
  }, [fullPage, expanded, onClose]);
  const contentId = useId();
  const ToggleIcon = opened ? ChevronUp : ChevronDown;
  useImperativeHandle(ref, () => ({
    flush: async () => (await panel.current?.flush()) ?? true,
    persistDraft: () => panel.current?.persistDraft() ?? true,
    selectDocument: async (id) =>
      (await panel.current?.selectDocument(id)) ?? false,
    scrollToRatio: (ratio) => panel.current?.scrollToRatio(ratio),
  }));
  useLayoutEffect(() => {
    const element = section.current;
    const grid = element?.parentElement;
    if (!opened || !element || !grid) return;
    const update = () =>
      setMeasured({ height: element.offsetHeight, max: panelLimit(grid) });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    observer.observe(grid);
    update();
    return () => observer.disconnect();
  }, [opened]);
  function updateHeight(value: number | null, save = false) {
    const grid = section.current?.parentElement;
    const next =
      value === null || !grid
        ? null
        : Math.max(MIN_HEIGHT, Math.min(panelLimit(grid), Math.round(value)));
    currentHeight.current = next;
    setHeight(next);
    if (save && next !== null) {
      try {
        localStorage.setItem(panelKey("height"), String(next));
      } catch {
        /* retain this session's height */
      }
    }
  }
  function rememberOpened(next: boolean) {
    setOpened(next);
    try {
      localStorage.setItem(panelKey("open"), String(next));
    } catch {
      // Keep the accordion usable when browser storage is unavailable.
    }
  }
  async function toggle() {
    if (closing) return;
    if (!opened) {
      rememberOpened(true);
      return;
    }
    setClosing(true);
    try {
      if (await panel.current?.flush()) rememberOpened(false);
    } finally {
      setClosing(false);
    }
  }
  return (
    <dialog
      ref={section}
      className={`annual-memos memo-panel${fullPage ? ` document-full-page${fullWidth ? " document-full-width" : ""}` : ""}`}
      role={fullPage ? "dialog" : "region"}
      aria-label="연간 업무 메모 목록"
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void closePage();
      }}
      data-collapsed={!opened || undefined}
      style={
        opened && height !== null
          ? ({ "--memo-panel-height": `${height}px` } as CSSProperties)
          : undefined
      }
    >
      {opened && (
        <div
          className="memo-height-handle"
          role="separator"
          aria-orientation="horizontal"
          aria-label="꼬리 메모 높이"
          aria-valuemin={MIN_HEIGHT}
          aria-valuemax={measured.max}
          aria-valuenow={measured.height}
          tabIndex={0}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.focus({ preventScroll: true });
            const panelBox = section.current!;
            const box = panelBox.getBoundingClientRect();
            resize.current = {
              y: event.clientY,
              height: panelBox.offsetHeight,
              previous: height,
              scale: box.height / panelBox.offsetHeight || 1,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const drag = resize.current;
            if (drag)
              updateHeight(drag.height - (event.clientY - drag.y) / drag.scale);
          }}
          onPointerUp={(event) => {
            if (!resize.current) return;
            resize.current = null;
            updateHeight(currentHeight.current, true);
            event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onLostPointerCapture={() => {
            if (resize.current) updateHeight(resize.current.previous);
            resize.current = null;
          }}
          onPointerCancel={() => {
            if (resize.current) updateHeight(resize.current.previous);
            resize.current = null;
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && resize.current) {
              event.preventDefault();
              event.stopPropagation();
              updateHeight(resize.current.previous);
              resize.current = null;
              return;
            }
            const delta = event.shiftKey ? 100 : 20;
            const shown = section.current!.offsetHeight;
            const value =
              event.key === "ArrowUp"
                ? shown + delta
                : event.key === "ArrowDown"
                  ? shown - delta
                  : event.key === "Home"
                    ? MIN_HEIGHT
                    : event.key === "End"
                      ? Infinity
                      : null;
            if (value === null) return;
            event.preventDefault();
            event.stopPropagation();
            updateHeight(value, true);
          }}
        />
      )}
      <div
        className={`memo-accordion-heading${fullPage ? " memo-page-header" : ""}`}
        onClick={(event) => {
          if (!fullPage && event.target === event.currentTarget) void toggle();
        }}
      >
        {/* The full page's heading follows the task detail's (Panels.tsx):
            title, link and full-page toggle on the left; full width, emoji
            and close on the right. */}
        {fullPage ? (
          <div className="memo-page-heading">
            <h2 className="memo-page-title">꼬리 메모</h2>
            <span className="memo-page-link" ref={setLinkSlot} />
            <DocumentFullPageButton
              link={
                selectedDocument
                  ? memoLink({ teamId, sheetCloneId }, selectedDocument)
                  : undefined
              }
              onNewTab={() => panel.current?.flush() ?? Promise.resolve(true)}
              fullPage
              onToggle={() => void closePage()}
            />
          </div>
        ) : (
          <Button
            className="toggle-memos"
            aria-expanded={opened}
            aria-controls={contentId}
            disabled={closing}
            onClick={() => void toggle()}
          >
            <FileText size={14} aria-hidden="true" />
            꼬리 메모
            <ToggleIcon
              size={16}
              strokeWidth={2.5}
              className="memo-accordion-icon"
              aria-hidden="true"
            />
          </Button>
        )}
        {opened && (
          <div
            className="memo-scroll-slider"
            role="scrollbar"
            aria-label="꼬리 메모 좌우 스크롤"
            aria-controls={contentId}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(scrollRatio * 100)}
            aria-disabled={!scrollable}
            tabIndex={0}
            onPointerDown={(event) => {
              if (event.button !== 0 || !scrollable) return;
              event.preventDefault();
              event.currentTarget.focus({ preventScroll: true });
              event.currentTarget.setPointerCapture(event.pointerId);
              draggingScroll.current = true;
              const box = event.currentTarget.getBoundingClientRect();
              panel.current?.scrollToRatio(
                (event.clientX - box.left) / box.width,
              );
            }}
            onPointerMove={(event) => {
              if (!draggingScroll.current) return;
              const box = event.currentTarget.getBoundingClientRect();
              panel.current?.scrollToRatio(
                (event.clientX - box.left) / box.width,
              );
            }}
            onPointerUp={(event) => {
              draggingScroll.current = false;
              if (event.currentTarget.hasPointerCapture(event.pointerId))
                event.currentTarget.releasePointerCapture(event.pointerId);
            }}
            onLostPointerCapture={() => {
              draggingScroll.current = false;
            }}
            onKeyDown={(event) => {
              const ratio =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? 1
                    : event.key === "ArrowLeft"
                      ? scrollRatio - 0.1
                      : event.key === "ArrowRight"
                        ? scrollRatio + 0.1
                        : null;
              if (ratio === null) return;
              event.preventDefault();
              event.stopPropagation();
              panel.current?.scrollToRatio(ratio);
            }}
          >
            <span
              className="memo-scroll-thumb"
              style={{ left: `${scrollRatio * 80}%` }}
            />
            <span>드래그하여 좌우 스크롤</span>
          </div>
        )}
        {fullPage && (
          <>
            <DocumentFullWidthButton />
            <CopyEmojiButton userId={userId} />
            <Button
              ref={closeButton}
              tooltip="닫기"
              disabled={closing}
              onClick={() => void closePage()}
            >
              <X size={18} aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
      <div id={contentId} className="memo-panel-content" hidden={!opened}>
        {opened && (
          <AnnualMemoDocumentPanel
            ref={panel}
            inline
            initialDocumentId={initialDocumentId}
            onDocumentSelected={(id) => {
              setSelectedDocument(id);
              onDocumentSelected?.(id);
            }}
            browserTitleFallback={browserTitleFallback}
            inlineFullPage={fullPage}
            fullPageLinkSlot={linkSlot}
            onExpand={() => setExpanded(true)}
            onScrollRatioChange={(ratio, available) => {
              setScrollRatio(ratio);
              setScrollable(available);
            }}
            teamId={teamId}
            year={year}
            sheetCloneId={sheetCloneId}
            userId={userId}
            readOnly={readOnly}
            onSaved={() => {}}
            onListChanged={() => {}}
            onLoadingChange={() => {}}
          />
        )}
      </div>
    </dialog>
  );
});
