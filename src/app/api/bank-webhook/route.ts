import { NextResponse, type NextRequest } from "next/server";
import { getPortsReady } from "@/lib/container";
import { ingestBankTransaction } from "@/application/reconciliation";
import { parseWebhook } from "@/adapters/bank/parsers";
import { verifyWebhookAuth } from "@/adapters/bank/auth";
import type { BankProvider } from "@/adapters/bank/types";

/**
 * Webhook nhận giao dịch ngân hàng đến (đối soát tự động, US-22/FR-20).
 * Chọn nhà cung cấp qua `?provider=sepay|casso` (mặc định `generic` cho mô phỏng
 * và payload tự mô tả). Mỗi nhà cung cấp có cách xác thực + ánh xạ payload riêng
 * (xem src/adapters/bank). Casso có thể gửi nhiều giao dịch trong một lần gọi.
 */
function resolveProvider(req: NextRequest): BankProvider {
  const p = (req.nextUrl.searchParams.get("provider") ?? "").toLowerCase();
  return p === "sepay" || p === "casso" ? p : "generic";
}

export async function POST(req: NextRequest) {
  const provider = resolveProvider(req);

  const auth = verifyWebhookAuth(provider, (n) => req.headers.get(n));
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.reason },
      { status: 401 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid json" },
      { status: 400 },
    );
  }

  const events = parseWebhook(provider, body);
  if (events.length === 0) {
    return NextResponse.json(
      { ok: false, error: "no valid incoming transactions" },
      { status: 400 },
    );
  }

  const ports = await getPortsReady();
  const results = [];
  for (const ev of events) {
    const r = await ingestBankTransaction(ports, ev);
    results.push({ externalRef: ev.externalRef, ...r });
  }
  return NextResponse.json({
    ok: true,
    provider,
    count: results.length,
    results,
  });
}
