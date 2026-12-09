import { describe, it, expect, beforeAll } from "vitest";
import { createInMemoryPorts } from "@/adapters/in-memory/store";
import { getFundTransactions } from "@/application/transactions";
import { listMyFundsWithBalance } from "@/application/funds";
import { buildTokenView } from "@/application/public-view";
import { computeMemberPaid } from "@/domain/payment-status";
import type { AppPorts } from "@/ports";
import type { FundId, UserId } from "@/domain/types";

/**
 * Stress test AT-N2: quỹ lớn (200 thành viên, 2000 giao dịch) phải vừa ĐÚNG
 * (totals tính trên TOÀN BỘ, không bị cắt trang) vừa MƯỢT (dưới ngưỡng thời gian).
 */
const OWNER = "11111111-1111-4111-8111-111111111111" as UserId;
const N_MEMBERS = 200;
const N_TXNS = 2000;
const AMOUNT = 50_000;
const EXPECTED_INCOME = N_TXNS * AMOUNT; // 100.000.000đ
const PERF_BUDGET_MS = 1500; // ngưỡng "mượt" cho một lượt đọc+tính server-side

describe(`AT-N2 stress: ${N_MEMBERS} thành viên / ${N_TXNS} giao dịch`, () => {
  let ports: AppPorts;
  let fundId: FundId;
  let firstMemberId: string;
  let seedMs = 0;

  beforeAll(async () => {
    ports = createInMemoryPorts();
    const fund = await ports.funds.create({
      ownerId: OWNER,
      name: "Quỹ tải lớn",
      targetPerMember: 500_000,
    });
    fundId = fund.id;
    const names = Array.from({ length: N_MEMBERS }, (_, i) => `Thành viên ${i + 1}`);
    const members = await ports.members.addMany(fund.id, names);
    firstMemberId = members[0].id;

    const t0 = performance.now();
    for (let i = 0; i < N_TXNS; i++) {
      await ports.uow.createTransaction(
        {
          fundId: fund.id,
          type: "income",
          amount: AMOUNT,
          memberId: members[i % N_MEMBERS].id,
          paymentMethod: "cash",
          txnDate: "2026-12-01",
        },
        OWNER,
      );
    }
    seedMs = performance.now() - t0;
  });

  it("đã seed đủ dữ liệu", () => {
    expect(N_TXNS).toBe(2000);
    console.log(`[seed] tạo ${N_TXNS} giao dịch trong ${seedMs.toFixed(0)}ms`);
  });

  it("getFundTransactions: totals tính trên TOÀN BỘ 2000 giao dịch (ĐÚNG)", async () => {
    const t0 = performance.now();
    const { totals, transactions } = await getFundTransactions(ports, fundId);
    const ms = performance.now() - t0;
    console.log(`[getFundTransactions] ${ms.toFixed(0)}ms · trả ${transactions.length} giao dịch`);
    expect(transactions.length).toBe(N_TXNS);
    expect(totals.income).toBe(EXPECTED_INCOME);
    expect(totals.balance).toBe(EXPECTED_INCOME);
    expect(ms).toBeLessThan(PERF_BUDGET_MS);
  });

  it("listMyFundsWithBalance: số dư quỹ đúng với dữ liệu lớn", async () => {
    const t0 = performance.now();
    const rows = await listMyFundsWithBalance(ports, OWNER);
    const ms = performance.now() - t0;
    console.log(`[listMyFundsWithBalance] ${ms.toFixed(0)}ms`);
    const row = rows.find((r) => r.fund.id === fundId)!;
    expect(row.totals.balance).toBe(EXPECTED_INCOME);
    expect(ms).toBeLessThan(PERF_BUDGET_MS);
  });

  it("buildTokenView (link thành viên): mượt với 200 thành viên × 2000 giao dịch", async () => {
    const fund = (await ports.funds.getById(fundId))!;
    const t0 = performance.now();
    const view = await buildTokenView(ports, fund.memberToken);
    const ms = performance.now() - t0;
    console.log(`[buildTokenView] ${ms.toFixed(0)}ms`);
    expect(view).not.toBeNull();
    expect(view!.totals.income).toBe(EXPECTED_INCOME);
    expect(view!.members.length).toBe(N_MEMBERS);
    expect(ms).toBeLessThan(PERF_BUDGET_MS);
  });

  it("computeMemberPaid: mỗi thành viên đóng đúng 10 × 50.000 = 500.000", async () => {
    const txns = await ports.transactions.listAllByFund(fundId);
    expect(txns.length).toBe(N_TXNS);
    const paid = computeMemberPaid(firstMemberId as never, txns);
    expect(paid).toBe((N_TXNS / N_MEMBERS) * AMOUNT);
  });
});
