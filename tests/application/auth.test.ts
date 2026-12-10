import { describe, it, expect } from "vitest";
import { signupSchema, loginSchema } from "@/application/auth";

const validPassword = "Abcdef1!gh"; // >8 ký tự, có hoa, có ký tự đặc biệt

describe("signupSchema — quy tắc mật khẩu", () => {
  it("chấp nhận mật khẩu hợp lệ", () => {
    const r = signupSchema.safeParse({
      email: "a@b.com",
      password: validPassword,
      confirmPassword: validPassword,
    });
    expect(r.success).toBe(true);
  });

  it("từ chối mật khẩu đúng 8 ký tự (phải DÀI HƠN 8)", () => {
    const pwd = "Abcdef1!"; // 8 ký tự
    const r = signupSchema.safeParse({
      email: "a@b.com",
      password: pwd,
      confirmPassword: pwd,
    });
    expect(r.success).toBe(false);
  });

  it("từ chối khi thiếu chữ in hoa", () => {
    const pwd = "abcdefg1!";
    const r = signupSchema.safeParse({
      email: "a@b.com",
      password: pwd,
      confirmPassword: pwd,
    });
    expect(r.success).toBe(false);
  });

  it("từ chối khi thiếu ký tự đặc biệt", () => {
    const pwd = "Abcdefgh1";
    const r = signupSchema.safeParse({
      email: "a@b.com",
      password: pwd,
      confirmPassword: pwd,
    });
    expect(r.success).toBe(false);
  });

  it("từ chối khi email sai định dạng", () => {
    const r = signupSchema.safeParse({
      email: "khong-phai-email",
      password: validPassword,
      confirmPassword: validPassword,
    });
    expect(r.success).toBe(false);
  });

  it("từ chối khi nhập lại mật khẩu không khớp", () => {
    const r = signupSchema.safeParse({
      email: "a@b.com",
      password: validPassword,
      confirmPassword: validPassword + "x",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.some((i) => i.path[0] === "confirmPassword")).toBe(
        true,
      );
    }
  });
});

describe("loginSchema", () => {
  it("chấp nhận email+mật khẩu không rỗng", () => {
    const r = loginSchema.safeParse({ email: "a@b.com", password: "x" });
    expect(r.success).toBe(true);
  });

  it("từ chối mật khẩu rỗng", () => {
    const r = loginSchema.safeParse({ email: "a@b.com", password: "" });
    expect(r.success).toBe(false);
  });
});
