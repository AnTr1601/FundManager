import { test, expect } from "@playwright/test";

// Phiên dev: cookie fm_session = id thủ quỹ dev (trùng chủ quỹ seed demo).
const DEV_USER = "11111111-1111-4111-8111-111111111111";

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: "fm_session", value: DEV_USER, domain: "localhost", path: "/" },
  ]);
});

test("tạo quỹ → thêm thành viên → ghi khoản thu tiền mặt", async ({ page }) => {
  await page.goto("/funds");

  // Tạo quỹ mới.
  await page.getByLabel("Tên quỹ").fill("Quỹ E2E");
  await page.getByRole("button", { name: "Tạo quỹ" }).click();
  await expect(page.getByText("Đã tạo quỹ.")).toBeVisible();

  // Mở trang quỹ vừa tạo.
  await page.getByRole("link", { name: "Quỹ E2E" }).click();
  await expect(page.getByRole("heading", { name: "Quỹ E2E" })).toBeVisible();

  // Thêm thành viên (tab "Thành viên").
  await page.getByRole("tab", { name: /Thành viên/ }).click();
  await page.getByLabel(/Dán danh sách/).fill("An\nBình\nChi");
  await page.getByRole("button", { name: "Thêm thành viên" }).click();
  await expect(page.getByText(/Đã thêm 3 thành viên/)).toBeVisible();

  // Ghi một khoản thu tiền mặt 50.000đ (tab "Giao dịch").
  await page.getByRole("tab", { name: "Giao dịch" }).click();
  await page.getByLabel("Thành viên đóng tiền").selectOption({ label: "An" });
  await page.locator("#amount").fill("50000");
  await page.getByRole("radio", { name: "Tiền mặt" }).check();
  await page.getByRole("button", { name: "Ghi khoản thu" }).click();
  await expect(page.getByText("Đã ghi khoản thu.")).toBeVisible();

  // Số dư cập nhật.
  await expect(page.getByText(/Số dư:/)).toContainText("50.000");
});
