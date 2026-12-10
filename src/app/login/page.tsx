import { redirect } from "next/navigation";
import { DEV_USERS } from "@/lib/auth/constants";
import { setSession } from "@/lib/auth/session";
import { supabaseConfigured } from "@/lib/supabase/server";
import { resolveBackend } from "@/lib/container";
import { GoogleButton } from "./google-button";
import { EmailPasswordAuth } from "./email-password-auth";
import { safeNext } from "./safe-next";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { next } = await searchParams;
  const dest = safeNext(next);
  // Giao diện đăng nhập phải khớp với backend DỮ LIỆU đang chạy (DATA_BACKEND),
  // không chỉ việc có khai báo biến Supabase hay không — nếu không, đăng nhập
  // Google trong khi dữ liệu chạy in-memory sẽ tạo phiên không khớp với adapter.
  const isSupabase = resolveBackend() === "supabase" && supabaseConfigured();

  async function login(formData: FormData) {
    "use server";
    const userId = String(formData.get("userId") ?? "");
    const target = safeNext(formData.get("next"));
    if (!DEV_USERS.some((u) => u.id === userId)) redirect("/login");
    await setSession(userId);
    redirect(target);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 py-16">
      <div className="flex flex-col items-center gap-3 text-center">
        <span
          aria-hidden
          className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-xl font-bold text-brand-foreground shadow-sm"
        >
          Q
        </span>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Quỹ Minh Bạch</h1>
          <p className="text-sm text-muted-foreground">
            {isSupabase
              ? "Đăng nhập bằng Google hoặc email & mật khẩu để vào khu quản trị."
              : "Đăng nhập/đăng ký bằng email & mật khẩu, hoặc chọn một thủ quỹ thử."}
          </p>
        </div>
      </div>

      {isSupabase && (
        <div className="card space-y-3 p-4">
          <GoogleButton next={dest} />
          <p className="text-center text-xs text-muted-foreground">
            — hoặc dùng email &amp; mật khẩu —
          </p>
        </div>
      )}

      <EmailPasswordAuth next={dest} />

      <form action={login} className="card space-y-2 p-4">
        <input type="hidden" name="next" value={dest} />
        <fieldset className="space-y-2">
          <legend className="mb-1 px-1 text-xs font-medium text-muted-foreground">
            {isSupabase ? "Hoặc đăng nhập nhanh (dev)" : "Hoặc chọn thủ quỹ giả lập"}
          </legend>
          {DEV_USERS.map((u) => (
            <button
              key={u.id}
              type="submit"
              name="userId"
              value={u.id}
              className="flex w-full items-center justify-between rounded-xl border border-border px-4 py-3 text-left transition hover:border-brand hover:bg-muted"
            >
              <span className="font-medium">{u.email}</span>
              <span aria-hidden className="text-brand">
                →
              </span>
            </button>
          ))}
        </fieldset>
      </form>
    </main>
  );
}
