import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  registerLocalUser,
  verifyLocalCredentials,
  findLocalUserById,
} from "@/lib/auth/local-users";

describe("password: hash/verify", () => {
  it("verify đúng với mật khẩu gốc, sai với mật khẩu khác", () => {
    const hash = hashPassword("MatKhau1!");
    expect(verifyPassword("MatKhau1!", hash)).toBe(true);
    expect(verifyPassword("sai-mat-khau", hash)).toBe(false);
  });

  it("hai lần hash cùng mật khẩu ra chuỗi khác nhau (muối ngẫu nhiên)", () => {
    expect(hashPassword("MatKhau1!")).not.toBe(hashPassword("MatKhau1!"));
  });
});

describe("registerLocalUser / verifyLocalCredentials", () => {
  it("đăng ký rồi đăng nhập đúng mật khẩu → trả về user", () => {
    const email = `user-${crypto.randomUUID()}@example.com`;
    const user = registerLocalUser(email, "Abcdef1!gh");
    expect(user.email).toBe(email.toLowerCase());

    const found = verifyLocalCredentials(email, "Abcdef1!gh");
    expect(found?.id).toBe(user.id);
  });

  it("đăng nhập sai mật khẩu → null", () => {
    const email = `user-${crypto.randomUUID()}@example.com`;
    registerLocalUser(email, "Abcdef1!gh");
    expect(verifyLocalCredentials(email, "sai-roi")).toBeNull();
  });

  it("đăng nhập email chưa đăng ký → null", () => {
    expect(
      verifyLocalCredentials(`khong-ton-tai-${crypto.randomUUID()}@x.com`, "x"),
    ).toBeNull();
  });

  it("đăng ký trùng email (không phân biệt hoa/thường) → báo lỗi", () => {
    const email = `dup-${crypto.randomUUID()}@example.com`;
    registerLocalUser(email, "Abcdef1!gh");
    expect(() =>
      registerLocalUser(email.toUpperCase(), "Khac1!mat"),
    ).toThrow();
  });

  it("findLocalUserById tìm đúng user vừa đăng ký; id lạ/rỗng → null", () => {
    const email = `find-${crypto.randomUUID()}@example.com`;
    const user = registerLocalUser(email, "Abcdef1!gh");
    expect(findLocalUserById(user.id)?.email).toBe(email.toLowerCase());
    expect(findLocalUserById("khong-ton-tai")).toBeNull();
    expect(findLocalUserById(undefined)).toBeNull();
  });
});
