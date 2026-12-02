import { createBrowserClient } from "@supabase/ssr";

/** Supabase client phía trình duyệt (dùng cho nút đăng nhập Google). */
export function createSupabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
