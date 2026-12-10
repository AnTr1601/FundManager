import "server-only";
import { cookies } from "next/headers";
import type { AuthUser } from "@/ports";
import type { UserId } from "@/domain/types";
import {
  createSupabaseServer,
  supabaseConfigured,
} from "@/lib/supabase/server";
import { SESSION_COOKIE, findDevUser } from "./constants";
import { findLocalUserById } from "./local-users";

/**
 * Hiện thực AuthPort ở lớp Next: danh tính thủ quỹ hiện tại lấy từ cookie phiên.
 * (getCurrentUser cần ngữ cảnh request/cookie nên đặt ở đây, không ở adapter thuần.)
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  // Ưu tiên phiên Supabase (Google OAuth); dự phòng đăng nhập dev.
  if (supabaseConfigured()) {
    const supabase = await createSupabaseServer();
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      return { id: data.user.id as UserId, email: data.user.email ?? "" };
    }
  }
  const store = await cookies();
  const id = store.get(SESSION_COOKIE)?.value;
  return findDevUser(id) ?? findLocalUserById(id);
}

/** Đặt cookie phiên cho user dev (gọi trong Server Action của trang /login). */
export async function setSession(userId: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7, // 7 ngày
  });
}

/** Đăng xuất: hủy phiên Supabase + xóa cookie dev. */
export async function clearSession(): Promise<void> {
  if (supabaseConfigured()) {
    const supabase = await createSupabaseServer();
    await supabase.auth.signOut();
  }
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
