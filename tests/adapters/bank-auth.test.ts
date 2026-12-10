import { describe, it, expect } from "vitest";
import { verifyWebhookAuth, type AuthConfig } from "@/adapters/bank/auth";

/** Tạo hàm đọc header từ một object (key thường, không phân biệt hoa thường). */
function headers(map: Record<string, string>) {
  const lower = new Map(
    Object.entries(map).map(([k, v]) => [k.toLowerCase(), v]),
  );
  return (name: string): string | null => lower.get(name.toLowerCase()) ?? null;
}

const cfg: AuthConfig = {
  sepayApiKey: "SK_LIVE",
  cassoSecureToken: "CASSO_TOK",
  genericSecret: "GEN_SECRET",
};

describe("verifyWebhookAuth — SePay", () => {
  it("chấp nhận Authorization: Apikey đúng", () => {
    const r = verifyWebhookAuth("sepay", headers({ Authorization: "Apikey SK_LIVE" }), cfg);
    expect(r.ok).toBe(true);
  });
  it("từ chối khi sai key", () => {
    const r = verifyWebhookAuth("sepay", headers({ Authorization: "Apikey WRONG" }), cfg);
    expect(r).toEqual({ ok: false, reason: "Apikey SePay không hợp lệ." });
  });
  it("từ chối khi thiếu header", () => {
    expect(verifyWebhookAuth("sepay", headers({}), cfg).ok).toBe(false);
  });
});

describe("verifyWebhookAuth — Casso", () => {
  it("chấp nhận Secure-Token đúng", () => {
    expect(
      verifyWebhookAuth("casso", headers({ "Secure-Token": "CASSO_TOK" }), cfg).ok,
    ).toBe(true);
  });
  it("từ chối khi sai token", () => {
    expect(
      verifyWebhookAuth("casso", headers({ "Secure-Token": "nope" }), cfg).ok,
    ).toBe(false);
  });
});

describe("verifyWebhookAuth — generic", () => {
  it("khớp x-webhook-secret", () => {
    expect(
      verifyWebhookAuth("generic", headers({ "x-webhook-secret": "GEN_SECRET" }), cfg).ok,
    ).toBe(true);
  });
});

describe("verifyWebhookAuth — chưa cấu hình secret", () => {
  it("cho qua để tiện dev/mô phỏng", () => {
    expect(verifyWebhookAuth("sepay", headers({}), {}).ok).toBe(true);
    expect(verifyWebhookAuth("casso", headers({}), {}).ok).toBe(true);
    expect(verifyWebhookAuth("generic", headers({}), {}).ok).toBe(true);
  });
});
