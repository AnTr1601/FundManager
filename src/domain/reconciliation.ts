/**
 * Khớp giao dịch ngân hàng đến với thành viên/quỹ (đối soát tự động, US-22/FR-20).
 * Hàm thuần: dựa trên nội dung chuyển khoản mà app đã sinh (buildTransferContent).
 */
import type { FundId, MemberId } from "./types";
import { buildTransferContent, removeVietnameseTones } from "./vietqr";

export interface MatchMember {
  id: MemberId;
  name: string;
}

export interface MatchFund {
  fundId: FundId;
  transferPrefix: string | null;
  members: MatchMember[];
}

export type MatchResult =
  | { status: "matched"; fundId: FundId; memberId: MemberId }
  | { status: "pending"; fundId: FundId | null; reason: string };

/** Chuẩn hóa như nội dung VietQR: bỏ dấu, viết hoa, chỉ A-Z0-9+space, gộp khoảng trắng. */
function normalizeContent(s: string): string {
  return removeVietnameseTones(s)
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Khớp một nội dung chuyển khoản với (quỹ, thành viên).
 * - Khớp CHẮC: đúng 1 quỹ theo tiền tố + đúng 1 thành viên theo tên → "matched".
 * - Còn lại (0/nhiều quỹ, 0/nhiều thành viên, nội dung trống) → "pending" (chờ thủ quỹ duyệt).
 */
export function matchBankTransfer(
  content: string,
  funds: MatchFund[],
): MatchResult {
  const norm = normalizeContent(content);
  if (!norm) {
    return { status: "pending", fundId: null, reason: "Nội dung chuyển khoản trống." };
  }

  const candidates = funds.filter((f) => {
    const p = f.transferPrefix ? normalizeContent(f.transferPrefix) : "";
    return p.length > 0 && (norm === p || norm.startsWith(`${p} `));
  });

  if (candidates.length === 0) {
    return { status: "pending", fundId: null, reason: "Không khớp tiền tố quỹ nào." };
  }
  if (candidates.length > 1) {
    return { status: "pending", fundId: null, reason: "Nhiều quỹ trùng tiền tố." };
  }

  const fund = candidates[0]!;
  const prefix = fund.transferPrefix ?? "";
  const matched = fund.members.filter(
    (m) => buildTransferContent(prefix, m.name) === norm,
  );

  if (matched.length === 1) {
    return { status: "matched", fundId: fund.fundId, memberId: matched[0]!.id };
  }
  return {
    status: "pending",
    fundId: fund.fundId,
    reason:
      matched.length === 0
        ? "Không tìm thấy thành viên khớp tên."
        : "Nhiều thành viên trùng tên.",
  };
}
