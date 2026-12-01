import { describe, it, expect } from "vitest";
import { createInMemoryPorts } from "@/adapters/in-memory/store";
import { setPublicEnabled } from "@/application/funds";
import { buildTokenView } from "@/application/public-view";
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
  const [an, binh] = await ports.members.addMany(fund.id, ["Nguyễn An", "Bình"]);
  await ports.uow.createTransaction(
    {
      fundId: fund.id,
      type: "income",
      amount: 100_000,
      memberId: an!.id,
      paymentMethod: "cash",
      note: "Ghi chú riêng tư",
      txnDate: "2026-11-20",
    },
    OWNER,
  );
  return { ports, fund, binhName: binh!.name };
}

describe("buildTokenView — link thành viên (T20/T21/T22)", () => {
  it("có tên, trạng thái đóng, danh sách chưa đóng, nhật ký", async () => {
    const { ports, fund } = await setup();
    const v = (await buildTokenView(ports, fund.memberToken))!;
    expect(v.kind).toBe("member");
    expect(v.members).toHaveLength(2);
    expect(v.unpaidNames).toContain("Bình"); // Bình chưa đóng
    expect(v.unpaidNames).not.toContain("Nguyễn An");
    expect(v.transactions[0]!.label).toBe("Nguyễn An");
    expect(v.transactions[0]!.note).toBe("Ghi chú riêng tư");
    expect(v.audit.length).toBeGreaterThan(0);
  });
});

describe("buildTokenView — link công khai (T23/AT-26 chống rò rỉ)", () => {
  it("KHÔNG lộ tên thành viên, ghi chú, ảnh, danh sách, nhật ký", async () => {
    const { ports, fund } = await setup();
    await setPublicEnabled(ports, OWNER, fund.id, true);
    const v = (await buildTokenView(ports, fund.publicToken))!;

    expect(v.kind).toBe("public");
    // Tổng hợp vẫn hiện (số, không phải tên)
    expect(v.totals.balance).toBe(100_000);
    expect(v.totalMembers).toBe(2);
    // Đã lược bỏ hoàn toàn
    expect(v.members).toEqual([]);
    expect(v.audit).toEqual([]);
    expect(v.unpaidNames).toEqual([]);

    const serialized = JSON.stringify(v);
    expect(serialized).not.toContain("Nguyễn An");
    expect(serialized).not.toContain("Ghi chú riêng tư");

    for (const t of v.transactions) {
      if (t.type === "income") expect(t.label).toBe("Thành viên đóng quỹ");
      expect(t.note).toBeNull();
      expect(t.attachmentCount).toBe(0);
    }
  });
});
