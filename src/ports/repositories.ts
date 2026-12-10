import type {
  Fund,
  Member,
  Transaction,
  AuditLog,
  FundId,
  MemberId,
  TxnId,
  UserId,
  Vnd,
  TxnType,
  TxnStatus,
  TxnSource,
  PaymentMethod,
  ExpenseCategory,
  PendingReconciliation,
} from "@/domain/types";
import type { TxnEditPatch } from "@/domain/transaction-rules";

// ---- Kiểu chung ----

export interface Paginated<T> {
  data: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface PageParams {
  page: number;
  pageSize: number;
}

// ---- Quỹ ----

export interface NewFund {
  ownerId: UserId;
  name: string;
  description?: string | null;
  targetPerMember?: Vnd;
}

export interface FundPatch {
  name?: string;
  description?: string | null;
  targetPerMember?: Vnd;
  bankBin?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
  transferPrefix?: string | null;
  publicEnabled?: boolean;
}

export interface FundRepository {
  create(input: NewFund): Promise<Fund>;
  getById(id: FundId): Promise<Fund | null>;
  listByOwner(ownerId: UserId): Promise<Fund[]>;
  getByMemberToken(token: string): Promise<Fund | null>;
  /** Chỉ trả về quỹ khi publicEnabled = true (FR-14.6). */
  getByPublicToken(token: string): Promise<Fund | null>;
  update(id: FundId, patch: FundPatch): Promise<Fund>;
  /** Sinh token mới cho link thành viên/công khai; token cũ mất hiệu lực ngay (FR-14.4). */
  rotateToken(id: FundId, which: "member" | "public"): Promise<Fund>;
  /** Mọi quỹ — dùng cho đối soát tự động (khớp theo tiền tố, không theo chủ sở hữu). */
  listAll(): Promise<Fund[]>;
}

// ---- Thành viên ----

export interface MemberRepository {
  listByFund(
    fundId: FundId,
    opts?: { activeOnly?: boolean },
  ): Promise<Member[]>;
  getById(id: MemberId): Promise<Member | null>;
  /** Thêm hàng loạt từ danh sách tên (đã làm sạch ở tầng ứng dụng) (FR-04.2). */
  addMany(fundId: FundId, names: string[]): Promise<Member[]>;
  update(
    id: MemberId,
    patch: { name?: string; isActive?: boolean },
  ): Promise<Member>;
  /** Chỉ xóa được khi thành viên chưa có giao dịch (BR-08) — adapter tự kiểm tra. */
  remove(id: MemberId): Promise<void>;
  hasTransactions(id: MemberId): Promise<boolean>;
}

// ---- Giao dịch (chỉ đọc; ghi đi qua UnitOfWork) ----

export interface TxnQuery {
  page?: number;
  pageSize?: number;
  type?: TxnType;
  status?: TxnStatus;
  category?: ExpenseCategory;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

/** Bộ lọc giao dịch KHÔNG kèm phân trang (dùng cho listAllByFund). */
export type TxnFilter = Omit<TxnQuery, "page" | "pageSize">;

export interface TransactionRepository {
  listByFund(fundId: FundId, q?: TxnQuery): Promise<Paginated<Transaction>>;
  /**
   * Trả TẤT CẢ giao dịch khớp bộ lọc, KHÔNG phân trang — để tính tổng/chiếu ở
   * server mà không bị cắt trang (AT-N2). Adapter Supabase tự lặp qua giới hạn
   * 1000 dòng/truy vấn của PostgREST.
   */
  listAllByFund(fundId: FundId, filter?: TxnFilter): Promise<Transaction[]>;
  getById(id: TxnId): Promise<Transaction | null>;
  // KHÔNG có delete(): không xóa được giao dịch (BR-03).
}

// ---- Nhật ký (chỉ-thêm; ghi đi qua UnitOfWork) ----

export interface AuditLogRepository {
  listByFund(fundId: FundId, page: PageParams): Promise<Paginated<AuditLog>>;
  // KHÔNG có update()/delete(): append-only (BR-04).
}

// ---- Unit of Work: ghi giao dịch + nhật ký nguyên tử (NFR-I2) ----

export interface NewTransaction {
  fundId: FundId;
  type: TxnType;
  amount: Vnd;
  memberId?: MemberId | null;
  purpose?: string | null;
  category?: ExpenseCategory | null;
  paymentMethod?: PaymentMethod | null;
  note?: string | null;
  noReceipt?: boolean;
  noReceiptReason?: string | null;
  txnDate: string;
  attachments?: { storagePath: string; sizeBytes: number }[];
  source?: TxnSource; // mặc định 'manual'
  externalRef?: string | null; // mã giao dịch ngân hàng (đối soát)
}

export type TxnPatch = TxnEditPatch;

export interface FundUnitOfWork {
  /** Tạo giao dịch + ghi nhật ký 'create' nguyên tử. */
  createTransaction(input: NewTransaction, actorId: UserId): Promise<Transaction>;
  /** Sửa giao dịch + ghi nhật ký 'update' (old/new) nguyên tử. */
  updateTransaction(
    id: TxnId,
    patch: TxnPatch,
    actorId: UserId,
  ): Promise<Transaction>;
  /** Hủy giao dịch + ghi nhật ký 'void' nguyên tử. */
  voidTransaction(
    id: TxnId,
    reason: string,
    actorId: UserId,
  ): Promise<Transaction>;
}

// ---- Đối soát tự động (US-22/FR-20) ----

export interface NewPending {
  externalRef: string;
  amount: Vnd;
  content: string;
  fundId: FundId | null;
  reason: string;
  receivedAt: Date;
}

export interface ReconciliationRepository {
  /** Đã xử lý giao dịch ngân hàng này chưa (chống trùng theo externalRef). */
  isProcessed(externalRef: string): Promise<boolean>;
  markProcessed(externalRef: string): Promise<void>;
  /** Lưu một giao dịch chưa khớp để thủ quỹ duyệt. */
  addPending(input: NewPending): Promise<PendingReconciliation>;
  listPending(): Promise<PendingReconciliation[]>;
  getPending(id: string): Promise<PendingReconciliation | null>;
  /** Xóa khỏi hàng chờ sau khi đã duyệt/bỏ qua. */
  resolvePending(id: string): Promise<void>;
}
