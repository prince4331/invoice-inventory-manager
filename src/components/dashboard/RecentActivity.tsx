import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { FileText, Package } from "lucide-react";
import { Prisma } from "@prisma/client";

type Activity = {
  type: "INVOICE" | "CHALLAN" | "STOCK";
  action: string;
  description: string;
  customer?: string;
  documentNo?: string;
  amount?: Prisma.Decimal;
  date: Date;
  link: string;
};

type RecentActivityProps = {
  activities: Activity[];
  formatCurrency: (value: Prisma.Decimal | string) => string;
};

const typeIcons = {
  INVOICE: FileText,
  CHALLAN: FileText,
  STOCK: Package,
};

const typeColors = {
  INVOICE: "bg-blue-100 text-blue-700",
  CHALLAN: "bg-emerald-100 text-emerald-700",
  STOCK: "bg-amber-100 text-amber-700",
};

export function RecentActivity({ activities, formatCurrency }: RecentActivityProps) {
  if (activities.length === 0) {
    return <div className="p-6 text-center text-slate-500">No recent activity yet.</div>;
  }

  return (
    <div className="divide-y divide-slate-100">
      {activities.map((activity, i) => {
        const Icon = typeIcons[activity.type];
        return (
          <Link key={`${activity.type}-${activity.link}-${activity.date.toString()}`} href={activity.link} className="flex items-start gap-3 p-4 transition-colors hover:bg-slate-50/60">
            <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${typeColors[activity.type]}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-900">{activity.action}</span>
                <Badge variant="outline" className="text-xs">{activity.type}</Badge>
              </div>
              <div className="mt-0.5 text-sm text-slate-600">{activity.description}</div>
              {activity.customer && (
                <div className="mt-0.5 text-xs text-slate-400">{activity.customer}</div>
              )}
            </div>
            <div className="shrink-0 text-right">
              {activity.amount && (
                <div className="text-sm font-semibold text-slate-900">{formatCurrency(activity.amount)}</div>
              )}
              <div className="text-xs text-slate-400">
                {activity.date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
