import type { Metadata } from "next";
import { getPortsReady } from "@/lib/container";
import {
  resolveFundByToken,
  getFundOverview,
} from "@/application/public-view";
import { formatMoney, formatDate } from "@/lib/format";
import { methodLabel } from "@/lib/labels";

// Trang theo token không được lập chỉ mục (NFR-S, AT-26).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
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
  const info = await resolveFundByToken(ports, token);

  if (!info) {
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

  const { fund, kind } = info;
  const overview = await getFundOverview(ports, fund.id);
  const members =
    kind === "member" ? await ports.members.listByFund(fund.id) : [];
  const memberNames = new Map(members.map((m) => [m.id, m.name]));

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
            <span className="font-semibold tracking-tight">{fund.name}</span>
          </div>
          <span className="badge">{kind === "public" ? "Công khai" : "Chỉ xem"}</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-5 py-6">
        <section className="grid grid-cols-2 gap-3">
          <Stat label="Số dư" value={formatMoney(overview.totals.balance)} />
          <Stat
            label="Đã đóng"
            value={`${overview.contributedCount}/${overview.totalMembers}`}
          />
          <Stat label="Tổng thu" value={formatMoney(overview.totals.income)} />
          <Stat label="Tổng chi" value={formatMoney(overview.totals.expense)} />
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Giao dịch gần đây</h2>
          {overview.recent.length === 0 ? (
            <p className="text-muted-foreground">Chưa có giao dịch nào.</p>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {overview.recent.map((t) => {
                const voided = t.status === "voided";
                const who =
                  t.type === "income"
                    ? kind === "member"
                      ? (memberNames.get(t.memberId!) ?? "Khoản thu")
                      : "Thành viên đóng quỹ"
                    : (t.purpose ?? "Khoản chi");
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
                        {who}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(t.txnDate)}
                        {methodLabel(t.paymentMethod)
                          ? ` · ${methodLabel(t.paymentMethod)}`
                          : ""}
                        {voided ? " · Đã hủy" : ""}
                      </p>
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

        <p className="text-center text-xs text-muted-foreground">
          Trang chỉ xem · Quỹ Minh Bạch
        </p>
      </main>
    </div>
  );
}
