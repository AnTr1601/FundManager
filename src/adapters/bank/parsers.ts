import type { BankProvider, ParsedBankEvent } from "./types";

/**
 * Chuẩn hóa payload webhook của từng nhà cung cấp về danh sách `ParsedBankEvent`.
 * Thuần (không I/O) để test dễ. Chỉ giữ giao dịch TIỀN VÀO, có mã tham chiếu và
 * số tiền dương; mã tham chiếu gắn tiền tố nhà cung cấp để tránh trùng chéo.
 */

type Json = Record<string, unknown>;

const str = (v: unknown): string => (v == null ? "" : String(v)).trim();
const num = (v: unknown): number => Math.round(Number(v ?? 0));

/** Parse mốc thời gian dạng ISO hoặc "YYYY-MM-DD HH:mm:ss"; không hợp lệ → undefined. */
function toDate(v: unknown): Date | undefined {
  const s = str(v);
  if (!s) return undefined;
  const d = new Date(s.includes("T") ? s : s.replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/**
 * SePay: POST một object. `transferType` "in"=tiền vào, "out"=tiền ra (bỏ qua).
 * Mã tham chiếu ưu tiên `referenceCode`, lùi về `id`. Nội dung `content`/`description`.
 */
export function parseSePay(body: Json): ParsedBankEvent[] {
  const transferType = str(body.transferType).toLowerCase();
  if (transferType && transferType !== "in") return [];
  const ref = str(body.referenceCode) || str(body.id);
  const amount = num(body.transferAmount ?? body.amount);
  if (!ref || amount <= 0) return [];
  return [
    {
      externalRef: `sepay:${ref}`,
      amount,
      content: str(body.content) || str(body.description),
      receivedAt: toDate(body.transactionDate),
    },
  ];
}

/**
 * Casso v2: POST `{ error, data: [ {...} ] }` — nhiều giao dịch mỗi lần. Chấp
 * nhận cả object phẳng (một giao dịch). Mã tham chiếu `tid`, lùi về `id`;
 * số tiền `amount` (dương = tiền vào); nội dung `description`.
 */
export function parseCasso(body: Json): ParsedBankEvent[] {
  const rows = Array.isArray(body.data) ? (body.data as Json[]) : [body];
  const out: ParsedBankEvent[] = [];
  for (const r of rows) {
    const ref = str(r.tid) || str(r.id) || str(r.reference);
    const amount = num(r.amount);
    if (!ref || amount <= 0) continue;
    out.push({
      externalRef: `casso:${ref}`,
      amount,
      content: str(r.description) || str(r.content),
      receivedAt: toDate(r.when),
    });
  }
  return out;
}

/** Payload tự mô tả (mô phỏng/thủ công): nhiều bí danh trường, không gắn tiền tố. */
export function parseGeneric(body: Json): ParsedBankEvent[] {
  const pick = (...keys: string[]): unknown => {
    for (const k of keys) if (body[k] != null) return body[k];
    return undefined;
  };
  const ref = str(pick("ref", "id", "referenceCode", "tid"));
  const amount = num(pick("amount", "transferAmount"));
  if (!ref || amount <= 0) return [];
  return [
    {
      externalRef: ref,
      amount,
      content: str(pick("content", "description", "addInfo", "note")),
      receivedAt: toDate(pick("when", "transactionDate", "receivedAt")),
    },
  ];
}

export function parseWebhook(
  provider: BankProvider,
  body: Json,
): ParsedBankEvent[] {
  switch (provider) {
    case "sepay":
      return parseSePay(body);
    case "casso":
      return parseCasso(body);
    default:
      return parseGeneric(body);
  }
}
