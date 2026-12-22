import { Prisma } from "@prisma/client";

type ChartDataPoint = {
  key: string;
  label: string;
  total: Prisma.Decimal;
  count: number;
  challanCount: number;
};

type MonthlyChartProps = {
  data: ChartDataPoint[];
  formatValue: (value: Prisma.Decimal) => string;
};

export function MonthlyChart({ data, formatValue }: MonthlyChartProps) {
  const maxAmount = Math.max(1, ...data.map((d) => Number(d.total)));
  const maxCount = Math.max(1, ...data.map((d) => d.count), ...data.map((d) => d.challanCount));

  return (
    <div className="space-y-8">
      {/* Revenue bars */}
      <div>
        <div className="mb-4 flex items-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500" />
            Monthly Revenue
          </span>
        </div>
        <div className="space-y-3">
          {data.map((point) => {
            const width = maxAmount > 0 ? Math.max(3, (Number(point.total) / maxAmount) * 100) : 0;
            return (
              <div key={point.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600">{point.label}</span>
                  <span className="font-semibold text-slate-900">{formatValue(point.total)}</span>
                </div>
                <div className="h-3.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500 ease-out"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Document count bars */}
      <div>
        <div className="mb-4 flex items-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" />
            Invoices
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500" />
            Challans
          </span>
        </div>
        <div className="space-y-4">
          {data.map((point) => {
            const invWidth = maxCount > 0 ? Math.max(3, (point.count / maxCount) * 100) : 0;
            const chWidth = maxCount > 0 ? Math.max(3, (point.challanCount / maxCount) * 100) : 0;
            return (
              <div key={point.key} className="space-y-1.5">
                <div className="text-xs font-medium text-slate-600">{point.label}</div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-10 text-xs text-slate-400 font-medium">Inv</span>
                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" style={{ width: `${invWidth}%` }} />
                    </div>
                    <span className="w-8 text-right text-xs font-semibold text-slate-700">{point.count}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-10 text-xs text-slate-400 font-medium">Ch</span>
                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500" style={{ width: `${chWidth}%` }} />
                    </div>
                    <span className="w-8 text-right text-xs font-semibold text-slate-700">{point.challanCount}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
