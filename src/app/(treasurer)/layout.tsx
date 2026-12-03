import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, clearSession } from "@/lib/auth/session";

/**
 * Khung cho nhóm trang thủ quỹ. Lớp chặn thứ hai (sau middleware):
 * xác thực user thật từ cookie; không hợp lệ → về /login.
 */
export default async function TreasurerLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  async function logout() {
    "use server";
    await clearSession();
    redirect("/login");
  }

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/85 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-3">
          <Link href="/funds" className="flex items-center gap-2">
            <span
              aria-hidden
              className="grid h-7 w-7 place-items-center rounded-lg bg-brand font-bold text-brand-foreground"
            >
              Q
            </span>
            <span className="font-semibold tracking-tight">Quỹ Minh Bạch</span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted-foreground sm:inline">
              {user.email}
            </span>
            <form action={logout}>
              <button type="submit" className="btn btn-ghost btn-sm">
                Đăng xuất
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8">{children}</main>
    </div>
  );
}
