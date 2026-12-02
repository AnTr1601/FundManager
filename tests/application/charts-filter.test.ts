import { describe, it, expect } from "vitest";
import { createInMemoryPorts } from "@/adapters/in-memory/store";
import { expenseByCategory } from "@/application/charts";
import { foldText } from "@/domain/text";
import { makeExpense } from "../support/factories";
import type { Clock } from "@/ports";
import type { FundId, UserId } from "@/domain/types";

const OWNER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" as UserId;
const fixedClock: Clock = {
  now: () => new Date("2026-11-27T12:00:00+07:00"),
  today: () => "2026-11-27",
};

describe("expenseByCategory (AT-30)", () => {
  it("Ăn uống 600.000, In ấn 400.000 → 60% / 40%, giảm dần", () => {
    const txns = [
      makeExpense({ category: "printing", amount: 400_000 }),
      makeExpense({ category: "food", amount: 600_000 }),
    ];
    const slices = expenseByCategory(txns);
    expect(slices.map((s) => s.category)).toEqual(["food", "printing"]);
    expect(slices[0]).toMatchObject({ amount: 600_000, percent: 60 });
    expect(slices[1]).toMatchObject({ amount: 400_000, percent: 40 });
  });

  it("bỏ qua giao dịch đã hủy và khoản thu", () => {
    const txns = [
      makeExpense({ category: "food", amount: 100_000 }),
      makeExpense({ category: "food", amount: 999_000, status: "voided" }),
    ];
    const slices = expenseByCategory(txns);
    expect(slices).toHaveLength(1);
    expect(slices[0]!.amount).toBe(100_000);
  });
});

describe("foldText + tìm không dấu (AT-31)", () => {
  it("bỏ dấu + viết thường", () => {
    expect(foldText("Mua Nước")).toBe("mua nuoc");
    expect(foldText("Đặt Cọc")).toBe("dat coc");
  });

  it('search "nuoc" khớp giao dịch "Mua nước"', async () => {
    const ports = createInMemoryPorts({ clock: fixedClock });
    const fund = await ports.funds.create({ ownerId: OWNER, name: "Quỹ" });
    await ports.uow.createTransaction(
      {
        fundId: fund.id as FundId,
        type: "expense",
        amount: 50_000,
        purpose: "Mua nước",
        category: "food",
        txnDate: "2026-11-20",
        noReceipt: true,
        noReceiptReason: "mua lẻ",
      },
      OWNER,
    );
    const hit = await ports.transactions.listByFund(fund.id as FundId, {
      search: "nuoc",
    });
    expect(hit.data).toHaveLength(1);
    const miss = await ports.transactions.listByFund(fund.id as FundId, {
      search: "xxx",
    });
    expect(miss.data).toHaveLength(0);
  });
});
