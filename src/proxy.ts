import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

/**
 * Làm mới phiên Supabase (Google OAuth) rồi chặn nhóm trang thủ quỹ khi chưa
 * đăng nhập (AT-01). Cho qua nếu có phiên Supabase HOẶC cookie dev-login.
 * (Next 16 đổi quy ước `middleware` → `proxy`.)
 */
export async function proxy(request: NextRequest) {
  const { response, user } = await updateSupabaseSession(request);
  const hasDev = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  if (user || hasDev) return response;

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Nhóm (treasurer) hiện có /funds/* ; thêm route mới thì bổ sung matcher.
  matcher: ["/funds/:path*"],
};
