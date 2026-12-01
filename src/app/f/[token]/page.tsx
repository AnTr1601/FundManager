import type { Metadata } from "next";
import { getPortsReady } from "@/lib/container";
import { buildTokenView } from "@/application/public-view";
import { formatMoney, formatDate } from "@/lib/format";
import { methodLabel, categoryLabel } from "@/lib/labels";
import type { AuditAction } from "@/domain/types";
import type { MemberPaymentStatus } from "@/domain/payment-status";
import { CopyUnpaidButton } from "./copy-unpaid";

// Trang theo token không được lập chỉ mục (AT-26).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const AUDIT_LABEL: Record<AuditAction, string> = {
  create: "Tạo",
  update: "Sửa",
  void: "Hủy",
};

const STATUS_LABEL: Record<MemberPaymentStatus, string> = {
  paid: "Đã đủ",
  partial: "Thiếu",
  unpaid: "Chưa đóng",
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

export default async function TokenViewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const ports = await getPortsReady();
  const view = await buildTokenView(ports, token);

  if (!view) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-3 px-5 py-16 text-center">
        <h1 className="text-xl font-bold tracking-tight">
          Link không còn hiệu lực
        </h1>
        <p className="text-muted-foreground">
          Link này đã bị thu hồi hoặc đang tắt. Hãy xin lại link mới từ thủ quỹ.
        </p>
      </main>
    );
  }

  const isPublic = view.kind === "public";

  return (
    <div className="min-h-full">
      <header className="border-b border-border bg-surface/85 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-2">
            <span
              aria-hidden
              className="grid h-7 w-7 place-items-center rounded-lg bg-brand font-bold text-brand-foreground"
            >
              Q
            </span>
            <span className="font-semibold tracking-tight">
              {view.fundName}
            </span>
          </div>
          <span className="badge">{isPublic ? "Công khai" : "Chỉ xem"}</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-5 py-6">
        <section className="grid grid-cols-2 gap-3">
          <Stat label="Số dư" value={formatMoney(view.totals.balance)} />
          <Stat
            label="Đã đóng"
            value={`${view.contributedCount}/${view.totalMembers}`}
          />
          <Stat label="Tổng thu" value={formatMoney(view.totals.income)} />
          <Stat label="Tổng chi" value={formatMoney(view.totals.expense)} />
        </section>

        {isPublic && (
          <p className="rounded-lg border border-border bg-muted px-4 py-2 text-sm text-muted-foreground">
            Đây là bản công khai — ẩn tên thành viên, ghi chú và ảnh chứng từ.
          </p>
        )}

        {/* ---- T20: Thành viên đã/chưa đóng (chỉ link thành viên) ---- */}
        {!isPublic && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Thành viên</h2>
              <CopyUnpaidButton names={view.unpaidNames} />
            </div>
            {view.members.length === 0 ? (
              <p className="text-muted-foreground">Chưa có thành viên.</p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {view.members.map((m) => (
                  <li
                    key={m.name}
                    className="flex items-center justify-between gap-3 px-4 py-2"
                  >
                    <span className="truncate font-medium">{m.name}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-sm tabular-nums text-muted-foreground">
                        {formatMoney(m.paid)}
                      </span>
                      {m.status && (
                        <span
                          className={`badge ${
                            m.status === "paid"
                              ? "text-success"
                              : m.status === "unpaid"
                                ? "text-danger"
                                : ""
                          }`}
                        >
                          {STATUS_LABEL[m.status]}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* ---- T21: Danh sách giao dịch ---- */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">
            Giao dịch{" "}
            <span className="text-sm font-normal text-muted-foreground">
              ({view.transactions.length})
            </span>
          </h2>
          {view.transactions.length === 0 ? (
            <p className="text-muted-foreground">Chưa có giao dịch nào.</p>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {view.transactions.map((t) => {
                const voided = t.status === "voided";
                const meta = [
                  formatDate(t.txnDate),
                  t.type === "expense" ? categoryLabel(t.category) : "",
                  methodLabel(t.method),
                  t.source === "bank" ? "Tự động" : "",
                  !isPublic && t.noReceipt ? "Không có chứng từ" : "",
                  !isPublic && t.attachmentCount > 0
                    ? `${t.attachmentCount} ảnh`
                    : "",
                  !voided && t.edited ? "Đã sửa" : "",
                  voided ? "Đã hủy" : "",
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-3 px-4 py-2"
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate font-medium ${
                          voided ? "text-muted-foreground line-through" : ""
                        }`}
                      >
                        {t.label}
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
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* ---- T22: Nhật ký (chỉ link thành viên) ---- */}
        {!isPublic && view.audit.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Nhật ký thay đổi</h2>
            <ul className="divide-y divide-border rounded-xl border border-border text-sm">
              {view.audit.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-3 px-4 py-2"
                >
                  <span>
                    <span className="font-medium">{AUDIT_LABEL[a.action]}</span>
                    {" · "}
                    {a.label}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDate(a.at)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-center text-xs text-muted-foreground">
          Trang chỉ xem · Quỹ Minh Bạch
        </p>
      </main>
    </div>
  );
}
