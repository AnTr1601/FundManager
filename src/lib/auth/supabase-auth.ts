import "server-only";
import { createSupabaseServer } from "@/lib/supabase/server";

type AuthField = "email" | "password" | "form";

export type SupabaseSignUpResult =
  | { ok: true; needsConfirmation: boolean }
  | { ok: false; field: AuthField; message: string };

export type SupabaseSignInResult =
  | { ok: true }
  | { ok: false; field: AuthField; message: string };

/** Ánh xạ thông báo lỗi (tiếng Anh) của Supabase sang tiếng Việt cho người dùng. */
function mapSignInError(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "Email hoặc mật khẩu không đúng.";
  }
  if (m.includes("email not confirmed")) {
    return "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư.";
  }
  return "Không đăng nhập được. Vui lòng thử lại.";
}

/** Đăng ký tài khoản email/mật khẩu qua Supabase Auth (quy tắc mật khẩu đã kiểm ở tầng ứng dụng). */
export async function supabaseSignUp(
  email: string,
  password: string,
): Promise<SupabaseSignUpResult> {
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    const m = error.message.toLowerCase();
    if (m.includes("already registered") || m.includes("already been registered")) {
      return { ok: false, field: "email", message: "Email đã được đăng ký." };
    }
    return { ok: false, field: "form", message: "Không tạo được tài khoản. Vui lòng thử lại." };
  }
  // Nếu dự án bật "Confirm email", chưa có phiên ngay → cần xác nhận qua email.
  return { ok: true, needsConfirmation: data.session === null };
}

/** Đăng nhập email/mật khẩu qua Supabase Auth; thành công sẽ đặt cookie phiên. */
export async function supabaseSignIn(
  email: string,
  password: string,
): Promise<SupabaseSignInResult> {
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { ok: false, field: "form", message: mapSignInError(error.message) };
  }
  return { ok: true };
}
