import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AppPorts,
  NewFund,
  FundPatch,
  NewTransaction,
  TxnPatch,
  TxnQuery,
  NewPending,
  Paginated,
  PageParams,
} from "@/ports";
import type {
  Fund,
  Member,
  Transaction,
  Attachment,
  AuditLog,
  PendingReconciliation,
  FundId,
  MemberId,
  TxnId,
  UserId,
} from "@/domain/types";
import { DomainError } from "@/domain/errors";
import { assertValidAmount } from "@/domain/money";
import { editTransaction, voidTransaction } from "@/domain/transaction-rules";
import {
  systemClock,
  uuidGenerator,
  secureTokenGenerator,
} from "../in-memory/store";

const RECEIPTS_BUCKET = "receipts";

type Row = Record<string, unknown>;

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  if (res.data == null) {
    throw new DomainError("NOT_FOUND", "Không tìm thấy dữ liệu.");
  }
  return res.data;
}

// ---- helpers ép kiểu ----
const S = (v: unknown): string => v as string;
const SorNull = (v: unknown): string | null => (v == null ? null : (v as string));
const B = (v: unknown): boolean => Boolean(v);
const D = (v: unknown): Date => new Date(v as string);
const DorNull = (v: unknown): Date | null =>
  v == null ? null : new Date(v as string);
/** bigint từ Postgres (PostgREST có thể trả string); chặn vượt ngưỡng an toàn. */
const N = (v: unknown): number => {
  const n = typeof v === "string" ? Number(v) : (v as number);
  if (!Number.isSafeInteger(n)) {
    throw new DomainError("VALIDATION", "Số vượt ngưỡng an toàn (bigint).");
  }
  return n;
};

function toFund(r: Row): Fund {
  return {
    id: r.id as FundId,
    ownerId: r.owner_id as UserId,
    name: S(r.name),
    description: SorNull(r.description),
    targetPerMember: N(r.target_per_member),
    bankBin: SorNull(r.bank_bin),
    bankAccountNumber: SorNull(r.bank_account_number),
    bankAccountName: SorNull(r.bank_account_name),
    transferPrefix: SorNull(r.transfer_prefix),
    memberToken: S(r.member_token),
    publicToken: S(r.public_token),
    publicEnabled: B(r.public_enabled),
    createdAt: D(r.created_at),
  };
}

function toMember(r: Row): Member {
  return {
    id: r.id as MemberId,
    fundId: r.fund_id as FundId,
    name: S(r.name),
    isActive: B(r.is_active),
    createdAt: D(r.created_at),
  };
}

function toAttachment(r: Row): Attachment {
  return {
    id: S(r.id),
    storagePath: S(r.storage_path),
    sizeBytes: N(r.size_bytes),
    createdAt: D(r.created_at),
  };
}

function toTxn(r: Row): Transaction {
  const atts = (r.attachments as Row[] | undefined) ?? [];
  return {
    id: r.id as TxnId,
    fundId: r.fund_id as FundId,
    type: r.type as Transaction["type"],
    amount: N(r.amount),
    memberId: (r.member_id as MemberId | null) ?? null,
    purpose: SorNull(r.purpose),
    category: (r.category as Transaction["category"]) ?? null,
    paymentMethod: (r.payment_method as Transaction["paymentMethod"]) ?? null,
    note: SorNull(r.note),
    noReceipt: B(r.no_receipt),
    noReceiptReason: SorNull(r.no_receipt_reason),
    txnDate: S(r.txn_date),
    status: r.status as Transaction["status"],
    voidReason: SorNull(r.void_reason),
    voidedBy: (r.voided_by as UserId | null) ?? null,
    voidedAt: DorNull(r.voided_at),
    createdBy: r.created_by as UserId,
    createdAt: D(r.created_at),
    updatedAt: DorNull(r.updated_at),
    attachments: atts.map(toAttachment),
    source: r.source as Transaction["source"],
    externalRef: SorNull(r.external_ref),
  };
}

function toAudit(r: Row): AuditLog {
  return {
    id: N(r.id),
    fundId: r.fund_id as FundId,
    transactionId: r.transaction_id as TxnId,
    action: r.action as AuditLog["action"],
    oldData: r.old_data ?? null,
    newData: r.new_data,
    actorId: r.actor_id as UserId,
    createdAt: D(r.created_at),
  };
}

function toPending(r: Row): PendingReconciliation {
  return {
    id: S(r.id),
    externalRef: S(r.external_ref),
    amount: N(r.amount),
    content: S(r.content),
    fundId: (r.fund_id as FundId | null) ?? null,
    reason: S(r.reason),
    receivedAt: D(r.received_at),
    createdAt: D(r.created_at),
  };
}

function paginate<T>(
  data: T[],
  total: number,
  page: number,
  pageSize: number,
): Paginated<T> {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return { data, page, pageSize, totalItems: total, totalPages };
}

function adminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Thiếu NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY cho DATA_BACKEND=supabase.",
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

/**
 * Adapter Supabase: hiện thực đủ AppPorts qua service_role (bỏ qua RLS; quyền
 * đã được kiểm ở tầng ứng dụng). Audit do trigger DB sinh (không ghi tay).
 */
export function createSupabasePorts(
  client: SupabaseClient = adminClient(),
): AppPorts {
  const db = client;
  const clock = systemClock;
  const ids = uuidGenerator;
  const tokens = secureTokenGenerator;

  async function fetchTxn(id: TxnId): Promise<Transaction> {
    const { data } = await db
      .from("transactions")
      .select("*, attachments(*)")
      .eq("id", id)
      .maybeSingle();
    if (!data) throw new DomainError("NOT_FOUND", "Không tìm thấy giao dịch.");
    return toTxn(data as Row);
  }

  return {
    funds: {
      async create(input: NewFund) {
        const row = must(
          await db
            .from("funds")
            .insert({
              owner_id: input.ownerId,
              name: input.name,
              description: input.description ?? null,
              target_per_member: input.targetPerMember ?? 0,
              member_token: tokens.secureToken(),
              public_token: tokens.secureToken(),
            })
            .select()
            .single(),
        ) as Row;
        return toFund(row);
      },
      async getById(id) {
        const { data } = await db
          .from("funds")
          .select()
          .eq("id", id)
          .maybeSingle();
        return data ? toFund(data as Row) : null;
      },
      async listByOwner(ownerId) {
        const data = must(
          await db
            .from("funds")
            .select()
            .eq("owner_id", ownerId)
            .order("created_at", { ascending: false }),
        ) as Row[];
        return data.map(toFund);
      },
      async getByMemberToken(token) {
        const { data } = await db
          .from("funds")
          .select()
          .eq("member_token", token)
          .maybeSingle();
        return data ? toFund(data as Row) : null;
      },
      async getByPublicToken(token) {
        const { data } = await db
          .from("funds")
          .select()
          .eq("public_token", token)
          .eq("public_enabled", true)
          .maybeSingle();
        return data ? toFund(data as Row) : null;
      },
      async update(id, patch: FundPatch) {
        const upd: Row = {};
        if (patch.name !== undefined) upd.name = patch.name;
        if (patch.description !== undefined) upd.description = patch.description;
        if (patch.targetPerMember !== undefined)
          upd.target_per_member = patch.targetPerMember;
        if (patch.bankBin !== undefined) upd.bank_bin = patch.bankBin;
        if (patch.bankAccountNumber !== undefined)
          upd.bank_account_number = patch.bankAccountNumber;
        if (patch.bankAccountName !== undefined)
          upd.bank_account_name = patch.bankAccountName;
        if (patch.transferPrefix !== undefined)
          upd.transfer_prefix = patch.transferPrefix;
        if (patch.publicEnabled !== undefined)
          upd.public_enabled = patch.publicEnabled;
        const row = must(
          await db.from("funds").update(upd).eq("id", id).select().single(),
        ) as Row;
        return toFund(row);
      },
      async rotateToken(id, which) {
        const col = which === "member" ? "member_token" : "public_token";
        const row = must(
          await db
            .from("funds")
            .update({ [col]: tokens.secureToken() })
            .eq("id", id)
            .select()
            .single(),
        ) as Row;
        return toFund(row);
      },
      async listAll() {
        const data = must(await db.from("funds").select()) as Row[];
        return data.map(toFund);
      },
    },

    members: {
      async listByFund(fundId, opt) {
        let q = db.from("members").select().eq("fund_id", fundId);
        if (opt?.activeOnly) q = q.eq("is_active", true);
        const data = must(
          await q.order("created_at", { ascending: true }),
        ) as Row[];
        return data.map(toMember);
      },
      async getById(id) {
        const { data } = await db
          .from("members")
          .select()
          .eq("id", id)
          .maybeSingle();
        return data ? toMember(data as Row) : null;
      },
      async addMany(fundId, names) {
        if (names.length === 0) return [];
        const rows = must(
          await db
            .from("members")
            .insert(names.map((name) => ({ fund_id: fundId, name })))
            .select(),
        ) as Row[];
        return rows.map(toMember);
      },
      async update(id, patch) {
        const upd: Row = {};
        if (patch.name !== undefined) upd.name = patch.name;
        if (patch.isActive !== undefined) upd.is_active = patch.isActive;
        const row = must(
          await db.from("members").update(upd).eq("id", id).select().single(),
        ) as Row;
        return toMember(row);
      },
      async hasTransactions(id) {
        const { count } = await db
          .from("transactions")
          .select("id", { count: "exact", head: true })
          .eq("member_id", id);
        return (count ?? 0) > 0;
      },
      async remove(id) {
        const { count } = await db
          .from("transactions")
          .select("id", { count: "exact", head: true })
          .eq("member_id", id);
        if ((count ?? 0) > 0) {
          throw new DomainError(
            "CONFLICT",
            'Thành viên đã có giao dịch, không xóa được. Hãy dùng "Ngưng tham gia".',
          );
        }
        const { error } = await db.from("members").delete().eq("id", id);
        if (error) throw new Error(`Supabase: ${error.message}`);
      },
    },

    transactions: {
      async listByFund(fundId, q: TxnQuery = {}) {
        const page = q.page ?? 1;
        const pageSize = q.pageSize ?? 20;
        let query = db
          .from("transactions")
          .select("*, attachments(*)", { count: "exact" })
          .eq("fund_id", fundId);
        if (q.type) query = query.eq("type", q.type);
        if (q.status) query = query.eq("status", q.status);
        if (q.category) query = query.eq("category", q.category);
        if (q.dateFrom) query = query.gte("txn_date", q.dateFrom);
        if (q.dateTo) query = query.lte("txn_date", q.dateTo);
        if (q.search) {
          const like = `%${q.search}%`;
          query = query.or(`purpose.ilike.${like},note.ilike.${like}`);
        }
        const from = (page - 1) * pageSize;
        const { data, count, error } = await query
          .order("txn_date", { ascending: false })
          .order("created_at", { ascending: false })
          .range(from, from + pageSize - 1);
        if (error) throw new Error(`Supabase: ${error.message}`);
        return paginate(
          (data as Row[]).map(toTxn),
          count ?? 0,
          page,
          pageSize,
        );
      },
      async listAllByFund(fundId, filter = {}) {
        const CHUNK = 1000; // giới hạn mặc định mỗi truy vấn PostgREST
        const all: Transaction[] = [];
        for (let from = 0; ; from += CHUNK) {
          let query = db
            .from("transactions")
            .select("*, attachments(*)")
            .eq("fund_id", fundId);
          if (filter.type) query = query.eq("type", filter.type);
          if (filter.status) query = query.eq("status", filter.status);
          if (filter.category) query = query.eq("category", filter.category);
          if (filter.dateFrom) query = query.gte("txn_date", filter.dateFrom);
          if (filter.dateTo) query = query.lte("txn_date", filter.dateTo);
          if (filter.search) {
            const like = `%${filter.search}%`;
            query = query.or(`purpose.ilike.${like},note.ilike.${like}`);
          }
          const { data, error } = await query
            .order("txn_date", { ascending: false })
            .order("created_at", { ascending: false })
            .range(from, from + CHUNK - 1);
          if (error) throw new Error(`Supabase: ${error.message}`);
          const rows = (data as Row[]).map(toTxn);
          all.push(...rows);
          if (rows.length < CHUNK) break; // hết dữ liệu
        }
        return all;
      },
      async getById(id) {
        const { data } = await db
          .from("transactions")
          .select("*, attachments(*)")
          .eq("id", id)
          .maybeSingle();
        return data ? toTxn(data as Row) : null;
      },
    },

    auditLogs: {
      async listByFund(fundId, page: PageParams) {
        const from = (page.page - 1) * page.pageSize;
        const { data, count, error } = await db
          .from("audit_logs")
          .select("*", { count: "exact" })
          .eq("fund_id", fundId)
          .order("id", { ascending: false })
          .range(from, from + page.pageSize - 1);
        if (error) throw new Error(`Supabase: ${error.message}`);
        return paginate(
          (data as Row[]).map(toAudit),
          count ?? 0,
          page.page,
          page.pageSize,
        );
      },
    },

    uow: {
      async createTransaction(input: NewTransaction, actorId: UserId) {
        assertValidAmount(input.amount);
        const row = must(
          await db
            .from("transactions")
            .insert({
              fund_id: input.fundId,
              type: input.type,
              amount: input.amount,
              member_id: input.memberId ?? null,
              purpose: input.purpose ?? null,
              category: input.category ?? null,
              payment_method: input.paymentMethod ?? null,
              note: input.note ?? null,
              no_receipt: input.noReceipt ?? false,
              no_receipt_reason: input.noReceiptReason ?? null,
              txn_date: input.txnDate,
              created_by: actorId,
              source: input.source ?? "manual",
              external_ref: input.externalRef ?? null,
            })
            .select()
            .single(),
        ) as Row;
        const txnId = row.id as TxnId;
        const attInputs = input.attachments ?? [];
        if (attInputs.length > 0) {
          const { error } = await db.from("attachments").insert(
            attInputs.map((a) => ({
              transaction_id: txnId,
              storage_path: a.storagePath,
              size_bytes: a.sizeBytes,
            })),
          );
          if (error) throw new Error(`Supabase: ${error.message}`);
        }
        return fetchTxn(txnId);
      },

      async updateTransaction(id: TxnId, patch: TxnPatch, actorId: UserId) {
        const current = await fetchTxn(id);
        if (patch.amount !== undefined) assertValidAmount(patch.amount);
        const next = editTransaction(current, patch, clock.now());
        const upd: Row = {
          amount: next.amount,
          member_id: next.memberId,
          purpose: next.purpose,
          category: next.category,
          payment_method: next.paymentMethod,
          note: next.note,
          no_receipt: next.noReceipt,
          no_receipt_reason: next.noReceiptReason,
          txn_date: next.txnDate,
          updated_at: next.updatedAt?.toISOString() ?? null,
          updated_by: actorId,
        };
        const { error } = await db
          .from("transactions")
          .update(upd)
          .eq("id", id);
        if (error) throw new Error(`Supabase: ${error.message}`);
        return fetchTxn(id);
      },

      async voidTransaction(id: TxnId, reason: string, actorId: UserId) {
        const current = await fetchTxn(id);
        const voided = voidTransaction(current, {
          reason,
          actorId,
          now: clock.now(),
        });
        const { error } = await db
          .from("transactions")
          .update({
            status: "voided",
            void_reason: voided.voidReason,
            voided_by: actorId,
            voided_at: voided.voidedAt?.toISOString() ?? null,
          })
          .eq("id", id);
        if (error) throw new Error(`Supabase: ${error.message}`);
        return fetchTxn(id);
      },
    },

    storage: {
      async put(fundId, bytes, contentType) {
        const storagePath = `${fundId}/${ids.uuid()}`;
        const { error } = await db.storage
          .from(RECEIPTS_BUCKET)
          .upload(storagePath, bytes, { contentType, upsert: false });
        if (error) throw new Error(`Supabase storage: ${error.message}`);
        const size = typeof bytes.size === "number" ? bytes.size : 0;
        return { storagePath, sizeBytes: size };
      },
      async signedUrl(storagePath, ttlSeconds = 3600) {
        const { data, error } = await db.storage
          .from(RECEIPTS_BUCKET)
          .createSignedUrl(storagePath, ttlSeconds);
        if (error || !data) {
          throw new Error(`Supabase storage: ${error?.message ?? "no url"}`);
        }
        return data.signedUrl;
      },
    },

    reconciliation: {
      async isProcessed(externalRef) {
        const { count } = await db
          .from("processed_bank_refs")
          .select("external_ref", { count: "exact", head: true })
          .eq("external_ref", externalRef);
        return (count ?? 0) > 0;
      },
      async markProcessed(externalRef) {
        const { error } = await db
          .from("processed_bank_refs")
          .upsert({ external_ref: externalRef }, { onConflict: "external_ref" });
        if (error) throw new Error(`Supabase: ${error.message}`);
      },
      async addPending(input: NewPending) {
        const row = must(
          await db
            .from("pending_reconciliations")
            .insert({
              external_ref: input.externalRef,
              amount: input.amount,
              content: input.content,
              fund_id: input.fundId,
              reason: input.reason,
              received_at: input.receivedAt.toISOString(),
            })
            .select()
            .single(),
        ) as Row;
        return toPending(row);
      },
      async listPending() {
        const data = must(
          await db
            .from("pending_reconciliations")
            .select()
            .order("created_at", { ascending: false }),
        ) as Row[];
        return data.map(toPending);
      },
      async getPending(id) {
        const { data } = await db
          .from("pending_reconciliations")
          .select()
          .eq("id", id)
          .maybeSingle();
        return data ? toPending(data as Row) : null;
      },
      async resolvePending(id) {
        const { error } = await db
          .from("pending_reconciliations")
          .delete()
          .eq("id", id);
        if (error) throw new Error(`Supabase: ${error.message}`);
      },
    },

    clock,
    ids,
    tokens,
  };
}
