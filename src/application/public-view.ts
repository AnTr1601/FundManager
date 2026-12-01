import type { AppPorts } from "@/ports";
import type {
  AuditAction,
  ExpenseCategory,
  Fund,
  FundId,
  PaymentMethod,
  Transaction,
  TxnSource,
  TxnStatus,
  TxnType,
} from "@/domain/types";
import { computeTotals, type FundTotals } from "@/domain/balance";
import {
  computeMemberPaid,
  computeMemberStatus,
  type MemberPaymentStatus,
} from "@/domain/payment-status";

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

// ---- T20–T23: view-model đã lược bỏ (projection) cho trang token ----

/** Giao dịch đã chiếu: KHÔNG lộ memberId; bản công khai còn bỏ note/ảnh. */
export interface PublicTxn {
  id: string;
  type: TxnType;
  amount: number;
  txnDate: string;
  status: TxnStatus;
  method: PaymentMethod | null;
  category: ExpenseCategory | null;
  source: TxnSource;
  edited: boolean;
  noReceipt: boolean;
  /** Tên người đóng (link thành viên) hoặc "Thành viên đóng quỹ" (công khai); mục đích nếu chi. */
  label: string;
  note: string | null; // null ở link công khai
  attachmentCount: number; // 0 ở link công khai
}

export interface MemberStatusRow {
  name: string;
  paid: number;
  status: MemberPaymentStatus | null;
}

export interface AuditRow {
  id: number;
  action: AuditAction;
  at: Date;
  label: string;
}

export interface TokenView {
  kind: FundViewKind;
  fundName: string;
  totals: FundTotals;
  totalMembers: number;
  contributedCount: number;
  hasTarget: boolean;
  transactions: PublicTxn[];
  members: MemberStatusRow[]; // [] ở link công khai (chống rò rỉ tên)
  audit: AuditRow[]; // [] ở link công khai
  unpaidNames: string[]; // [] ở link công khai
}

/**
 * Dựng toàn bộ dữ liệu cho trang token, ĐÃ lược bỏ theo loại link (AT-26).
 * Link công khai: bỏ tên thành viên, ghi chú, ảnh, nhật ký, danh sách đóng tiền.
 * Vì chiếu ở server, response mạng của link công khai KHÔNG chứa field ẩn.
 */
export async function buildTokenView(
  ports: AppPorts,
  token: string,
): Promise<TokenView | null> {
  const info = await resolveFundByToken(ports, token);
  if (!info) return null;
  const { fund, kind } = info;
  const isPublic = kind === "public";

  const members = await ports.members.listByFund(fund.id, { activeOnly: true });
  const page = await ports.transactions.listByFund(fund.id, { pageSize: 1000 });
  const txns = page.data;
  const target = fund.targetPerMember;
  const hasTarget = target > 0;
  const memberNames = new Map(members.map((m) => [m.id, m.name]));

  let contributedCount = 0;
  const memberRows: MemberStatusRow[] = [];
  const unpaidNames: string[] = [];
  for (const m of members) {
    const paid = computeMemberPaid(m.id, txns);
    if (paid > 0) contributedCount += 1;
    const status = computeMemberStatus(paid, target);
    memberRows.push({ name: m.name, paid, status });
    if (hasTarget && status !== "paid") unpaidNames.push(m.name);
  }

  const project = (t: Transaction): PublicTxn => ({
    id: t.id,
    type: t.type,
    amount: t.amount,
    txnDate: t.txnDate,
    status: t.status,
    method: t.paymentMethod,
    category: t.type === "expense" ? t.category : null,
    source: t.source,
    edited: t.updatedAt != null,
    noReceipt: t.noReceipt,
    label:
      t.type === "income"
        ? isPublic
          ? "Thành viên đóng quỹ"
          : (memberNames.get(t.memberId!) ?? "Khoản thu")
        : (t.purpose ?? "Khoản chi"),
    note: isPublic ? null : t.note,
    attachmentCount: isPublic ? 0 : t.attachments.length,
  });

  const transactions = txns.map(project);

  let audit: AuditRow[] = [];
  if (!isPublic) {
    const labelById = new Map(transactions.map((t) => [t.id, t.label]));
    const log = await ports.auditLogs.listByFund(fund.id, {
      page: 1,
      pageSize: 50,
    });
    audit = log.data.map((a) => ({
      id: a.id,
      action: a.action,
      at: a.createdAt,
      label: labelById.get(a.transactionId) ?? "Giao dịch",
    }));
  }

  return {
    kind,
    fundName: fund.name,
    totals: computeTotals(txns),
    totalMembers: members.length,
    contributedCount,
    hasTarget,
    transactions,
    members: isPublic ? [] : memberRows,
    audit,
    unpaidNames: isPublic ? [] : unpaidNames,
  };
}
