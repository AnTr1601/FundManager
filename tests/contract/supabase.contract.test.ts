import { describe } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { createSupabasePorts } from "@/adapters/supabase/store";
import { runPortsContract } from "./ports-contract";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasEnv = Boolean(url && key);

// Chỉ chạy khi đã cấu hình Supabase (.env). Không có env → skip (giữ CI xanh).
const d = hasEnv ? describe : describe.skip;

d("Hợp đồng AppPorts — Supabase (cần .env)", () => {
  const admin = hasEnv ? createClient(url!, key!, { auth: { persistSession: false } }) : null;

  async function reset() {
    if (!admin) return;
    // funds cascade → members/transactions/attachments/audit_logs/pending(fund_id).
    await admin.from("pending_reconciliations").delete().not("id", "is", null);
    await admin.from("processed_bank_refs").delete().neq("external_ref", "");
    await admin.from("funds").delete().not("id", "is", null);
  }

  runPortsContract("supabase", async () => {
    await reset();
    return createSupabasePorts(admin!);
  });
});
