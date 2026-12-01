import { describe, it, expect } from "vitest";
import { createInMemoryPorts } from "@/adapters/in-memory/store";
import {
  rotateFundToken,
  setPublicEnabled,
} from "@/application/funds";
import {
  resolveFundByToken,
  getFundOverview,
} from "@/application/public-view";
import type { Clock } from "@/ports";
import type { UserId } from "@/domain/types";

const OWNER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" as UserId;
const fixedClock: Clock = {
  now: () => new Date("2026-11-27T12:00:00+07:00"),
  today: () => "2026-11-27",
};

async function setup() {
  const ports = createInMemoryPorts({ clock: fixedClock });
  const fund = await ports.funds.create({
    ownerId: OWNER,
    name: "Quỹ 12A1",
    targetPerMember: 100_000,
  });
  const [an, binh] = await ports.members.addMany(fund.id, ["An", "Bình"]);
  await ports.uow.createTransaction(
    {
      fundId: fund.id,
      type: "income",
      amount: 100_000,
      memberId: an!.id,
      paymentMethod: "cash",
      txnDate: "2026-11-20",
    },
    OWNER,
  );
  return { ports, fund, anId: an!.id, binhId: binh!.id };
}

describe("resolveFundByToken (AT-25/AT-28)", () => {
  it("memberToken → kind member", async () => {
    const { ports, fund } = await setup();
    const r = await resolveFundByToken(ports, fund.memberToken);
    expect(r?.kind).toBe("member");
    expect(r?.fund.id).toBe(fund.id);
  });

  it("publicToken chỉ hợp lệ khi publicEnabled", async () => {
    const { ports, fund } = await setup();
    expect(await resolveFundByToken(ports, fund.publicToken)).toBeNull();
    await setPublicEnabled(ports, OWNER, fund.id, true);
    const r = await resolveFundByToken(ports, fund.publicToken);
    expect(r?.kind).toBe("public");
  });

  it("token sai → null", async () => {
    const { ports } = await setup();
    expect(await resolveFundByToken(ports, "khong-ton-tai")).toBeNull();
  });

  it("xoay token → link cũ vô hiệu (AT-27)", async () => {
    const { ports, fund } = await setup();
    const old = fund.memberToken;
    await rotateFundToken(ports, OWNER, fund.id, "member");
    expect(await resolveFundByToken(ports, old)).toBeNull();
  });
});

describe("getFundOverview (AT-22)", () => {
  it("tổng hợp số dư, số người đã đóng, giao dịch gần đây", async () => {
    const { ports, fund } = await setup();
    const o = await getFundOverview(ports, fund.id);
    expect(o.totals.balance).toBe(100_000);
    expect(o.totalMembers).toBe(2);
    expect(o.contributedCount).toBe(1); // chỉ An đã đóng
    expect(o.hasTarget).toBe(true);
    expect(o.recent).toHaveLength(1);
  });
});
