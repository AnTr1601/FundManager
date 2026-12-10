import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/bank-webhook/route";

function post(url: string, headers: Record<string, string>, body: unknown) {
  return POST(
    new NextRequest(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
  );
}

// Route dùng container in-memory đã seed (DATA_BACKEND mặc định). Nội dung dưới
// đây cố tình không khớp tiền tố quỹ seed → mọi giao dịch vào hàng chờ (pending).
describe("POST /api/bank-webhook (R6 đa nhà cung cấp)", () => {
  const prev = process.env.CASSO_SECURE_TOKEN;
  beforeAll(() => {
    process.env.CASSO_SECURE_TOKEN = "CASSO_TEST_TOKEN";
  });
  afterAll(() => {
    if (prev === undefined) delete process.env.CASSO_SECURE_TOKEN;
    else process.env.CASSO_SECURE_TOKEN = prev;
  });

  it("401 khi Secure-Token Casso sai", async () => {
    const res = await post(
      "http://localhost/api/bank-webhook?provider=casso",
      { "secure-token": "SAI" },
      { data: [{ tid: "x", description: "ZZZ", amount: 1000 }] },
    );
    expect(res.status).toBe(401);
  });

  it("400 khi SePay chỉ có giao dịch tiền ra (không có sự kiện hợp lệ)", async () => {
    const res = await post(
      "http://localhost/api/bank-webhook?provider=sepay",
      {},
      { referenceCode: "r1", transferAmount: 1000, transferType: "out" },
    );
    expect(res.status).toBe(400);
  });

  it("200 nạp lô Casso nhiều giao dịch → vào hàng chờ", async () => {
    const res = await post(
      "http://localhost/api/bank-webhook?provider=casso",
      { "secure-token": "CASSO_TEST_TOKEN" },
      {
        error: 0,
        data: [
          { tid: "R6-A", description: "ZZZ KHONG KHOP 1", amount: 100000 },
          { tid: "R6-B", description: "ZZZ KHONG KHOP 2", amount: 50000 },
        ],
      },
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.provider).toBe("casso");
    expect(json.count).toBe(2);
    expect(json.results[0].externalRef).toBe("casso:R6-A");
    expect(["pending", "matched", "duplicate"]).toContain(json.results[0].outcome);
  });
});
