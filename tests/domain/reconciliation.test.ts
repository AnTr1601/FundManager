import { describe, it, expect } from "vitest";
import { matchBankTransfer, type MatchFund } from "@/domain/reconciliation";
import type { FundId, MemberId } from "@/domain/types";

const fund = (
  fundId: string,
  transferPrefix: string | null,
  members: [string, string][],
): MatchFund => ({
  fundId: fundId as FundId,
  transferPrefix,
  members: members.map(([id, name]) => ({ id: id as MemberId, name })),
});

const F = fund("f1", "QUY12A1", [
  ["m1", "Nguyễn An"],
  ["m2", "Trần Bình"],
]);

describe("matchBankTransfer", () => {
  it("khớp chắc: đúng tiền tố + đúng 1 thành viên", () => {
    expect(matchBankTransfer("QUY12A1 NGUYEN AN", [F])).toEqual({
      status: "matched",
      fundId: "f1",
      memberId: "m1",
    });
  });

  it("chuẩn hóa nội dung (dấu/thường/khoảng trắng) vẫn khớp", () => {
    expect(matchBankTransfer("  quy12a1   nguyễn an ", [F])).toMatchObject({
      status: "matched",
      memberId: "m1",
    });
  });

  it("không khớp tiền tố quỹ nào → pending, fundId null", () => {
    expect(matchBankTransfer("XYZ ABC", [F])).toMatchObject({
      status: "pending",
      fundId: null,
    });
  });

  it("đúng quỹ nhưng không có thành viên khớp → pending kèm fundId", () => {
    expect(matchBankTransfer("QUY12A1 XUAN", [F])).toMatchObject({
      status: "pending",
      fundId: "f1",
    });
  });

  it("nhiều thành viên trùng tên sau chuẩn hóa → pending", () => {
    const f = fund("f1", "QUY12A1", [
      ["m1", "An"],
      ["m2", "Ấn"],
    ]);
    expect(matchBankTransfer("QUY12A1 AN", [f])).toMatchObject({
      status: "pending",
      fundId: "f1",
    });
  });

  it("nhiều quỹ trùng tiền tố → pending, fundId null", () => {
    const a = fund("f1", "QUY12A1", [["m1", "An"]]);
    const b = fund("f2", "QUY12A1", [["m2", "An"]]);
    expect(matchBankTransfer("QUY12A1 AN", [a, b])).toMatchObject({
      status: "pending",
      fundId: null,
    });
  });

  it("nội dung trống → pending", () => {
    expect(matchBankTransfer("   ", [F])).toMatchObject({ status: "pending" });
  });

  it("quỹ không đặt tiền tố → không được xét là ứng viên", () => {
    const noPrefix = fund("f9", null, [["m1", "An"]]);
    expect(matchBankTransfer(" AN", [noPrefix])).toMatchObject({
      status: "pending",
      fundId: null,
    });
  });
});
