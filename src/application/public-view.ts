import type { AppPorts } from "@/ports";
import type { Fund, FundId, Transaction } from "@/domain/types";
import { computeTotals, type FundTotals } from "@/domain/balance";
import { computeMemberPaid } from "@/domain/payment-status";

export type FundViewKind = "member" | "public";

/**
 * Phân giải token → quỹ + loại link. Thử memberToken trước, rồi publicToken
 * (adapter chỉ trả quỹ công khai khi publicEnabled). Null nếu token sai/đã tắt.
 */
export async function resolveFundByToken(
  ports: AppPorts,
  token: string,
): Promise<{ fund: Fund; kind: FundViewKind } | null> {
  const byMember = await ports.funds.getByMemberToken(token);
  if (byMember) return { fund: byMember, kind: "member" };
  const byPublic = await ports.funds.getByPublicToken(token);
  if (byPublic) return { fund: byPublic, kind: "public" };
  return null;
}

export interface FundOverview {
  totals: FundTotals;
  totalMembers: number; // thành viên đang tham gia
  contributedCount: number; // số người đã đóng ít nhất 1 lần
  hasTarget: boolean;
  recent: Transaction[]; // 5 giao dịch gần nhất
}

/** Tổng quan quỹ cho trang xem (số dư, thu/chi, số người đã đóng, giao dịch gần nhất). */
export async function getFundOverview(
  ports: AppPorts,
  fundId: FundId,
): Promise<FundOverview> {
  const fund = await ports.funds.getById(fundId);
  const members = await ports.members.listByFund(fundId, { activeOnly: true });
  const page = await ports.transactions.listByFund(fundId, { pageSize: 1000 });
  const txns = page.data;

  let contributedCount = 0;
  for (const m of members) {
    if (computeMemberPaid(m.id, txns) > 0) contributedCount += 1;
  }

  return {
    totals: computeTotals(txns),
    totalMembers: members.length,
    contributedCount,
    hasTarget: (fund?.targetPerMember ?? 0) > 0,
    recent: txns.slice(0, 5),
  };
}
