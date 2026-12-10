import { timingSafeEqual } from "node:crypto";
import type { BankProvider } from "./types";

/**
 * Xác thực webhook ngân hàng theo nhà cung cấp. Casso/SePay không ký HMAC mặc
 * định mà dùng bí mật chia sẻ trong header: SePay `Authorization: Apikey <key>`,
 * Casso `Secure-Token: <token>`, generic `x-webhook-secret`. So khớp theo kiểu
 * hằng-thời-gian. Chưa cấu hình bí mật tương ứng → cho qua (tiện chạy dev/mô phỏng).
 */

export interface AuthConfig {
  sepayApiKey?: string;
  cassoSecureToken?: string;
  genericSecret?: string;
}

export function authConfigFromEnv(env: NodeJS.ProcessEnv = process.env): AuthConfig {
  return {
    sepayApiKey: env.SEPAY_API_KEY,
    cassoSecureToken: env.CASSO_SECURE_TOKEN,
    genericSecret: env.BANK_WEBHOOK_SECRET,
  };
}

export type AuthResult = { ok: true } | { ok: false; reason: string };

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function verifyWebhookAuth(
  provider: BankProvider,
  getHeader: (name: string) => string | null,
  cfg: AuthConfig = authConfigFromEnv(),
): AuthResult {
  if (provider === "sepay") {
    if (!cfg.sepayApiKey) return { ok: true };
    const token = (getHeader("authorization") ?? "")
      .replace(/^Apikey\s+/i, "")
      .trim();
    return safeEqual(token, cfg.sepayApiKey)
      ? { ok: true }
      : { ok: false, reason: "Apikey SePay không hợp lệ." };
  }

  if (provider === "casso") {
    if (!cfg.cassoSecureToken) return { ok: true };
    const token = (
      getHeader("secure-token") ??
      getHeader("x-casso-signature") ??
      ""
    ).trim();
    return safeEqual(token, cfg.cassoSecureToken)
      ? { ok: true }
      : { ok: false, reason: "Secure-Token Casso không hợp lệ." };
  }

  // generic
  if (!cfg.genericSecret) return { ok: true };
  const token = (getHeader("x-webhook-secret") ?? "").trim();
  return safeEqual(token, cfg.genericSecret)
    ? { ok: true }
    : { ok: false, reason: "x-webhook-secret không hợp lệ." };
}
