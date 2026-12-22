import { type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type StatsCardProps = {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  trend?: {
    value: string;
    positive: boolean;
  } | null;
};

export function StatsCard({ title, value, subtitle, icon: Icon, iconColor = "text-blue-600", trend }: StatsCardProps) {
  return (
    <Card className="group relative overflow-hidden border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="absolute top-0 right-0 w-24 h-24 -translate-y-8 translate-x-8 opacity-[0.07] group-hover:opacity-[0.12] transition-opacity duration-300">
        <Icon className="w-full h-full" />
      </div>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</CardTitle>
        <div className={`rounded-lg bg-gradient-to-br from-white to-slate-50 p-2 shadow-sm ring-1 ring-slate-200/80`}>
          <Icon className={`h-4 w-4 ${iconColor}`} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight text-slate-900">{value}</div>
        <div className="mt-1.5 flex items-center gap-2">
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          {trend && (
            <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium ${trend.positive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
              {trend.positive ? "↑" : "↓"}{trend.value}%
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
