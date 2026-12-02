import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/** true nếu đã cấu hình Supabase (dùng để chọn Google OAuth vs dev-login). */
export function supabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/** Supabase client gắn cookie phiên của request (anon key + RLS theo user). */
export async function createSupabaseServer() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return store.getAll();
        },
        setAll(list) {
          try {
            for (const { name, value, options } of list) {
              store.set(name, value, options);
            }
          } catch {
            // Gọi từ Server Component (không set được cookie) — middleware lo refresh.
          }
        },
      },
    },
  );
}
