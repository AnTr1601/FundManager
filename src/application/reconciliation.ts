import type { AppPorts } from "@/ports";
import type {
  MemberId,
  PendingReconciliation,
  Transaction,
  UserId,
  Vnd,
} from "@/domain/types";
import { DomainError } from "@/domain/errors";
import { requireOwnedFund } from "./guard";
import { matchBankTransfer, type MatchFund } from "@/domain/reconciliation";

export interface BankTransferInput {
  externalRef: string; // mã giao dịch ngân hàng (chống trùng)
  amount: Vnd;
  content: string; // nội dung chuyển khoản
  receivedAt?: Date; // mặc định: now
}

export type IngestOutcome =
  | { outcome: "duplicate" }
  | { outcome: "matched"; transaction: Transaction }
  | { outcome: "pending"; pendingId: string; reason: string };

async function buildMatchFunds(ports: AppPorts): Promise<MatchFund[]> {
  const funds = (await ports.funds.listAll()).filter((f) => f.transferPrefix);
  return Promise.all(
    funds.map(async (f) => ({
      fundId: f.id,
      transferPrefix: f.transferPrefix,
      members: (
        await ports.members.listByFund(f.id, { activeOnly: true })
      ).map((m) => ({ id: m.id, name: m.name })),
    })),
  );
}

/**
 * Nạp một giao dịch ngân hàng đến (từ webhook/mô phỏng). 3C:
 * - trùng externalRef → bỏ qua;
 * - khớp CHẮC → tự tạo khoản thu (source=bank), bỏ qua quy tắc ảnh vì bản ghi
 *   ngân hàng chính là chứng từ;
 * - mơ hồ → đưa vào hàng chờ đối soát cho thủ quỹ duyệt.
 */
export async function ingestBankTransaction(
  ports: AppPorts,
  input: BankTransferInput,
): Promise<IngestOutcome> {
  if (await ports.reconciliation.isProcessed(input.externalRef)) {
    return { outcome: "duplicate" };
  }
  const receivedAt = input.receivedAt ?? ports.clock.now();
  const result = matchBankTransfer(input.content, await buildMatchFunds(ports));

  if (result.status === "matched") {
    const fund = await ports.funds.getById(result.fundId);
    if (fund) {
      const txn = await ports.uow.createTransaction(
        {
          fundId: result.fundId,
          type: "income",
          amount: input.amount,
          memberId: result.memberId,
          paymentMethod: "transfer",
          txnDate: ports.clock.today(),
          note: "Đối soát tự động",
          source: "bank",
          externalRef: input.externalRef,
        },
        fund.ownerId,
      );
      await ports.reconciliation.markProcessed(input.externalRef);
      return { outcome: "matched", transaction: txn };
    }
  }

  const reason =
    result.status === "pending" ? result.reason : "Quỹ không còn tồn tại.";
  const pending = await ports.reconciliation.addPending({
    externalRef: input.externalRef,
    amount: input.amount,
    content: input.content,
    fundId: result.status === "pending" ? result.fundId : null,
    reason,
    receivedAt,
  });
  await ports.reconciliation.markProcessed(input.externalRef);
  return { outcome: "pending", pendingId: pending.id, reason };
}

/** Hàng chờ đối soát mà thủ quỹ được phép xử lý: của quỹ mình, hoặc chưa gắn quỹ. */
export async function listPendingForOwner(
  ports: AppPorts,
  ownerId: UserId,
): Promise<PendingReconciliation[]> {
  const all = await ports.reconciliation.listPending();
  const owned = new Set(
    (await ports.funds.listByOwner(ownerId)).map((f) => f.id),
  );
  return all.filter((p) => p.fundId === null || owned.has(p.fundId));
}

/** Thủ quỹ duyệt một mục chờ: gán thành viên → tạo khoản thu (source=bank). */
export async function resolvePendingAsIncome(
  ports: AppPorts,
  ownerId: UserId,
  pendingId: string,
  memberId: MemberId,
): Promise<Transaction> {
  const pending = await ports.reconciliation.getPending(pendingId);
  if (!pending) {
    throw new DomainError("NOT_FOUND", "Không tìm thấy mục chờ đối soát.");
  }
  const member = await ports.members.getById(memberId);
  if (!member) {
    throw new DomainError("VALIDATION", "Không tìm thấy thành viên.");
  }
  await requireOwnedFund(ports, ownerId, member.fundId);

  const txn = await ports.uow.createTransaction(
    {
      fundId: member.fundId,
      type: "income",
      amount: pending.amount,
      memberId,
      paymentMethod: "transfer",
      txnDate: ports.clock.today(),
      note: "Đối soát (thủ quỹ duyệt)",
      source: "bank",
      externalRef: pending.externalRef,
    },
    ownerId,
  );
  await ports.reconciliation.resolvePending(pendingId);
  return txn;
}

/** Bỏ qua một mục chờ (không phải khoản đóng quỹ). */
export async function dismissPending(
  ports: AppPorts,
  ownerId: UserId,
  pendingId: string,
): Promise<void> {
  const pending = await ports.reconciliation.getPending(pendingId);
  if (!pending) {
    throw new DomainError("NOT_FOUND", "Không tìm thấy mục chờ đối soát.");
  }
  if (pending.fundId) await requireOwnedFund(ports, ownerId, pending.fundId);
  await ports.reconciliation.resolvePending(pendingId);
}
