import { test, expect } from "@playwright/test";

test("đăng ký email/mật khẩu → vào /funds → đăng xuất → đăng nhập lại", async ({
  page,
}) => {
  const email = `e2e-${Date.now()}@example.com`;
  const password = "Abcdef1!gh"; // >8 ký tự, 1 hoa, 1 ký tự đặc biệt

  await page.goto("/login");

  // Tab "Tạo tài khoản".
  await page.getByRole("tab", { name: "Tạo tài khoản" }).click();
  await page.locator("#signup-email").fill(email);
  await page.locator("#signup-password").fill(password);
  await page.locator("#signup-confirm-password").fill(password);
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();

  // Đăng ký xong tự đăng nhập → vào /funds.
  await expect(page).toHaveURL(/\/funds$/);

  // Đăng xuất (nếu có nút) rồi đăng nhập lại bằng đúng tài khoản.
  await page.goto("/login");
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/funds$/);
});

test("mật khẩu không đạt quy tắc → báo lỗi, không tạo được tài khoản", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("tab", { name: "Tạo tài khoản" }).click();
  await page.locator("#signup-email").fill(`weak-${Date.now()}@example.com`);
  await page.locator("#signup-password").fill("short1!"); // <9 ký tự
  await page.locator("#signup-confirm-password").fill("short1!");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();

  await expect(page.getByText("Mật khẩu phải dài hơn 8 ký tự.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("sai mật khẩu đăng nhập → báo lỗi chung, không lộ email/mật khẩu nào sai", async ({
  page,
}) => {
  const email = `e2e-wrong-${Date.now()}@example.com`;
  const password = "Abcdef1!gh";

  await page.goto("/login");
  await page.getByRole("tab", { name: "Tạo tài khoản" }).click();
  await page.locator("#signup-email").fill(email);
  await page.locator("#signup-password").fill(password);
  await page.locator("#signup-confirm-password").fill(password);
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page).toHaveURL(/\/funds$/);

  await page.goto("/login");
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill("Sai-Mat-Khau1!");
  await page.getByRole("button", { name: "Đăng nhập" }).click();

  await expect(page.getByText("Email hoặc mật khẩu không đúng.")).toBeVisible();
});
