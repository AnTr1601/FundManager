import { describe, it, expect } from "vitest";
import {
  parseSePay,
  parseCasso,
  parseGeneric,
  parseWebhook,
} from "@/adapters/bank/parsers";

describe("parseSePay", () => {
  it("ánh xạ giao dịch tiền VÀO", () => {
    const [ev] = parseSePay({
      id: 92704,
      referenceCode: "MBVCB.3278",
      content: "QUY12A1 NGUYEN AN",
      transferAmount: 100000,
      transferType: "in",
      transactionDate: "2026-12-10 14:02:37",
    });
    expect(ev).toMatchObject({
      externalRef: "sepay:MBVCB.3278",
      amount: 100000,
      content: "QUY12A1 NGUYEN AN",
    });
    expect(ev.receivedAt).toBeInstanceOf(Date);
  });

  it("bỏ qua giao dịch tiền RA", () => {
    expect(
      parseSePay({ referenceCode: "x", transferAmount: 5000, transferType: "out" }),
    ).toEqual([]);
  });

  it("lùi về id khi thiếu referenceCode, dùng description khi thiếu content", () => {
    const [ev] = parseSePay({
      id: 55,
      description: "noi dung",
      transferAmount: 1000,
    });
    expect(ev.externalRef).toBe("sepay:55");
    expect(ev.content).toBe("noi dung");
  });

  it("thiếu mã tham chiếu hoặc số tiền ≤ 0 → rỗng", () => {
    expect(parseSePay({ transferAmount: 1000 })).toEqual([]);
    expect(parseSePay({ id: 1, transferAmount: 0 })).toEqual([]);
  });
});

describe("parseCasso", () => {
  it("ánh xạ lô nhiều giao dịch trong data[]", () => {
    const evs = parseCasso({
      error: 0,
      data: [
        { tid: "T1", description: "QUY AN", amount: 100000, when: "2026-12-10T10:00:00Z" },
        { tid: "T2", description: "QUY BINH", amount: 50000 },
        { tid: "T3", description: "chi tien", amount: -20000 }, // tiền ra → bỏ
      ],
    });
    expect(evs).toHaveLength(2);
    expect(evs[0]).toMatchObject({ externalRef: "casso:T1", amount: 100000 });
    expect(evs[1]).toMatchObject({ externalRef: "casso:T2", amount: 50000 });
  });

  it("chấp nhận object phẳng (một giao dịch)", () => {
    const [ev] = parseCasso({ tid: "Z9", description: "x", amount: 1000 });
    expect(ev.externalRef).toBe("casso:Z9");
  });
});

describe("parseGeneric", () => {
  it("nhận nhiều bí danh trường, không gắn tiền tố", () => {
    const [ev] = parseGeneric({ ref: "R1", amount: 100000, content: "QUY AN" });
    expect(ev).toMatchObject({ externalRef: "R1", amount: 100000, content: "QUY AN" });
  });

  it("thiếu ref/amount → rỗng", () => {
    expect(parseGeneric({ content: "x" })).toEqual([]);
  });
});

describe("parseWebhook dispatcher", () => {
  it("định tuyến theo provider", () => {
    expect(parseWebhook("sepay", { id: 1, transferAmount: 1000 })[0].externalRef).toBe("sepay:1");
    expect(parseWebhook("casso", { tid: "A", amount: 1000 })[0].externalRef).toBe("casso:A");
    expect(parseWebhook("generic", { ref: "G", amount: 1000 })[0].externalRef).toBe("G");
  });
});
