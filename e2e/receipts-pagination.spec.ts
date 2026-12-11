import { test, expect } from "@playwright/test";

// Phiên dev: cookie fm_session = id thủ quỹ dev (trùng chủ quỹ seed demo).
const DEV_USER = "11111111-1111-4111-8111-111111111111";

// PNG 8x8 hợp lệ để createImageBitmap/nén ảnh chạy được trong trình duyệt thật.
const PNG_SAMPLE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGO4o6GBFTEMLQkAe3tLAfuiUfAAAAAASUVORK5CYII=",
  "base64",
);

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: "fm_session", value: DEV_USER, domain: "localhost", path: "/" },
  ]);
});

async function createFund(page: import("@playwright/test").Page, name: string) {
  await page.goto("/funds");
  await page.getByLabel("Tên quỹ").fill(name);
  await page.getByRole("button", { name: "Tạo quỹ" }).click();
  await expect(page.getByText("Đã tạo quỹ.")).toBeVisible();
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

test("ghi khoản thu kèm ảnh → xem chứng từ toàn màn hình", async ({ page }) => {
  await createFund(page, "Quỹ Ảnh");

  await page.getByRole("tab", { name: /Thành viên/ }).click();
  await page.getByLabel(/Dán danh sách/).fill("An");
  await page.getByRole("button", { name: "Thêm thành viên" }).click();
  await expect(page.getByText(/Đã thêm 1 thành viên/)).toBeVisible();

  // Ghi khoản thu chuyển khoản kèm ảnh chứng từ (ảnh bắt buộc với chuyển khoản).
  await page.getByRole("tab", { name: "Giao dịch" }).click();
  await page.getByLabel("Thành viên đóng tiền").selectOption({ label: "An" });
  await page.locator("#amount").fill("100000");
  await page.getByRole("radio", { name: "Chuyển khoản" }).check();
  await page.locator("#receipt").setInputFiles({
    name: "bill.png",
    mimeType: "image/png",
    buffer: PNG_SAMPLE,
  });
  await expect(page.getByText(/Đã nén:/)).toBeVisible();
  await page.getByRole("button", { name: "Ghi khoản thu" }).click();
  await expect(page.getByText("Đã ghi khoản thu.")).toBeVisible();

  // Thumbnail chứng từ xuất hiện trong danh sách giao dịch.
  const thumb = page.getByRole("button", {
    name: /Xem ảnh chứng từ 1 của An/,
  });
  await expect(thumb).toBeVisible();

  // Bấm mở dialog xem toàn màn hình → ảnh lớn hiển thị → đóng được.
  await thumb.click();
  const dialogImg = page.getByRole("img", { name: /Chứng từ 1\/1 của An/ });
  await expect(dialogImg).toBeVisible();
  await page.getByRole("button", { name: "Đóng" }).click();
  await expect(dialogImg).toBeHidden();
});

test("hơn 20 giao dịch → danh sách phân trang 20/trang", async ({ page }) => {
  test.setTimeout(120_000);
  await createFund(page, "Quỹ Phân Trang");

  await page.getByRole("tab", { name: /Thành viên/ }).click();
  await page.getByLabel(/Dán danh sách/).fill("An");
  await page.getByRole("button", { name: "Thêm thành viên" }).click();
  await expect(page.getByText(/Đã thêm 1 thành viên/)).toBeVisible();

  // Ghi 21 khoản thu tiền mặt (không cần ảnh) để vượt 1 trang. Chờ số đếm ở
  // tiêu đề "Giao dịch (N)" tăng để tránh bám vào thông báo thành công còn sót.
  await page.getByRole("tab", { name: "Giao dịch" }).click();
  for (let i = 0; i < 21; i++) {
    await page.getByLabel("Thành viên đóng tiền").selectOption({ label: "An" });
    await page.locator("#amount").fill("1000");
    await page.getByRole("radio", { name: "Tiền mặt" }).check();
    await page.getByRole("button", { name: "Ghi khoản thu" }).click();
    await expect(
      page.getByRole("heading", { name: `Giao dịch (${i + 1})`, exact: true }),
    ).toBeVisible();
  }

  // Trang 1: điều khiển phân trang hiện "Trang 1/2".
  const nav = page.getByRole("navigation", { name: "Phân trang giao dịch" });
  await expect(nav).toContainText("Trang 1/2");

  // Sang trang 2 → URL mang tp=2, vẫn còn danh sách.
  await nav.getByRole("link", { name: /Trang sau/ }).click();
  await expect(page).toHaveURL(/tp=2/);
  await expect(
    page.getByRole("navigation", { name: "Phân trang giao dịch" }),
  ).toContainText("Trang 2/2");
});
