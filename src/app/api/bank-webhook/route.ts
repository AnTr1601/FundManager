import { NextResponse, type NextRequest } from "next/server";
import { getPortsReady } from "@/lib/container";
import { ingestBankTransaction } from "@/application/reconciliation";

/**
 * Webhook nhận giao dịch ngân hàng đến (đối soát tự động, US-22/FR-20).
 * Payload linh hoạt để dễ ghép Casso/SePay sau: chấp nhận nhiều tên trường.
 * Có thể bật xác thực bằng BANK_WEBHOOK_SECRET (header x-webhook-secret).
 */
export async function POST(req: NextRequest) {
  const secret = process.env.BANK_WEBHOOK_SECRET;
  if (secret && req.headers.get("x-webhook-secret") !== secret) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, {
      status: 401,
    });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, {
      status: 400,
    });
  }

  const pick = (...keys: string[]): unknown => {
    for (const k of keys) if (body[k] != null) return body[k];
    return undefined;
  };

  const externalRef = String(
    pick("ref", "id", "referenceCode", "tid") ?? "",
  ).trim();
  const content = String(
    pick("content", "description", "addInfo", "note") ?? "",
  ).trim();
  const amount = Math.round(Number(pick("amount", "transferAmount") ?? 0));

  if (!externalRef || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { ok: false, error: "missing ref/amount" },
      { status: 400 },
    );
  }

  const ports = await getPortsReady();
  const result = await ingestBankTransaction(ports, {
    externalRef,
    amount,
    content,
  });
  return NextResponse.json({ ok: true, ...result });
}
