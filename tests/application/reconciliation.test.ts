import { describe, it, expect } from "vitest";
import { createInMemoryPorts } from "@/adapters/in-memory/store";
import {
  ingestBankTransaction,
  resolvePendingAsIncome,
  dismissPending,
  listPendingForOwner,
} from "@/application/reconciliation";
import { getFundTransactions } from "@/application/transactions";
import { DomainError } from "@/domain/errors";
import type { Clock } from "@/ports";
import type { FundId, MemberId, UserId } from "@/domain/types";

const OWNER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" as UserId;
const OTHER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" as UserId;
const fixedClock: Clock = {
  now: () => new Date("2026-11-27T12:00:00+07:00"),
  today: () => "2026-11-27",
};

async function setup() {
  const ports = createInMemoryPorts({ clock: fixedClock });
  const fund = await ports.funds.create({ ownerId: OWNER, name: "Quỹ 12A1" });
  await ports.funds.update(fund.id, { transferPrefix: "QUY12A1" });
  const [an] = await ports.members.addMany(fund.id, ["Nguyễn An"]);
  return { ports, fundId: fund.id as FundId, anId: an!.id as MemberId };
}

const tx = (over = {}) => ({
  externalRef: "bank-tx-1",
  amount: 100_000,
  content: "QUY12A1 NGUYEN AN",
  ...over,
});

describe("ingestBankTransaction — khớp chắc tự ghi", () => {
  it("khớp → tạo khoản thu source=bank, số dư +100.000", async () => {
    const { ports, fundId } = await setup();
    const res = await ingestBankTransaction(ports, tx());
    expect(res.outcome).toBe("matched");
    if (res.outcome === "matched") {
      expect(res.transaction.source).toBe("bank");
      expect(res.transaction.externalRef).toBe("bank-tx-1");
      expect(res.transaction.paymentMethod).toBe("transfer");
    }
    const { totals } = await getFundTransactions(ports, fundId);
    expect(totals.balance).toBe(100_000);
  });

  it("chống trùng: nạp lại cùng externalRef → duplicate, không ghi thêm", async () => {
    const { ports, fundId } = await setup();
    await ingestBankTransaction(ports, tx());
    const again = await ingestBankTransaction(ports, tx());
    expect(again.outcome).toBe("duplicate");
    const { transactions } = await getFundTransactions(ports, fundId);
    expect(transactions).toHaveLength(1);
  });
});

describe("ingestBankTransaction — mơ hồ → hàng chờ", () => {
  it("không khớp tiền tố → pending, fundId null, không ghi thu", async () => {
    const { ports, fundId } = await setup();
    const res = await ingestBankTransaction(
      ports,
      tx({ externalRef: "x2", content: "CHUYEN TIEN LINH TINH" }),
    );
    expect(res.outcome).toBe("pending");
    const pend = await listPendingForOwner(ports, OWNER);
    expect(pend).toHaveLength(1);
    expect(pend[0]!.fundId).toBeNull();
    const { transactions } = await getFundTransactions(ports, fundId);
    expect(transactions).toHaveLength(0);
  });

  it("đúng tiền tố, sai tên → pending kèm fundId", async () => {
    const { ports, fundId } = await setup();
    await ingestBankTransaction(
      ports,
      tx({ externalRef: "x3", content: "QUY12A1 XUAN" }),
    );
    const pend = await listPendingForOwner(ports, OWNER);
    expect(pend[0]!.fundId).toBe(fundId);
  });
});

describe("duyệt / bỏ qua hàng chờ", () => {
  it("duyệt pending → tạo khoản thu + xóa khỏi hàng chờ", async () => {
    const { ports, fundId, anId } = await setup();
    await ingestBankTransaction(
      ports,
      tx({ externalRef: "x4", amount: 70_000, content: "QUY12A1 XUAN" }),
    );
    const [p] = await listPendingForOwner(ports, OWNER);
    const txn = await resolvePendingAsIncome(ports, OWNER, p!.id, anId);
    expect(txn.amount).toBe(70_000);
    expect(txn.source).toBe("bank");
    expect(await listPendingForOwner(ports, OWNER)).toHaveLength(0);
    const { totals } = await getFundTransactions(ports, fundId);
    expect(totals.balance).toBe(70_000);
  });

  it("bỏ qua pending → xóa, không tạo khoản thu", async () => {
    const { ports, fundId } = await setup();
    await ingestBankTransaction(
      ports,
      tx({ externalRef: "x5", content: "QUY12A1 XUAN" }),
    );
    const [p] = await listPendingForOwner(ports, OWNER);
    await dismissPending(ports, OWNER, p!.id);
    expect(await listPendingForOwner(ports, OWNER)).toHaveLength(0);
    const { transactions } = await getFundTransactions(ports, fundId);
    expect(transactions).toHaveLength(0);
  });

  it("người không phải chủ quỹ duyệt → FORBIDDEN", async () => {
    const { ports, anId } = await setup();
    await ingestBankTransaction(
      ports,
      tx({ externalRef: "x6", content: "QUY12A1 XUAN" }),
    );
    const [p] = await listPendingForOwner(ports, OWNER);
    await expect(
      resolvePendingAsIncome(ports, OTHER, p!.id, anId),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
