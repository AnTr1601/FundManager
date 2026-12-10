"use client";

import { useActionState, useState } from "react";
import { signupAction, loginAction } from "./actions";
import type { AuthFormState } from "./auth-form-state";
import { PASSWORD_RULES_HINT } from "@/application/auth";

const initialState: AuthFormState = { status: "idle" };
const fieldClass = "input";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-red-600">
      {message}
    </p>
  );
}

function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, initialState);
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      {errors.form && (
        <p role="alert" className="text-sm text-red-600">
          {errors.form}
        </p>
      )}
      <div className="space-y-1">
        <label htmlFor="login-email" className="block text-sm font-medium">
          Email
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "login-email-error" : undefined}
          className={fieldClass}
        />
        <FieldError id="login-email-error" message={errors.email} />
      </div>
      <div className="space-y-1">
        <label htmlFor="login-password" className="block text-sm font-medium">
          Mật khẩu
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={
            errors.password ? "login-password-error" : undefined
          }
          className={fieldClass}
        />
        <FieldError id="login-password-error" message={errors.password} />
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}

function SignupForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signupAction, initialState);
  const errors = state.status === "error" ? state.fieldErrors : {};

  if (state.status === "notice") {
    return (
      <p role="status" className="text-sm font-medium text-success">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <div className="space-y-1">
        <label htmlFor="signup-email" className="block text-sm font-medium">
          Email
        </label>
        <input
          id="signup-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "signup-email-error" : undefined}
          className={fieldClass}
        />
        <FieldError id="signup-email-error" message={errors.email} />
      </div>
      <div className="space-y-1">
        <label htmlFor="signup-password" className="block text-sm font-medium">
          Mật khẩu
        </label>
        <input
          id="signup-password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby="signup-password-hint signup-password-error"
          className={fieldClass}
        />
        <p id="signup-password-hint" className="text-xs text-muted-foreground">
          {PASSWORD_RULES_HINT}
        </p>
        <FieldError id="signup-password-error" message={errors.password} />
      </div>
      <div className="space-y-1">
        <label
          htmlFor="signup-confirm-password"
          className="block text-sm font-medium"
        >
          Nhập lại mật khẩu
        </label>
        <input
          id="signup-confirm-password"
          name="confirmPassword"
          type="password"
          required
          autoComplete="new-password"
          aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby={
            errors.confirmPassword ? "signup-confirm-error" : undefined
          }
          className={fieldClass}
        />
        <FieldError id="signup-confirm-error" message={errors.confirmPassword} />
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
      </button>
    </form>
  );
}

/** Đăng nhập/đăng ký bằng email-mật khẩu (chỉ bật khi chạy backend in-memory). */
export function EmailPasswordAuth({ next }: { next: string }) {
  const [tab, setTab] = useState<"login" | "signup">("login");

  return (
    <div className="card space-y-4 p-4">
      <div
        role="tablist"
        aria-label="Chọn đăng nhập hoặc đăng ký"
        className="flex gap-1 rounded-xl bg-muted p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "login"}
          onClick={() => setTab("login")}
          className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            tab === "login" ? "bg-background shadow-sm" : "text-muted-foreground"
          }`}
        >
          Đăng nhập
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "signup"}
          onClick={() => setTab("signup")}
          className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            tab === "signup" ? "bg-background shadow-sm" : "text-muted-foreground"
          }`}
        >
          Tạo tài khoản
        </button>
      </div>
      {tab === "login" ? <LoginForm next={next} /> : <SignupForm next={next} />}
    </div>
  );
}
