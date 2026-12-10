/** Trạng thái form đăng ký/đăng nhập email-mật khẩu, chia sẻ server action ↔ client. */
export type AuthFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string> }
  | { status: "notice"; message: string };
