import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Prisma } from "@prisma/client";

type LedgerInsightsProps = {
  recentEntries: Array<{
    id: string;
    type: "DEBIT" | "CREDIT";
    description: string;
    debitAmount: Prisma.Decimal;
    creditAmount: Prisma.Decimal;
    date: Date;
    ledger: { customer: { name: string } };
  }>;
  topDueLedgers: Array<{
    customerId: string;
    currentBalance: Prisma.Decimal;
    customer: { name: string };
  }>;
  formatCurrency: (value: Prisma.Decimal | string) => string;
};

export function LedgerInsights({ recentEntries, topDueLedgers, formatCurrency }: LedgerInsightsProps) {
  return (
    <div className="space-y-6 p-4">
      {/* Outstanding balances */}
      <div>
        <h4 className="mb-3 text-sm font-semibold text-slate-700">Highest Outstanding Balances</h4>
        {topDueLedgers.length === 0 ? (
          <p className="text-sm text-slate-500">No outstanding balances.</p>
        ) : (
          <div className="space-y-2">
            {topDueLedgers.map((ledger) => (
              <Link
                key={ledger.customerId}
                href={`/ledger/${ledger.customerId}`}
                className="flex items-center justify-between rounded-lg border border-slate-100 p-3 transition-colors hover:bg-slate-50"
              >
                <div className="text-sm font-medium text-slate-900">{ledger.customer.name}</div>
                <span className="text-sm font-semibold text-amber-700">
                  {formatCurrency(ledger.currentBalance)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Recent transactions */}
      <div>
        <h4 className="mb-3 text-sm font-semibold text-slate-700">Recent Ledger Transactions</h4>
        {recentEntries.length === 0 ? (
          <p className="text-sm text-slate-500">No ledger transactions yet.</p>
        ) : (
          <div className="space-y-2">
            {recentEntries.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900">{entry.ledger.customer.name}</div>
                  <div className="truncate text-xs text-slate-500">{entry.description}</div>
                </div>
                <div className="shrink-0 text-right">
                  <Badge
                    variant="outline"
                    className={
                      entry.type === "DEBIT"
                        ? "border-blue-200 bg-blue-50 text-blue-700"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700"
                    }
                  >
                    {entry.type}
                  </Badge>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    {formatCurrency(entry.type === "DEBIT" ? entry.debitAmount : entry.creditAmount)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
