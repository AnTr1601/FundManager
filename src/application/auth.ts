import { z } from "zod";

/** Mô tả ngắn các quy tắc mật khẩu, dùng lại ở UI (gợi ý dưới ô nhập). */
export const PASSWORD_RULES_HINT =
  "Dài hơn 8 ký tự, có ít nhất 1 chữ in hoa và 1 ký tự đặc biệt.";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email không được để trống.")
  .max(255, "Email tối đa 255 ký tự.")
  .email("Email không hợp lệ.");

const passwordField = z
  .string()
  .min(9, "Mật khẩu phải dài hơn 8 ký tự.")
  .max(128, "Mật khẩu tối đa 128 ký tự.")
  .regex(/[A-Z]/, "Mật khẩu phải có ít nhất 1 chữ in hoa.")
  .regex(/[^A-Za-z0-9]/, "Mật khẩu phải có ít nhất 1 ký tự đặc biệt.");

/** Kiểm tra dữ liệu đăng ký tài khoản email/mật khẩu ở biên ứng dụng. */
export const signupSchema = z
  .object({
    email: emailField,
    password: passwordField,
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu nhập lại không khớp.",
    path: ["confirmPassword"],
  });

/** Kiểm tra dữ liệu đăng nhập email/mật khẩu ở biên ứng dụng. */
export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Mật khẩu không được để trống."),
});
