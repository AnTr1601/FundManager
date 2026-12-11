import { test, expect } from "@playwright/test";

const DEV_USER = "11111111-1111-4111-8111-111111111111";

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: "fm_session", value: DEV_USER, domain: "localhost", path: "/" },
  ]);
});

test("chọn ngân hàng qua cửa sổ tìm kiếm rồi lưu tài khoản", async ({ page }) => {
  // Tạo quỹ mới và mở trang chi tiết.
  await page.goto("/funds");
  await page.getByLabel("Tên quỹ").fill("Quỹ Ngân Hàng");
  await page.getByRole("button", { name: "Tạo quỹ" }).click();
  await page.getByRole("link", { name: "Quỹ Ngân Hàng" }).click();
  await expect(
    page.getByRole("heading", { name: "Quỹ Ngân Hàng" }),
  ).toBeVisible();

  // Mở cửa sổ chọn ngân hàng (tab "Thu tiền & chia sẻ").
  await page.getByRole("tab", { name: /Thu tiền/ }).click();
  await page.getByRole("button", { name: /Chọn ngân hàng/ }).click();
  const dialog = page.getByRole("dialog", { name: "Chọn ngân hàng" });
  await expect(dialog).toBeVisible();

  // Tìm không dấu vẫn ra kết quả, rồi chọn Vietcombank.
  await dialog.getByRole("searchbox", { name: "Tìm ngân hàng" }).fill("ngoai thuong");
  await dialog.getByRole("button", { name: /Vietcombank/ }).click();
  await expect(dialog).toBeHidden();

  // Nút chọn giờ hiển thị ngân hàng đã chọn.
  await expect(
    page.getByRole("button", { name: /Vietcombank/ }),
  ).toBeVisible();

  // Điền số tài khoản + tên chủ TK rồi lưu.
  await page.locator("#bankAccountNumber").fill("0123456789");
  await page.locator("#bankAccountName").fill("NGUYEN VAN A");
  await page.getByRole("button", { name: "Lưu tài khoản" }).click();
  await expect(page.getByText("Đã lưu tài khoản ngân hàng.")).toBeVisible();
});
