import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Prisma } from "@prisma/client";

type AlertItem = {
  type: "OUT_OF_STOCK" | "LOW_STOCK" | "PENDING_PAYMENT" | "HIGH_DUE";
  title: string;
  description: string;
  link: string;
  priority: "high" | "medium" | "low";
};

type SmartAlertsProps = {
  outOfStockItems: Array<{ id: string; materialName: string; unit: string }>;
  lowStockItems: Array<{ id: string; materialName: string; balance: Prisma.Decimal; minimumStock: Prisma.Decimal; unit: string }>;
  pendingPayments: Prisma.Decimal;
  topDueLedgers: Array<{ customerId: string; currentBalance: Prisma.Decimal; customer: { name: string } }>;
  formatCurrency: (value: Prisma.Decimal | string) => string;
};

export function SmartAlerts({
  outOfStockItems,
  lowStockItems,
  pendingPayments,
  topDueLedgers,
  formatCurrency,
}: SmartAlertsProps) {
  const alerts: AlertItem[] = [];

  for (const item of outOfStockItems.slice(0, 3)) {
    alerts.push({
      type: "OUT_OF_STOCK",
      title: `${item.materialName} is out of stock`,
      description: `Requires immediate restocking (${item.unit})`,
      link: `/stock/${item.id}`,
      priority: "high",
    });
  }

  for (const item of lowStockItems.slice(0, 3)) {
    alerts.push({
      type: "LOW_STOCK",
      title: `${item.materialName} is below minimum`,
      description: `Balance: ${item.balance.toFixed(3)} ${item.unit} (min: ${item.minimumStock.toFixed(3)})`,
      link: `/stock/${item.id}`,
      priority: "medium",
    });
  }

  if (pendingPayments.greaterThan(0)) {
    alerts.push({
      type: "PENDING_PAYMENT",
      title: "Pending invoice payments",
      description: `${formatCurrency(pendingPayments)} total outstanding from finalized invoices`,
      link: "/invoices",
      priority: "medium",
    });
  }

  for (const ledger of topDueLedgers.slice(0, 2)) {
    alerts.push({
      type: "HIGH_DUE",
      title: `${ledger.customer.name} has high outstanding balance`,
      description: `Due: ${formatCurrency(ledger.currentBalance)}`,
      link: `/ledger/${ledger.customerId}`,
      priority: "medium",
    });
  }

  if (alerts.length === 0) {
    return <div className="p-6 text-center text-sm text-slate-500">No urgent alerts. All systems healthy.</div>;
  }

  const priorityStyles = {
    high: "border-red-200 bg-red-50",
    medium: "border-amber-200 bg-amber-50",
    low: "border-slate-200 bg-slate-50",
  };

  const priorityBadge = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="space-y-2 p-4">
      {alerts.map((alert, i) => (
        <Link
          key={`${alert.type}-${alert.link}-${alert.title}`}
          href={alert.link}
          className={`block rounded-lg border p-3 transition-colors hover:opacity-90 ${priorityStyles[alert.priority]}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-900">{alert.title}</div>
              <div className="mt-0.5 text-xs text-slate-600">{alert.description}</div>
            </div>
            <Badge className={`shrink-0 text-xs ${priorityBadge[alert.priority]}`}>
              {alert.priority}
            </Badge>
          </div>
        </Link>
      ))}
    </div>
  );
}
