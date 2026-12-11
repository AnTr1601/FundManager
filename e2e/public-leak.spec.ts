import { test, expect } from "@playwright/test";

const DEV_USER = "11111111-1111-4111-8111-111111111111";
const SECRET = "ZZSECRETMEMBER";

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: "fm_session", value: DEV_USER, domain: "localhost", path: "/" },
  ]);
});

// AT-26: bản công khai KHÔNG được lộ tên thành viên (lược bỏ ở server).
// AT-27: thu hồi (rotate) link thành viên → link cũ hết hiệu lực.
test("link công khai ẩn tên thành viên + thu hồi link cũ", async ({ page }) => {
  // Tạo quỹ.
  await page.goto("/funds");
  await page.getByLabel("Tên quỹ").fill("Quỹ Rò Rỉ");
  await page.getByRole("button", { name: "Tạo quỹ" }).click();
  await page.getByRole("link", { name: "Quỹ Rò Rỉ" }).click();

  // Thêm thành viên có tên bí mật (tab "Thành viên").
  await page.getByRole("tab", { name: /Thành viên/ }).click();
  await page.getByLabel(/Dán danh sách/).fill(SECRET);
  await page.getByRole("button", { name: "Thêm thành viên" }).click();
  await expect(page.getByText(/Đã thêm 1 thành viên/)).toBeVisible();

  // Ghi một khoản thu cho họ (tab "Giao dịch").
  await page.getByRole("tab", { name: "Giao dịch" }).click();
  await page.getByLabel("Thành viên đóng tiền").selectOption({ label: SECRET });
  await page.locator("#amount").fill("30000");
  await page.getByRole("radio", { name: "Tiền mặt" }).check();
  await page.getByRole("button", { name: "Ghi khoản thu" }).click();
  await expect(page.getByText("Đã ghi khoản thu.")).toBeVisible();

  // Bật link công khai (tab "Thu tiền"); sau khi bật trang tải lại → mở lại tab.
  await page.getByRole("tab", { name: /Thu tiền/ }).click();
  await page.getByRole("button", { name: "Đang tắt — Bật" }).click();
  await page.getByRole("tab", { name: /Thu tiền/ }).click();

  // Lấy đường dẫn link thành viên & link công khai.
  const memberPath = await page
    .getByLabel("Link cho thành viên (xem, không cần đăng nhập)")
    .inputValue();
  const publicPath = await page
    .getByLabel("Link công khai (ẩn tên thành viên & chứng từ)")
    .inputValue();
  expect(memberPath).toMatch(/^\/f\//);
  expect(publicPath).toMatch(/^\/f\//);

  // Link thành viên: CÓ hiện tên.
  await page.goto(memberPath);
  await expect(page.getByText(SECRET).first()).toBeVisible();

  // Link công khai: KHÔNG lộ tên (kể cả trong HTML thô trả về từ server).
  await page.goto(publicPath);
  await expect(page.getByText(/bản công khai/i)).toBeVisible();
  await expect(page.getByText(SECRET)).toHaveCount(0);
  const html = await page.content();
  expect(html).not.toContain(SECRET);

  // AT-27: thu hồi link thành viên → link cũ hết hiệu lực.
  await page.goto(memberPath); // vẫn còn hiệu lực lúc này
  await page.goBack();
  await page.goto("/funds");
  await page.getByRole("link", { name: "Quỹ Rò Rỉ" }).click();
  await page.getByRole("tab", { name: /Thu tiền/ }).click();
  await page
    .getByRole("button", { name: "Tạo link mới (vô hiệu link cũ)" })
    .first()
    .click();

  await page.goto(memberPath);
  await expect(
    page.getByRole("heading", { name: "Link không còn hiệu lực" }),
  ).toBeVisible();
});
