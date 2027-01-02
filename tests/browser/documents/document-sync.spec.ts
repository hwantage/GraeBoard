import { test, expect, type Page } from "@playwright/test";
import { startBoardYear } from "../support/annual-period";
import { randomUUID } from "node:crypto";
import { restartableServer } from "../support/restart-server";
import { unpack } from "../../../shared/formatting/compact.js";
import { defaultView } from "../../../shared/domain.js";
const headers = { "X-Requested-With": "WeeklyPlan" };
async function request(
  page: Page,
  path: string,
  method = "GET",
  data?: unknown,
) {
  const response = await page.request.fetch(`/api${path}`, {
    method,
    headers,
    data,
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  return unpack(await response.json());
}
for (const kind of ["task", "sheet-clone-task", "memo", "sheet-clone-memo"]) {
  test(`${kind}: 두 사용자의 문서 수정·동시 병합·다시 연결`, async ({
    page,
    browser,
  }) => {
    await request(page, "/auth/login", "POST", {
      username: "test@somansa.com",
      password: "1234",
    });
    const boot = await request(page, "/bootstrap");
    const team = await request(page, "/admin/teams", "POST", {
      name: `동기화 ${randomUUID().slice(0, 8)}`,
      members: [{ userId: boot.user.id, role: "lead" }],
    });
    const task = (
      await request(page, "/tasks", "POST", {
        teamId: team.id,
        year: 2026,
        fields: { title: "문서 동기화" },
      })
    ).task;
    const username = `sync-${randomUUID()}@example.com`;
    await request(page, "/admin/users", "POST", {
      username,
      name: "동시 편집자",
      password: "local-peer-password",
      memberships: [{ teamId: team.id, role: "lead" }],
    });
    const context = await browser.newContext({
      baseURL: test.info().project.use.baseURL,
    });
    try {
      const peer = await context.newPage();
      await request(peer, "/auth/login", "POST", {
        username,
        password: "local-peer-password",
      });
      let sheetCloneId = "";
      if (kind.startsWith("sheet-clone"))
        sheetCloneId = (
          await request(page, "/sheet-clones", "POST", {
            teamId: team.id,
            year: 2026,
            name: "동기화 사본",
            referenceDate: "2026-10-21",
            view: defaultView(2026),
            taskIds: [task.id],
          })
        ).id;
      // Only "task" and "memo" are the original's documents.
      expect(!!sheetCloneId).toBe(!["task", "memo"].includes(kind));
      const memo = kind.endsWith("memo");
      const id = memo ? randomUUID() : "main";
      const collection = memo
        ? sheetCloneId
          ? `/sheet-clones/${sheetCloneId}/memos`
          : `/teams/${team.id}/years/2026/memos`
        : sheetCloneId
          ? `/sheet-clones/${sheetCloneId}/tasks/${task.id}/documents`
          : `/tasks/${task.id}/documents`;
      if (memo) await request(page, collection, "POST", { id });
      const path = `${collection}/${id}`;
      const initial = await request(page, path);
      await request(page, path, "PUT", {
        markdown: "첫 문단\n\n둘째 문단\n",
        expectedRevision: initial.revision,
        operationId: randomUUID(),
      });
      const label = memo ? "연간 업무 메모" : "업무 문서";
      const source = (p: Page) =>
        p.getByRole("textbox", { name: `${label} Markdown 원문`, exact: true });
      async function selectSheetClone(p: Page) {
        const tab = p.getByRole("tab", { name: "동기화 사본", exact: true });
        await tab.click();
        // Selection follows sheetClone loading and its task-dialog reset.
        await expect(tab).toHaveAttribute("aria-selected", "true");
      }
      async function open(p: Page) {
        await startBoardYear(
          p,
          (await request(p, "/bootstrap")).user.id,
          kind === "memo" && p === peer ? 2027 : 2026,
        );
        await p.goto("/");
        await p.getByLabel("팀 선택").selectOption(team.id);
        if (sheetCloneId) await selectSheetClone(p);
        if (memo)
          await p
            .getByRole("button", {
              name: "꼬리 메모",
              expanded: false,
              exact: true,
            })
            .click();
        else
          await p
            .locator(`[data-cell="${task.id}:title"]`)
            .click({ button: "right" });
        await expect(
          p.getByRole("textbox", { name: `${label} 리치 편집`, exact: true }),
        ).toBeVisible();
        await p
          .getByRole("button", { name: "Markdown 원문", exact: true })
          .click();
        await expect(source(p)).toHaveValue("첫 문단\n\n둘째 문단\n");
      }
      // Every body save of both editors, to show which API this variant uses.
      const saves: string[] = [];
      for (const p of [page, peer])
        p.on("request", (r) => {
          const { pathname } = new URL(r.url());
          if (r.method() === "PUT" && /\/(documents|memos)\//.test(pathname))
            saves.push(pathname);
        });
      await open(page);
      await open(peer);
      // Hold local autosave during IME; the remote change must wait, then merge.
      await source(peer).fill("첫 문단\n\n둘째 문단 상대 수정\n");
      // Start after fill: Firefox's synthetic fill ends an active composition.
      await source(peer).dispatchEvent("compositionstart");
      await source(page).fill("첫 문단 내 수정\n\n둘째 문단\n");
      await expect
        .poll(async () => (await request(page, path)).markdown)
        .toBe("첫 문단 내 수정\n\n둘째 문단\n");
      await expect(source(peer)).toHaveValue(
        "첫 문단\n\n둘째 문단 상대 수정\n",
      );
      await source(peer).dispatchEvent("compositionend");
      let merged = "첫 문단 내 수정\n\n둘째 문단 상대 수정\n";
      await expect(source(peer)).toHaveValue(merged);
      await expect(source(page)).toHaveValue(merged);
      await expect
        .poll(async () => (await request(page, path)).markdown)
        .toBe(merged);
      if (!memo) {
        let writes = 0;
        let releaseFirst!: () => void, releaseRetry!: () => void;
        const first = new Promise<void>((resolve) => (releaseFirst = resolve));
        const retry = new Promise<void>((resolve) => (releaseRetry = resolve));
        await page.route(`**/api${path}`, async (route) => {
          if (route.request().method() !== "PUT") return route.continue();
          const attempt = ++writes;
          if (attempt === 1) {
            await first;
            const response = await route.fetch();
            expect(response.status()).toBe(409);
            await route.fulfill({ response });
          } else {
            if (attempt === 2) await retry;
            await route.continue();
          }
        });
        try {
          await source(page).fill(merged.replace("내 수정", "내 후속 수정"));
          await expect.poll(() => writes).toBe(1);
          await source(peer).fill(
            merged.replace("상대 수정", "상대 후속 수정"),
          );
          await expect
            .poll(async () => (await request(page, path)).markdown)
            .toContain("상대 후속 수정");
          releaseFirst();
          await expect.poll(() => writes).toBe(2);
          merged = merged
            .replace("내 수정", "내 후속 수정")
            .replace("상대 수정", "상대 후속 수정");
          await expect(source(page)).toHaveValue(merged);
          // A 409 body has no task summary; keep the existing document marker.
          await expect(
            page.locator(
              `[data-cell="${task.id}:title"] .task-document-indicator`,
            ),
          ).toHaveCount(1);
        } finally {
          releaseFirst();
          releaseRetry();
        }
        await expect(source(peer)).toHaveValue(merged);
        await expect
          .poll(async () => (await request(page, path)).markdown)
          .toBe(merged);
      }
      await peer
        .getByRole("button", { name: "리치 문서", exact: true })
        .click();
      await source(page).fill(merged + "\n추가 문단\n");
      await expect(
        peer.getByRole("textbox", { name: `${label} 리치 편집`, exact: true }),
      ).toContainText("추가 문단");
      await context.setOffline(true);
      try {
        await source(page).fill(merged + "\n연결 단절 중 수정\n");
        await expect
          .poll(async () => (await request(page, path)).markdown)
          .toContain("연결 단절 중 수정");
      } finally {
        await context.setOffline(false);
      }
      await expect(
        peer.getByRole("textbox", { name: `${label} 리치 편집`, exact: true }),
      ).toContainText("연결 단절 중 수정");
      // Keep the existing reload checks on the same latest saved body.
      await source(page).fill(merged + "\n추가 문단\n");
      await expect(
        peer.getByRole("textbox", { name: `${label} 리치 편집`, exact: true }),
      ).toContainText("추가 문단");
      await peer.reload();
      if (sheetCloneId) await selectSheetClone(peer);
      if (memo)
        await expect(
          peer.getByRole("button", {
            name: "꼬리 메모",
            expanded: true,
            exact: true,
          }),
        ).toHaveAttribute("aria-expanded", "true");
      else
        await peer
          .locator(`[data-cell="${task.id}:title"]`)
          .click({ button: "right" });
      await expect(
        peer.getByRole("textbox", { name: `${label} 리치 편집`, exact: true }),
      ).toContainText("추가 문단");
      if (kind === "memo") {
        await expect(peer.locator(".year-control .year-value")).toHaveText(
          "2027",
        );
        await request(page, `/teams/${team.id}/years/2025/memos`, "POST", {
          id: randomUUID(),
          title: "다른 연도에서 추가",
        });
        await expect(
          peer.getByRole("tab", { name: "다른 연도에서 추가" }),
        ).toBeVisible();
      }
      expect(saves.length).toBeGreaterThan(0);
      expect(
        saves.filter((path) =>
          sheetCloneId
            ? !path.startsWith(`/api/sheet-clones/${sheetCloneId}/`)
            : path.startsWith("/api/sheet-clones/"),
        ),
      ).toEqual([]);
    } finally {
      await context.close();
    }
  });
}

test("SIGTERM 재시작 뒤 두 탭의 셀·시트·문서 목록·본문·사본 탭 동기화를 새로고침 없이 복구한다", async ({
  browser,
}, info) => {
  test.setTimeout(60000);
  const server = await restartableServer();
  const context = await browser.newContext({ baseURL: server.baseURL });
  try {
    await server.start();
    // Exclude the independent safety poll; every observed update must use SSE.
    await context.addInitScript(() => {
      const interval = window.setInterval.bind(window);
      window.setInterval = (handler, timeout, ...args) =>
        interval(timeout === 7000 ? () => {} : handler, timeout, ...args);
      (window as any).__restartIdentity = crypto.randomUUID();
    });
    const page = await context.newPage();
    await request(page, "/auth/setup", "POST", {
      username: "restart@example.com",
      password: "restart-test-password",
      name: "재시작 검증",
      teamName: "재시작 팀",
      sample: false,
    });
    const boot = await request(page, "/bootstrap");
    const teamId = boot.teams[0].id;
    const task = (
      await request(page, "/tasks", "POST", {
        teamId,
        year: 2026,
        fields: { title: "재시작 문서 업무" },
      })
    ).task;
    const other = (
      await request(page, "/tasks", "POST", {
        teamId,
        year: 2026,
        fields: { title: "셀 복구 대상" },
      })
    ).task;
    const path = `/tasks/${task.id}/documents/main`;
    await request(page, path, "PUT", {
      markdown: "재시작 전 본문",
      expectedRevision: 0,
      operationId: randomUUID(),
    });
    const peer = await context.newPage();
    const pages = [page, peer];
    const editor = (p: Page) =>
      p.getByRole("textbox", { name: "업무 문서 Markdown 원문", exact: true });
    for (const p of pages) {
      await p.goto("/");
      await p.getByLabel("팀 선택").selectOption(teamId);
      await p
        .locator(`[data-cell="${task.id}:title"]`)
        .click({ button: "right" });
      await p
        .getByRole("button", { name: "Markdown 원문", exact: true })
        .click();
      await expect(editor(p)).toHaveValue("재시작 전 본문");
    }
    const identities = await Promise.all(
      pages.map((p) => p.evaluate(() => (window as any).__restartIdentity)),
    );
    await server.stop(); // Actual SIGTERM and normal exit from server/index.mjs.
    await server.start(); // Same private DB and port, new process and SSE generation.
    expect(server.pids[1]).not.toBe(server.pids[0]);
    const snapshot = await request(page, `/tasks?teamId=${teamId}&year=2026`);
    const current = snapshot.tasks.find((item: any) => item.id === other.id)
      .cells.title;
    await request(page, "/cells/batch", "POST", {
      operationId: randomUUID(),
      createdAt: new Date().toISOString(),
      changes: [
        {
          taskId: other.id,
          key: "title",
          value: "재시작 뒤 셀",
          expectedVersion: current.version,
        },
      ],
    });
    const document = await request(page, path);
    await request(page, path, "PUT", {
      markdown: "재시작 뒤 본문",
      expectedRevision: document.revision,
      operationId: randomUUID(),
    });
    await request(page, `/tasks/${task.id}/documents`, "POST", {
      id: randomUUID(),
      title: "재시작 뒤 문서",
    });
    const added = (
      await request(page, "/tasks", "POST", {
        teamId,
        year: 2026,
        fields: { title: "재시작 뒤 추가 업무" },
      })
    ).task;
    await request(page, "/sheet-clones", "POST", {
      teamId,
      year: 2026,
      name: "재시작 뒤 사본",
      referenceDate: "2026-10-26",
      view: defaultView(2026),
      taskIds: [task.id],
    });
    for (const [index, p] of pages.entries()) {
      await expect(p.locator(`[data-cell="${other.id}:title"]`)).toHaveText(
        "재시작 뒤 셀",
        { timeout: 15000 },
      );
      await expect(p.locator(`[data-cell="${added.id}:title"]`)).toHaveText(
        "재시작 뒤 추가 업무",
      );
      await expect(editor(p)).toHaveValue("재시작 뒤 본문");
      await expect(
        p.getByRole("tab", { name: "재시작 뒤 문서", exact: true }),
      ).toBeVisible();
      await expect(
        p.locator(".sheet-tabs").getByRole("tab", {
          name: "재시작 뒤 사본",
          exact: true,
          includeHidden: true,
        }),
      ).toHaveCount(1);
      expect(await p.evaluate(() => (window as any).__restartIdentity)).toBe(
        identities[index],
      );
    }
    await info.attach("restart-recovery.json", {
      contentType: "application/json",
      body: JSON.stringify(
        {
          signal: "SIGTERM",
          normalExit: true,
          pids: server.pids,
          pages: 2,
          reloads: 0,
          safetyPollDisabled: true,
          recovered: [
            "cells",
            "team-sheet",
            "document-list",
            "document-body",
            "sheet-clone-tabs",
          ],
        },
        null,
        2,
      ),
    });
  } finally {
    await context.close();
    await server.dispose();
  }
});

for (const sheetClone of [false, true]) {
  test(`${sheetClone ? "사본" : "원본"} 꼬리 메모: 선택하지 않은 열린 메모도 리치·원문에 자동 반영`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await request(page, "/auth/login", "POST", {
      username: "test@somansa.com",
      password: "1234",
    });
    const boot = await request(page, "/bootstrap");
    await startBoardYear(page, boot.user.id, 2026);
    const team = await request(page, "/admin/teams", "POST", {
      name: `메모 동시 표시 ${randomUUID().slice(0, 8)}`,
      members: [{ userId: boot.user.id, role: "lead" }],
    });
    const task = (
      await request(page, "/tasks", "POST", {
        teamId: team.id,
        year: 2026,
        fields: { title: "메모 자동 반영 확인" },
      })
    ).task;
    const sheetCloneId = sheetClone
      ? (
          await request(page, "/sheet-clones", "POST", {
            teamId: team.id,
            year: 2026,
            name: "여러 메모 사본",
            referenceDate: "2026-10-28",
            view: defaultView(2026),
            taskIds: [task.id],
          })
        ).id
      : "";
    const collection = sheetCloneId
      ? `/sheet-clones/${sheetCloneId}/memos`
      : `/teams/${team.id}/years/2026/memos`;
    const ids = [randomUUID(), randomUUID()];
    async function change(index: number, markdown: string) {
      const path = `${collection}/${ids[index]}`;
      const current = await request(page, path);
      await request(page, path, "PUT", {
        markdown,
        expectedRevision: current.revision,
        operationId: randomUUID(),
      });
      expect((await request(page, path)).markdown).toBe(markdown);
    }
    for (const [index, id] of ids.entries()) {
      await request(page, collection, "POST", {
        id,
        title: `열린 메모 ${index + 1}`,
      });
      await change(index, `메모 ${index + 1} 원래 내용\n`);
    }
    await page.goto("/");
    await page.getByLabel("팀 선택").selectOption(team.id);
    if (sheetCloneId) {
      const tab = page.getByRole("tab", {
        name: "여러 메모 사본",
        exact: true,
      });
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
    }
    const memos = page.getByRole("region", { name: "연간 업무 메모 목록" });
    const toggle = memos.getByRole("button", {
      name: "꼬리 메모",
      exact: true,
    });
    await toggle.click();
    const card = (index: number) =>
      memos.getByRole("tabpanel", {
        name: `열린 메모 ${index + 1}`,
        exact: true,
      });
    const tab = (index: number) =>
      memos.getByRole("tab", { name: `열린 메모 ${index + 1}`, exact: true });
    for (const index of [0, 1])
      await expect(
        card(index).getByRole("textbox", { name: "연간 업무 메모 리치 편집" }),
      ).toContainText(`메모 ${index + 1} 원래 내용`);
    await card(0)
      .getByRole("button", { name: "Markdown 원문", exact: true })
      .click();
    const source = card(0).getByRole("textbox", {
      name: "연간 업무 메모 Markdown 원문",
    });
    const rich = card(1).getByRole("textbox", {
      name: "연간 업무 메모 리치 편집",
    });
    await tab(1).click();
    await expect(tab(0)).toHaveAttribute("aria-selected", "false");
    // A peer save must reach the visible, unselected memo without a click,
    // accordion toggle, refetch forced by the test, or page navigation.
    await change(0, "선택하지 않은 원문 메모의 원격 변경\n");
    await expect(source).toHaveValue("선택하지 않은 원문 메모의 원격 변경\n");
    await tab(0).click();
    await expect(tab(1)).toHaveAttribute("aria-selected", "false");
    await change(1, "선택하지 않은 리치 메모의 원격 변경\n");
    await expect(rich).toContainText("선택하지 않은 리치 메모의 원격 변경");
    await change(1, "리치 메모의 두 번째 원격 변경\n");
    await expect(rich).toContainText("리치 메모의 두 번째 원격 변경");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(source).toHaveValue("선택하지 않은 원문 메모의 원격 변경\n");
  });
}
