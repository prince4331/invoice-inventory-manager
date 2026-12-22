import { type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const iconBgMap: Record<string, string> = {
  "text-blue-600": "bg-blue-50",
  "text-blue-500": "bg-blue-50",
  "text-emerald-600": "bg-emerald-50",
  "text-emerald-500": "bg-emerald-50",
  "text-amber-600": "bg-amber-50",
  "text-amber-500": "bg-amber-50",
  "text-violet-600": "bg-violet-50",
  "text-violet-500": "bg-violet-50",
  "text-red-600": "bg-red-50",
  "text-red-500": "bg-red-50",
  "text-orange-600": "bg-orange-50",
  "text-orange-500": "bg-orange-50",
  "text-slate-600": "bg-slate-50",
  "text-slate-500": "bg-slate-50",
  "text-teal-600": "bg-teal-50",
  "text-teal-500": "bg-teal-50",
  "text-cyan-600": "bg-cyan-50",
  "text-cyan-500": "bg-cyan-50",
  "text-indigo-600": "bg-indigo-50",
  "text-indigo-500": "bg-indigo-50",
};

type DashboardSectionProps = {
  title: string;
  icon?: LucideIcon;
  iconColor?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export function DashboardSection({ title, icon: Icon, iconColor = "text-blue-600", action, children, className }: DashboardSectionProps) {
  const bgClass = iconBgMap[iconColor] || "bg-blue-50";

  return (
    <Card className={`border-slate-200/80 shadow-sm hover:shadow-md transition-shadow duration-200 ${className ?? ""}`}>
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-800">
            {Icon && (
              <div className={`rounded-md p-1.5 ${bgClass}`}>
                <Icon className={`h-4 w-4 ${iconColor}`} />
              </div>
            )}
            {title}
          </CardTitle>
          {action}
        </div>
      </CardHeader>
      <CardContent className="p-0">{children}</CardContent>
    </Card>
  );
}
