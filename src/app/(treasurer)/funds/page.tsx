import { redirect } from "next/navigation";
import { getPortsReady } from "@/lib/container";
import { getCurrentUser } from "@/lib/auth/session";
import { listMyFundsWithBalance } from "@/application/funds";
import { formatMoney } from "@/lib/format";
import { CreateFundForm } from "./create-fund-form";

export default async function FundsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const ports = await getPortsReady();
  const funds = await listMyFundsWithBalance(ports, user.id);

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Quỹ của tôi</h1>

        {funds.length === 0 ? (
          <div className="card p-6 text-center text-muted-foreground">
            Bạn chưa có quỹ nào. Tạo quỹ đầu tiên ở dưới.
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {funds.map(({ fund, totals }) => (
              <li key={fund.id}>
                <a
                  href={`/funds/${fund.id}`}
                  className="card flex h-full flex-col gap-3 p-4 transition hover:border-brand hover:shadow-md"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{fund.name}</p>
                    {fund.description && (
                      <p className="truncate text-sm text-muted-foreground">
                        {fund.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-auto">
                    <span className="text-xs text-muted-foreground">Số dư</span>
                    <p
                      className={`text-lg font-bold tabular-nums ${
                        totals.balance < 0 ? "text-danger" : "text-foreground"
                      }`}
                    >
                      {formatMoney(totals.balance)}
                    </p>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Tạo quỹ mới</h2>
        <div className="card p-5">
          <CreateFundForm />
        </div>
      </section>
    </div>
  );
}
