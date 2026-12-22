import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Prisma } from "@prisma/client";

type CustomerInsightsProps = {
  topCustomers: Array<{
    customerName: string;
    _sum: { totalAmount: Prisma.Decimal | null };
    _count: number;
  }>;
  recentCustomers: Array<{
    id: string;
    name: string;
    phone: string | null;
    createdAt: Date;
  }>;
  formatCurrency: (value: Prisma.Decimal | string) => string;
};

export function CustomerInsights({ topCustomers, recentCustomers, formatCurrency }: CustomerInsightsProps) {
  return (
    <div className="space-y-6 p-4">
      {/* Top customers by revenue */}
      <div>
        <h4 className="mb-3 text-sm font-semibold text-slate-700">Top Customers by Revenue</h4>
        {topCustomers.length === 0 ? (
          <p className="text-sm text-slate-500">No finalized invoices yet.</p>
        ) : (
          <div className="space-y-2">
            {topCustomers.map((customer, i) => (
              <div
                key={`${customer.customerName}-${i}`}
                className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-slate-900">{customer.customerName}</div>
                    <div className="text-xs text-slate-500">{customer._count} invoice{customer._count !== 1 ? "s" : ""}</div>
                  </div>
                </div>
                <span className="text-sm font-semibold text-slate-900">
                  {formatCurrency(customer._sum.totalAmount ?? new Prisma.Decimal("0"))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent customers */}
      <div>
        <h4 className="mb-3 text-sm font-semibold text-slate-700">Recently Added Customers</h4>
        {recentCustomers.length === 0 ? (
          <p className="text-sm text-slate-500">No customers yet.</p>
        ) : (
          <div className="space-y-2">
            {recentCustomers.map((customer) => (
              <Link
                key={customer.id}
                href={`/ledger/${customer.id}`}
                className="flex items-center justify-between rounded-lg border border-slate-100 p-3 transition-colors hover:bg-slate-50"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">{customer.name}</div>
                  {customer.phone && <div className="text-xs text-slate-500">{customer.phone}</div>}
                </div>
                <Badge variant="outline" className="text-xs">
                  {customer.createdAt.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
