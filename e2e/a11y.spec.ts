import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const DEV_USER = "11111111-1111-4111-8111-111111111111";

// Chỉ xét WCAG 2.0/2.1 A + AA, lỗi mức serious/critical (gồm color-contrast — AT-N9).
async function scan(page: Page, where: string, bag: string[]) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  for (const v of violations) {
    if (v.impact !== "serious" && v.impact !== "critical") continue;
    for (const n of v.nodes) {
      bag.push(`[${where}] ${v.id} (${v.impact}) — ${n.html.slice(0, 120)}`);
    }
  }
}

// Không được cuộn ngang ở màn 360px (NFR responsive).
async function expectNoHScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, "tràn ngang (px)").toBeLessThanOrEqual(1);
}

test.use({ viewport: { width: 360, height: 780 } });

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: "fm_session", value: DEV_USER, domain: "localhost", path: "/" },
  ]);
});

test("a11y + responsive 360px: login / funds / chi tiết / công khai", async ({
  page,
}) => {
  const bag: string[] = [];

  // 1) Login (công khai)
  await page.context().clearCookies();
  await page.goto("/login");
  await scan(page, "login", bag);
  await expectNoHScroll(page);

  // 2) Danh sách quỹ (seed "Quỹ lớp 12A1")
  await page.context().addCookies([
    { name: "fm_session", value: DEV_USER, domain: "localhost", path: "/" },
  ]);
  await page.goto("/funds");
  await scan(page, "funds", bag);
  await expectNoHScroll(page);

  // 3) Trang chi tiết quỹ (nặng nhất)
  await page.getByRole("link", { name: /Quỹ lớp 12A1/ }).click();
  await expect(page.getByRole("heading", { name: "Quỹ lớp 12A1" })).toBeVisible();
  await scan(page, "fund detail", bag);
  await expectNoHScroll(page);

  // 4) Bật link công khai rồi quét trang token công khai (tab "Thu tiền")
  await page.getByRole("tab", { name: /Thu tiền/ }).click();
  const toggle = page.getByRole("button", { name: /Đang (tắt|bật)/ });
  if ((await toggle.innerText()).includes("tắt")) {
    await toggle.click();
    await page.getByRole("tab", { name: /Thu tiền/ }).click();
  }
  const publicPath = await page
    .getByLabel("Link công khai (ẩn tên thành viên & chứng từ)")
    .inputValue();
  await page.goto(publicPath);
  await expect(page.getByText(/bản công khai/i)).toBeVisible();
  await scan(page, "public token", bag);
  await expectNoHScroll(page);

  expect(bag, `Vi phạm a11y:\n${bag.join("\n")}`).toEqual([]);
});
