"use server";

import { redirect } from "next/navigation";
import { signupSchema, loginSchema } from "@/application/auth";
import { DomainError } from "@/domain/errors";
import { resolveBackend } from "@/lib/container";
import { registerLocalUser, verifyLocalCredentials } from "@/lib/auth/local-users";
import { supabaseSignUp, supabaseSignIn } from "@/lib/auth/supabase-auth";
import { setSession } from "@/lib/auth/session";
import type { AuthFormState } from "./auth-form-state";
import { safeNext } from "./safe-next";

function fieldErrorsFrom(issues: { path: PropertyKey[]; message: string }[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

export async function signupAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const target = safeNext(formData.get("next"));
  const parsed = signupSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }
  const { email, password } = parsed.data;

  if (resolveBackend() === "supabase") {
    const res = await supabaseSignUp(email, password);
    if (!res.ok) {
      return { status: "error", fieldErrors: { [res.field]: res.message } };
    }
    if (res.needsConfirmation) {
      return {
        status: "notice",
        message:
          "Đã tạo tài khoản. Vui lòng kiểm tra email để xác nhận, sau đó đăng nhập.",
      };
    }
  } else {
    try {
      const user = registerLocalUser(email, password);
      await setSession(user.id);
    } catch (err) {
      if (err instanceof DomainError) {
        return { status: "error", fieldErrors: { email: err.message } };
      }
      throw err;
    }
  }

  redirect(target);
}

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const target = safeNext(formData.get("next"));
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }
  const { email, password } = parsed.data;

  if (resolveBackend() === "supabase") {
    const res = await supabaseSignIn(email, password);
    if (!res.ok) {
      return { status: "error", fieldErrors: { [res.field]: res.message } };
    }
  } else {
    const user = verifyLocalCredentials(email, password);
    if (!user) {
      return {
        status: "error",
        fieldErrors: { form: "Email hoặc mật khẩu không đúng." },
      };
    }
    await setSession(user.id);
  }

  redirect(target);
}
