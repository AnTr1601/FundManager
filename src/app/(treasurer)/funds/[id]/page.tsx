import Link from "next/link";
import { redirect } from "next/navigation";
import { getPortsReady } from "@/lib/container";
import { getCurrentUser } from "@/lib/auth/session";
import { requireOwnedFund } from "@/application/guard";
import {
  listMembersForIncome,
  getFundTransactions,
  lastExpenseCategory,
  buildMemberQRs,
  listAuditLog,
} from "@/application/transactions";
import { DomainError } from "@/domain/errors";
import type {
  AuditAction,
  ExpenseCategory,
  FundId,
  TxnId,
  TxnStatus,
  TxnType,
} from "@/domain/types";
import type { TxnFilter } from "@/ports";
import { expenseByCategory } from "@/application/charts";
import { formatMoney, formatDate } from "@/lib/format";
import { methodLabel, categoryLabel, EXPENSE_CATEGORIES } from "@/lib/labels";
import { pageSlice } from "@/lib/paginate";
import { VIETNAM_BANKS } from "@/lib/banks";
import { IncomeForm } from "./income-form";
import { ExpenseForm } from "./expense-form";
import { FundQR } from "./fund-qr";
import { CopyField } from "./copy-field";
import { ReceiptViewer } from "./receipt-viewer";
import { BankPicker } from "./bank-picker";
import { Tabs } from "./tabs";
import { listPendingForOwner } from "@/application/reconciliation";
import {
  addMembersAction,
  renameMemberAction,
  setMemberActiveAction,
  removeMemberAction,
  updateFundBankAction,
  editTxnAction,
  voidTxnAction,
  simulateBankTransferAction,
  resolvePendingAction,
  dismissPendingAction,
  rotateTokenAction,
  togglePublicAction,
} from "./actions";

const AUDIT_LABEL: Record<AuditAction, string> = {
  create: "Tạo",
  update: "Sửa",
  void: "Hủy",
};

// Khối "Mô phỏng chuyển khoản" chỉ để thử đối soát — ẩn ở bản production thật;
// đặt ENABLE_BANK_SIM=true để bật lại khi chạy bản prod local để test.
const SHOW_BANK_SIM =
  process.env.NODE_ENV !== "production" ||
  process.env.ENABLE_BANK_SIM === "true";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function firstStr(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function FundDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const ports = await getPortsReady();

  try {
    await requireOwnedFund(ports, user.id, id as FundId);
  } catch (e) {
    if (e instanceof DomainError) redirect("/funds");
    throw e;
  }
  const fund = (await ports.funds.getById(id as FundId))!;
  const members = await ports.members.listByFund(fund.id);
  const incomeMembers = await listMembersForIncome(ports, fund.id);
  const { totals, transactions } = await getFundTransactions(ports, fund.id);
  const defaultCategory = await lastExpenseCategory(ports, fund.id);
  const qr = await buildMemberQRs(ports, fund.id);
  const audit = await listAuditLog(ports, fund.id);
  const pending = (await listPendingForOwner(ports, user.id)).filter(
    (p) => p.fundId === fund.id || p.fundId === null,
  );
  const activeMembers = members.filter((m) => m.isActive);
  const today = ports.clock.today();
  const memberNames = new Map(members.map((m) => [m.id, m.name]));
  const txnWho = new Map(
    transactions.map((t) => [
      t.id,
      t.type === "income"
        ? (memberNames.get(t.memberId!) ?? "Khoản thu")
        : (t.purpose ?? "Khoản chi"),
    ]),
  );

  const sp = await searchParams;
  const err = firstStr(sp.err);
  const added = firstStr(sp.added);
  const skipped = firstStr(sp.skipped);
  const saved = firstStr(sp.saved);
  const recon = firstStr(sp.recon);

  const SAVED_MSG: Record<string, string> = {
    bank: "Đã lưu tài khoản ngân hàng.",
    link: "Đã cập nhật link chia sẻ.",
  };
  const RECON_MSG: Record<string, string> = {
    matched: "Đã tự ghi khoản thu khớp được.",
    pending: "Giao dịch chưa khớp — đã đưa vào hàng chờ đối soát.",
    duplicate: "Giao dịch đã xử lý trước đó (bỏ qua).",
    resolved: "Đã duyệt và ghi khoản thu.",
    dismissed: "Đã bỏ qua mục chờ.",
  };

  // T24: biểu đồ chi theo danh mục (từ toàn bộ giao dịch).
  const categorySlices = expenseByCategory(transactions);

  // T25: lọc + tìm (đọc từ query, trả danh sách đã lọc; số dư vẫn từ toàn bộ).
  const CATS = new Set(EXPENSE_CATEGORIES.map((c) => c.value));
  const fType = firstStr(sp.f_type);
  const fStatus = firstStr(sp.f_status);
  const fCat = firstStr(sp.f_category);
  const fFrom = firstStr(sp.f_from);
  const fTo = firstStr(sp.f_to);
  const fQ = firstStr(sp.f_q);
  const query: TxnFilter = {
    type:
      fType === "income" || fType === "expense"
        ? (fType as TxnType)
        : undefined,
    status:
      fStatus === "active" || fStatus === "voided"
        ? (fStatus as TxnStatus)
        : undefined,
    category:
      fCat && CATS.has(fCat as ExpenseCategory)
        ? (fCat as ExpenseCategory)
        : undefined,
    dateFrom: fFrom || undefined,
    dateTo: fTo || undefined,
    search: fQ || undefined,
  };
  const filtered = await ports.transactions.listAllByFund(fund.id, query);
  const isFiltered = Boolean(
    query.type ||
      query.status ||
      query.category ||
      query.dateFrom ||
      query.dateTo ||
      query.search,
  );

  // T21: phân trang danh sách giao dịch 20/trang (số dư/chart vẫn từ toàn bộ).
  const TXN_PAGE_SIZE = 20;
  const txnPage = pageSlice(filtered, Number(firstStr(sp.tp) ?? 1), TXN_PAGE_SIZE);

  // T21: chỉ resolve URL ảnh chứng từ cho các giao dịch trên trang hiện tại.
  const receiptUrls = new Map<TxnId, string[]>();
  for (const t of txnPage.items) {
    if (t.attachments.length > 0) {
      receiptUrls.set(
        t.id,
        await Promise.all(
          t.attachments.map((a) => ports.storage.signedUrl(a.storagePath)),
        ),
      );
    }
  }

  // Giữ nguyên bộ lọc khi chuyển trang, chỉ đổi `tp`.
  function txnPageHref(target: number): string {
    const qs = new URLSearchParams();
    if (fType) qs.set("f_type", fType);
    if (fStatus) qs.set("f_status", fStatus);
    if (fCat) qs.set("f_category", fCat);
    if (fFrom) qs.set("f_from", fFrom);
    if (fTo) qs.set("f_to", fTo);
    if (fQ) qs.set("f_q", fQ);
    qs.set("tp", String(target));
    return `/funds/${fund.id}?${qs.toString()}`;
  }

  // ---- Tab: Giao dịch (ghi thu/chi + biểu đồ + danh sách) ----
  const giaoDichTab = (
    <>
      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Ghi khoản thu</h2>
        {incomeMembers.length === 0 ? (
          <p className="text-foreground/60">
            Chưa có thành viên đang tham gia. Thêm thành viên ở tab “Thành viên”
            trước.
          </p>
        ) : (
          <IncomeForm fundId={fund.id} members={incomeMembers} today={today} />
        )}
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Ghi khoản chi</h2>
        <ExpenseForm
          fundId={fund.id}
          today={today}
          balance={totals.balance}
          defaultCategory={defaultCategory}
        />
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-lg font-semibold">Chi theo danh mục</h2>
        {categorySlices.length === 0 ? (
          <p className="text-muted-foreground">Chưa có khoản chi nào.</p>
        ) : (
          <ul className="space-y-2">
            {categorySlices.map((s) => (
              <li key={s.category}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{categoryLabel(s.category)}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatMoney(s.amount)} · {s.percent}%
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${s.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold">
          Giao dịch{" "}
          <span className="text-sm font-normal text-muted-foreground">
            ({filtered.length}
            {isFiltered ? `/${transactions.length}` : ""})
          </span>
        </h2>

        <form method="get" className="flex flex-wrap items-end gap-2 text-xs">
          <label>
            Loại
            <select
              name="f_type"
              defaultValue={fType ?? ""}
              className="block rounded-md border border-border bg-surface px-2 py-1"
            >
              <option value="">Tất cả</option>
              <option value="income">Thu</option>
              <option value="expense">Chi</option>
            </select>
          </label>
          <label>
            Trạng thái
            <select
              name="f_status"
              defaultValue={fStatus ?? ""}
              className="block rounded-md border border-border bg-surface px-2 py-1"
            >
              <option value="">Tất cả</option>
              <option value="active">Hiệu lực</option>
              <option value="voided">Đã hủy</option>
            </select>
          </label>
          <label>
            Danh mục
            <select
              name="f_category"
              defaultValue={fCat ?? ""}
              className="block rounded-md border border-border bg-surface px-2 py-1"
            >
              <option value="">Tất cả</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Từ ngày
            <input
              type="date"
              name="f_from"
              defaultValue={fFrom ?? ""}
              max={today}
              className="block rounded-md border border-border bg-surface px-2 py-1"
            />
          </label>
          <label>
            Đến ngày
            <input
              type="date"
              name="f_to"
              defaultValue={fTo ?? ""}
              max={today}
              className="block rounded-md border border-border bg-surface px-2 py-1"
            />
          </label>
          <label>
            Tìm
            <input
              type="search"
              name="f_q"
              defaultValue={fQ ?? ""}
              placeholder="mục đích, tên…"
              className="block rounded-md border border-border bg-surface px-2 py-1"
            />
          </label>
          <button type="submit" className="btn btn-primary btn-sm">
            Lọc
          </button>
          {isFiltered && (
            <a href={`/funds/${fund.id}`} className="btn btn-ghost btn-sm">
              Xóa lọc
            </a>
          )}
        </form>

        {filtered.length === 0 ? (
          <p className="text-muted-foreground">
            {isFiltered
              ? "Không có giao dịch khớp bộ lọc."
              : "Chưa có giao dịch nào."}
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {txnPage.items.map((t) => {
              const voided = t.status === "voided";
              const who =
                t.type === "income"
                  ? (memberNames.get(t.memberId!) ?? "Khoản thu")
                  : (t.purpose ?? "Khoản chi");
              const receipts = receiptUrls.get(t.id) ?? [];
              const meta = [
                formatDate(t.txnDate),
                t.type === "expense" ? categoryLabel(t.category) : "",
                methodLabel(t.paymentMethod),
                t.source === "bank" ? "Tự động" : "",
                t.noReceipt ? "Không có chứng từ" : "",
                !voided && t.updatedAt ? "Đã sửa" : "",
                voided ? "Đã hủy" : "",
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <li key={t.id} className="space-y-2 px-4 py-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className={`truncate font-medium ${
                          voided ? "text-muted-foreground line-through" : ""
                        }`}
                      >
                        {who}
                      </p>
                      <p className="text-xs text-muted-foreground">{meta}</p>
                    </div>
                    <span
                      className={`shrink-0 font-semibold tabular-nums ${
                        voided
                          ? "text-muted-foreground line-through"
                          : t.type === "expense"
                            ? "text-danger"
                            : "text-success"
                      }`}
                    >
                      {t.type === "income" ? "+" : "−"}
                      {formatMoney(t.amount)}
                    </span>
                  </div>

                  {receipts.length > 0 && (
                    <ReceiptViewer urls={receipts} label={who} />
                  )}

                  {!voided && (
                    <div className="flex flex-wrap gap-4 text-sm">
                      <details className="min-w-0">
                        <summary className="cursor-pointer text-foreground/60">
                          Sửa
                        </summary>
                        <form
                          action={editTxnAction}
                          className="mt-2 flex flex-wrap items-end gap-2 rounded-lg border border-foreground/10 p-3"
                        >
                          <input type="hidden" name="fundId" value={fund.id} />
                          <input type="hidden" name="txnId" value={t.id} />
                          <label className="text-xs">
                            Số tiền
                            <input
                              name="amount"
                              type="number"
                              min={1}
                              step={1}
                              defaultValue={t.amount}
                              required
                              className="block w-32 rounded-md border border-border bg-surface px-2 py-1"
                            />
                          </label>
                          <label className="text-xs">
                            Ngày
                            <input
                              name="txnDate"
                              type="date"
                              defaultValue={t.txnDate}
                              max={today}
                              required
                              className="block rounded-md border border-border bg-surface px-2 py-1"
                            />
                          </label>
                          {t.type === "expense" && (
                            <>
                              <label className="text-xs">
                                Mục đích
                                <input
                                  name="purpose"
                                  defaultValue={t.purpose ?? ""}
                                  maxLength={200}
                                  className="block rounded-md border border-border bg-surface px-2 py-1"
                                />
                              </label>
                              <label className="text-xs">
                                Danh mục
                                <select
                                  name="category"
                                  defaultValue={t.category ?? "other"}
                                  className="block rounded-md border border-border bg-surface px-2 py-1"
                                >
                                  {EXPENSE_CATEGORIES.map((c) => (
                                    <option key={c.value} value={c.value}>
                                      {c.label}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </>
                          )}
                          <label className="text-xs">
                            Ghi chú
                            <input
                              name="note"
                              defaultValue={t.note ?? ""}
                              maxLength={500}
                              className="block rounded-md border border-border bg-surface px-2 py-1"
                            />
                          </label>
                          <button type="submit" className="btn btn-primary btn-sm">
                            Lưu
                          </button>
                        </form>
                      </details>

                      <details className="min-w-0">
                        <summary className="cursor-pointer text-danger">
                          Hủy
                        </summary>
                        <form
                          action={voidTxnAction}
                          className="mt-2 flex flex-wrap items-end gap-2 rounded-lg border border-red-500/20 p-3"
                        >
                          <input type="hidden" name="fundId" value={fund.id} />
                          <input type="hidden" name="txnId" value={t.id} />
                          <label className="text-xs">
                            Lý do hủy (5–200 ký tự)
                            <input
                              name="reason"
                              required
                              minLength={5}
                              maxLength={200}
                              className="block w-64 rounded-md border border-border bg-surface px-2 py-1"
                            />
                          </label>
                          <button type="submit" className="btn btn-danger btn-sm">
                            Xác nhận hủy
                          </button>
                        </form>
                      </details>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {txnPage.totalPages > 1 && (
          <nav
            aria-label="Phân trang giao dịch"
            className="flex items-center justify-between gap-3 text-sm"
          >
            {txnPage.page > 1 ? (
              <Link
                href={txnPageHref(txnPage.page - 1)}
                className="btn btn-ghost btn-sm"
              >
                ‹ Trang trước
              </Link>
            ) : (
              <span className="btn btn-ghost btn-sm pointer-events-none opacity-40">
                ‹ Trang trước
              </span>
            )}
            <span className="tabular-nums text-muted-foreground">
              Trang {txnPage.page}/{txnPage.totalPages}
            </span>
            {txnPage.page < txnPage.totalPages ? (
              <Link
                href={txnPageHref(txnPage.page + 1)}
                className="btn btn-ghost btn-sm"
              >
                Trang sau ›
              </Link>
            ) : (
              <span className="btn btn-ghost btn-sm pointer-events-none opacity-40">
                Trang sau ›
              </span>
            )}
          </nav>
        )}
      </section>
    </>
  );

  // ---- Tab: Chờ đối soát (+ mô phỏng khi bật) ----
  const doiSoatTab = (
    <>
      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold">
          Chờ đối soát{" "}
          <span className="text-sm font-normal text-muted-foreground">
            ({pending.length})
          </span>
        </h2>
        {pending.length === 0 ? (
          <p className="text-muted-foreground">
            Không có giao dịch nào chờ đối soát.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {pending.map((p) => (
              <li key={p.id} className="space-y-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm">
                    {p.content || "(không có nội dung)"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatMoney(p.amount)} · {p.reason}
                  </p>
                </div>
                {activeMembers.length === 0 && (
                  <p className="text-xs text-amber-700 dark:text-amber-500">
                    Quỹ chưa có thành viên đang tham gia để gán. Hãy thêm thành
                    viên ở tab “Thành viên”, rồi quay lại duyệt.
                  </p>
                )}
                <div className="flex flex-wrap items-end gap-2">
                  <form
                    action={resolvePendingAction}
                    className="flex flex-wrap items-end gap-2"
                  >
                    <input type="hidden" name="fundId" value={fund.id} />
                    <input type="hidden" name="pendingId" value={p.id} />
                    <label className="text-xs">
                      Gán cho thành viên
                      <select
                        name="memberId"
                        required
                        defaultValue=""
                        disabled={activeMembers.length === 0}
                        className="block rounded-md border border-border bg-surface px-2 py-1 disabled:opacity-50"
                      >
                        <option value="" disabled>
                          {activeMembers.length === 0
                            ? "— Chưa có thành viên —"
                            : "— Chọn —"}
                        </option>
                        {activeMembers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="submit"
                      disabled={activeMembers.length === 0}
                      className="btn btn-primary btn-sm disabled:opacity-50"
                    >
                      Duyệt thành khoản thu
                    </button>
                  </form>
                  <form action={dismissPendingAction}>
                    <input type="hidden" name="fundId" value={fund.id} />
                    <input type="hidden" name="pendingId" value={p.id} />
                    <button type="submit" className="btn btn-ghost btn-sm">
                      Bỏ qua
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {SHOW_BANK_SIM && (
        <section className="card space-y-3 p-5">
          <h2 className="text-lg font-semibold">
            Mô phỏng chuyển khoản đến <span className="badge">dev</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Giả lập một giao dịch ngân hàng để thử đối soát tự động. Nội dung đúng
            dạng QR (ví dụ “{fund.transferPrefix ?? "TIỀN TỐ"} TÊN”) sẽ tự khớp;
            còn lại sẽ vào hàng chờ.
          </p>
          <form
            action={simulateBankTransferAction}
            className="flex flex-wrap items-end gap-3"
          >
            <input type="hidden" name="fundId" value={fund.id} />
            <label className="text-xs">
              Nội dung chuyển khoản
              <input
                name="content"
                placeholder={`${fund.transferPrefix ?? ""} NGUYEN AN`}
                className="block w-64 rounded-md border border-border bg-surface px-2 py-1"
              />
            </label>
            <label className="text-xs">
              Số tiền
              <input
                name="amount"
                type="number"
                min={1}
                defaultValue={100000}
                className="block w-36 rounded-md border border-border bg-surface px-2 py-1"
              />
            </label>
            <button type="submit" className="btn btn-primary btn-sm">
              Gửi giao dịch giả
            </button>
          </form>
        </section>
      )}
    </>
  );

  // ---- Tab: Thu tiền & chia sẻ (tài khoản/QR + link) ----
  const thuTienTab = (
    <>
      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Tài khoản nhận tiền (VietQR)</h2>
        <form
          action={updateFundBankAction}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <input type="hidden" name="fundId" value={fund.id} />
          <div className="space-y-1">
            <span className="block text-sm font-medium">
              Ngân hàng <span className="text-danger">*</span>
            </span>
            <BankPicker banks={VIETNAM_BANKS} defaultBin={fund.bankBin ?? ""} />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="bankAccountNumber"
              className="block text-sm font-medium"
            >
              Số tài khoản <span className="text-danger">*</span>
            </label>
            <input
              id="bankAccountNumber"
              name="bankAccountNumber"
              defaultValue={fund.bankAccountNumber ?? ""}
              required
              className="input"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="bankAccountName"
              className="block text-sm font-medium"
            >
              Tên chủ tài khoản <span className="text-danger">*</span>
            </label>
            <input
              id="bankAccountName"
              name="bankAccountName"
              defaultValue={fund.bankAccountName ?? ""}
              required
              maxLength={100}
              className="input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="transferPrefix" className="block text-sm font-medium">
              Tiền tố nội dung{" "}
              <span className="text-muted-foreground">(tùy chọn)</span>
            </label>
            <input
              id="transferPrefix"
              name="transferPrefix"
              defaultValue={fund.transferPrefix ?? ""}
              maxLength={20}
              placeholder="VD: QUY12A1"
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary">
              Lưu tài khoản
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <h3 className="font-medium">Mã QR đóng tiền (chung cho cả nhóm)</h3>
          {qr.configured && qr.fundQr ? (
            <FundQR content={qr.fundQr.content} payload={qr.fundQr.payload} />
          ) : (
            <p className="text-foreground/60">
              Chưa gắn tài khoản ngân hàng. Điền thông tin ở trên và lưu để hiện
              mã QR đóng tiền cho cả nhóm.
            </p>
          )}
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Link chia sẻ</h2>

        <div className="space-y-2">
          <CopyField
            label="Link cho thành viên (xem, không cần đăng nhập)"
            path={`/f/${fund.memberToken}`}
          />
          <form action={rotateTokenAction}>
            <input type="hidden" name="fundId" value={fund.id} />
            <input type="hidden" name="which" value="member" />
            <button type="submit" className="btn btn-ghost btn-sm">
              Tạo link mới (vô hiệu link cũ)
            </button>
          </form>
        </div>

        <div className="space-y-2 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="label mb-0">Link công khai</span>
            <form action={togglePublicAction}>
              <input type="hidden" name="fundId" value={fund.id} />
              <input
                type="hidden"
                name="enabled"
                value={fund.publicEnabled ? "false" : "true"}
              />
              <button type="submit" className="btn btn-ghost btn-sm">
                {fund.publicEnabled ? "Đang bật — Tắt" : "Đang tắt — Bật"}
              </button>
            </form>
          </div>
          {fund.publicEnabled ? (
            <div className="space-y-2">
              <CopyField
                label="Link công khai (ẩn tên thành viên & chứng từ)"
                path={`/f/${fund.publicToken}`}
              />
              <form action={rotateTokenAction}>
                <input type="hidden" name="fundId" value={fund.id} />
                <input type="hidden" name="which" value="public" />
                <button type="submit" className="btn btn-ghost btn-sm">
                  Tạo link mới (vô hiệu link cũ)
                </button>
              </form>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Đang tắt. Bật để chia sẻ cho người ngoài — bản công khai sẽ ẩn tên
              thành viên và chứng từ.
            </p>
          )}
        </div>
      </section>
    </>
  );

  // ---- Tab: Thành viên (danh sách + thêm) ----
  const thanhVienTab = (
    <>
      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold">
          Thành viên{" "}
          <span className="text-sm font-normal text-muted-foreground">
            ({members.length})
          </span>
        </h2>

        {members.length === 0 ? (
          <p className="text-foreground/60">
            Chưa có thành viên. Dán danh sách tên ở dưới.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {members.map((m) => (
              <li
                key={m.id}
                className="flex flex-wrap items-center gap-2 px-3 py-2"
              >
                <form
                  action={renameMemberAction}
                  className="flex min-w-0 flex-1 items-center gap-2"
                >
                  <input type="hidden" name="fundId" value={fund.id} />
                  <input type="hidden" name="memberId" value={m.id} />
                  <input
                    name="name"
                    defaultValue={m.name}
                    required
                    maxLength={100}
                    aria-label={`Tên thành viên ${m.name}`}
                    className={`min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 hover:border-foreground/15 focus:border-foreground/30 focus-visible:outline-none ${
                      m.isActive ? "" : "text-muted-foreground line-through"
                    }`}
                  />
                  <button
                    type="submit"
                    className="rounded-md px-2 py-1 text-sm text-foreground/60 hover:bg-foreground/10"
                  >
                    Lưu
                  </button>
                </form>

                {!m.isActive && (
                  <span className="rounded bg-foreground/10 px-2 py-0.5 text-xs text-foreground/60">
                    Ngưng
                  </span>
                )}

                <form action={setMemberActiveAction}>
                  <input type="hidden" name="fundId" value={fund.id} />
                  <input type="hidden" name="memberId" value={m.id} />
                  <input
                    type="hidden"
                    name="active"
                    value={m.isActive ? "false" : "true"}
                  />
                  <button
                    type="submit"
                    className="rounded-md px-2 py-1 text-sm text-foreground/60 hover:bg-foreground/10"
                  >
                    {m.isActive ? "Ngưng" : "Mở lại"}
                  </button>
                </form>

                <form action={removeMemberAction}>
                  <input type="hidden" name="fundId" value={fund.id} />
                  <input type="hidden" name="memberId" value={m.id} />
                  <button
                    type="submit"
                    className="rounded-md px-2 py-1 text-sm text-danger hover:bg-red-500/10"
                  >
                    Xóa
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Thêm thành viên</h2>
        <form action={addMembersAction} className="space-y-3">
          <input type="hidden" name="fundId" value={fund.id} />
          <div className="space-y-1">
            <label htmlFor="names" className="block text-sm font-medium">
              Dán danh sách — mỗi dòng một tên
            </label>
            <textarea
              id="names"
              name="names"
              rows={5}
              placeholder={"Nguyễn An\nTrần Bình\nLê Chi"}
              className="input"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="allowDuplicates" />
            Cho phép thêm cả tên trùng
          </label>
          <button type="submit" className="btn btn-primary">
            Thêm thành viên
          </button>
        </form>
      </section>
    </>
  );

  // ---- Tab: Nhật ký thay đổi ----
  const nhatKyTab = (
    <section className="card space-y-4 p-5">
      <h2 className="text-lg font-semibold">
        Nhật ký thay đổi{" "}
        <span className="text-sm font-normal text-muted-foreground">
          ({audit.length})
        </span>
      </h2>
      {audit.length === 0 ? (
        <p className="text-foreground/60">Chưa có thay đổi nào.</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border text-sm">
          {audit.map((a) => (
            <li
              key={a.id}
              className="flex items-center justify-between gap-3 px-4 py-2"
            >
              <span>
                <span className="font-medium">{AUDIT_LABEL[a.action]}</span>
                {" · "}
                {txnWho.get(a.transactionId) ?? "Giao dịch"}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatDate(a.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/funds"
          className="text-sm text-muted-foreground hover:underline"
        >
          ← Quỹ của tôi
        </Link>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight">{fund.name}</h1>
          <span
            className={`text-lg font-semibold tabular-nums ${
              totals.balance < 0 ? "text-danger" : "text-foreground"
            }`}
          >
            Số dư: {formatMoney(totals.balance)}
          </span>
        </div>
      </div>

      {err && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-700"
        >
          {err}
        </p>
      )}
      {added !== undefined && (
        <p
          role="status"
          className="rounded-lg border border-green-500/40 bg-green-500/10 px-4 py-2 text-sm text-success"
        >
          Đã thêm {added} thành viên
          {skipped && Number(skipped) > 0 ? `, bỏ qua ${skipped} tên trùng` : ""}.
        </p>
      )}
      {saved && SAVED_MSG[saved] && (
        <p
          role="status"
          className="rounded-lg border border-green-500/40 bg-green-500/10 px-4 py-2 text-sm text-success"
        >
          {SAVED_MSG[saved]}
        </p>
      )}
      {recon && RECON_MSG[recon] && (
        <p
          role="status"
          className="rounded-lg border border-brand/40 bg-brand/10 px-4 py-2 text-sm"
        >
          {RECON_MSG[recon]}
        </p>
      )}

      <Tabs
        tabs={[
          { id: "giao-dich", label: "Giao dịch", content: giaoDichTab },
          {
            id: "doi-soat",
            label: "Chờ đối soát",
            badge: pending.length,
            content: doiSoatTab,
          },
          { id: "thu-tien", label: "Thu tiền & chia sẻ", content: thuTienTab },
          {
            id: "thanh-vien",
            label: "Thành viên",
            badge: members.length,
            content: thanhVienTab,
          },
          {
            id: "nhat-ky",
            label: "Nhật ký",
            badge: audit.length,
            content: nhatKyTab,
          },
        ]}
      />
    </div>
  );
}
