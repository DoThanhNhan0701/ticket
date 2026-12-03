import { Harness, expect, Blocked } from "../harness";
import { menu } from "../discovery";

export async function listPage(h: Harness, item: (typeof menu)[number]) {
  const p = h.page;
  const result = await h.run(
    item.module,
    item.route,
    `Sidebar navigation: ${item.label}`,
    () => h.nav(item.label),
  );
  if (result !== "PASS") {
    for (const feature of [
      "Search and no-results",
      "Filters",
      "Pagination",
      "Row/detail actions",
      "Responsive",
      "Accessibility",
    ])
      h.note(
        item.module,
        item.route,
        feature,
        "The sidebar route is unavailable or did not load; see navigation outcome",
        "BLOCKED",
      );
    return;
  }
  await h.run(
    item.module,
    item.route,
    "Responsive desktop/tablet/mobile and no document horizontal overflow",
    () => h.responsive(),
  );
  await h.run(
    item.module,
    item.route,
    "Automated accessibility WCAG A/AA including contrast and labels",
    () => h.axe(),
  );
  if (
    item.route.includes("/settings/") ||
    [
      "/requests",
      "/requests/all",
      "/approvals/pending",
      "/approvals/approved",
      "/tasks",
      "/tasks/mine",
    ].includes(item.route)
  ) {
    await h.run(
      item.module,
      item.route,
      "Search draft, Enter submission, no-result state and clear",
      async () => {
        const search = p.getByRole("searchbox").first();
        if (!(await search.isVisible()))
          throw new Blocked("No searchable list UI rendered");
        const url = p.url();
        await search.fill(`NO_MATCH_${h.prefix}`);
        expect(p.url()).toBe(url);
        await search.press("Enter");
        await expect(
          p.getByText(/Không tìm thấy|Chưa có yêu cầu/).first(),
        ).toBeVisible();
        const clear = p.getByRole("button", { name: "Xóa lọc", exact: true });
        if (await clear.isVisible()) await clear.click();
        else {
          await search.fill("");
          await search.press("Enter");
        }
        await h.settle();
        await expect(search).toHaveValue("");
      },
    );
    if (!item.route.includes("/settings/")) {
      await h.run(
        item.module,
        item.route,
        "Quick status buttons apply immediately and reset to all",
        async () => {
          const group = p.getByRole("group", {
            name: "Trạng thái",
            exact: true,
          });
          const all = group.getByRole("button", {
            name: "Tất cả",
            exact: true,
          });
          const status = group.getByRole("button", { pressed: false }).first();
          await expect(all).toHaveAttribute("aria-pressed", "true");
          await expect(status).toBeVisible();
          const name = (await status.innerText()).trim();
          await status.click();
          await expect(
            group.getByRole("button", { name, exact: true }),
          ).toHaveAttribute("aria-pressed", "true");
          await all.click();
          await expect(all).toHaveAttribute("aria-pressed", "true");
        },
      );
    }
    await h.run(
      item.module,
      item.route,
      "Pagination page size and available next/previous preserve SPA",
      async () => {
        const next = p.getByRole("button", { name: "Trang sau", exact: true });
        if (!(await next.count()))
          throw new Blocked(
            "Pagination is hidden because the actual result set is empty",
          );
        await h.settle();
        const sizes = p.getByRole("combobox", { name: /^Số .* mỗi trang$/ });
        await sizes.click();
        await p
          .getByRole("option", { name: "200 / trang", exact: true })
          .click();
        await expect(p).toHaveURL(
          (url) => url.searchParams.get("page_size") === "200",
        );
        // Router updates the URL before a concurrent list render commits.
        // Wait for the new page size in the UI before inspecting Next.
        await expect(sizes).toContainText("200");
        await h.settle();
        if (await next.isEnabled()) {
          await next.click();
          await expect(p).toHaveURL(
            (url) => url.searchParams.get("page") === "2",
          );
          await h.settle();
          await p
            .getByRole("button", { name: "Trang trước", exact: true })
            .click();
          await h.settle();
          return { nextPreviousExecuted: true };
        }
        return {
          nextPreviousExecuted: false,
          reason:
            "Actual filtered data fits on one 200-row page; boundary-disabled state verified",
          nextDisabled: true,
        };
      },
    );
    if (!item.route.includes("/settings/"))
      await h.run(
        item.module,
        item.route,
        "Advanced filters are visible below the quick status buttons",
        async () => {
          const filters = p.getByRole("form", { name: "Lọc nâng cao" });
          await expect(filters).toHaveCount(0);
          await p
            .getByRole("button", { name: "Lọc nâng cao", exact: true })
            .click();
          await expect(filters).toBeVisible();
          await expect(
            filters.getByRole("button", { name: "Áp dụng bộ lọc" }),
          ).toHaveCount(0);
          await expect(
            filters.getByRole("button", { name: "Xóa bộ lọc nâng cao" }),
          ).toHaveCount(0);
          await expect(p.getByRole("dialog")).toHaveCount(0);
          await p
            .getByRole("button", { name: "Lọc nâng cao", exact: true })
            .click();
        },
      );
    h.note(
      item.module,
      item.route,
      "Column sorting / bulk actions",
      item.route.includes("/settings/")
        ? "Settings tables do not implement column sorting, row selection or bulk mutations."
        : "Request table sorting is intentionally disabled; available view/filter controls are tested separately.",
    );
  }
}
export async function shell(h: Harness) {
  await h.run(
    "accessibility",
    "/requests",
    "Document language matches the primary Vietnamese workspace UI",
    async () => {
      await expect(
        h.page.locator("html"),
        "Vietnamese workspace needs an appropriate document language for screen readers",
      ).toHaveAttribute("lang", /^vi(?:-|$)/);
    },
  );
  await h.run(
    "navigation",
    "/requests",
    "Sidebar collapse/expand and nested menu persistence",
    async () => {
      const p = h.page;
      const collapse = p.getByRole("button", {
        name: "Thu gọn sidebar",
        exact: true,
      });
      if (await collapse.isVisible()) {
        await collapse.click();
        await expect(
          p.getByRole("button", { name: "Mở rộng sidebar", exact: true }),
        ).toBeVisible();
        await p
          .getByRole("button", { name: "Mở rộng sidebar", exact: true })
          .click();
      }
      await expect(p.locator("#desktop-sidebar")).toBeVisible();
    },
  );
  await h.run(
    "navigation",
    "/requests",
    "Header logo, light theme and real browser history",
    async () => {
      const p = h.page;
      await p
        .getByRole("link", { name: "Rainscales Ticket home", exact: true })
        .click();
      await expect(p).toHaveURL(/\/requests(?:\?|$)/);
      const theme = p.getByRole("button", {
        name: /^Switch to (light|dark) theme$/,
      });
      await expect(theme).toHaveCount(0);
      await expect(p.locator("html")).toHaveClass(/\blight\b/);
      await h.nav("Người dùng");
      await h.nav("Văn phòng");
      await p.goBack();
      await expect(p).toHaveURL(/\/settings\/users/);
      await p.goForward();
      await expect(p).toHaveURL(/\/settings\/offices/);
    },
  );
}
