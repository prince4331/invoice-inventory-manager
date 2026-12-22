import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Prisma } from "@prisma/client";
import { formatDecimalDisplay } from "@/lib/utils-invoice";

type StockInsightsProps = {
  lowStockItems: Array<{
    id: string;
    materialName: string;
    balance: Prisma.Decimal;
    minimumStock: Prisma.Decimal;
    unit: string;
  }>;
  outOfStockItems: Array<{
    id: string;
    materialName: string;
    unit: string;
  }>;
  categoryDistribution: Array<{
    id: string;
    name: string;
    count: number;
    value: Prisma.Decimal;
  }>;
  formatCurrency: (value: Prisma.Decimal | string) => string;
};

export function StockInsights({
  lowStockItems,
  outOfStockItems,
  categoryDistribution,
  formatCurrency,
}: StockInsightsProps) {
  const maxCategoryCount = Math.max(1, ...categoryDistribution.map((c) => c.count));

  return (
    <div className="space-y-6 p-4">
      {/* Low stock alerts */}
      <div>
        <h4 className="mb-3 text-sm font-semibold text-slate-700">Stock Alerts</h4>
        {outOfStockItems.length === 0 && lowStockItems.length === 0 ? (
          <p className="text-sm text-slate-500">All stock levels healthy.</p>
        ) : (
          <div className="space-y-2">
            {outOfStockItems.slice(0, 3).map((item) => (
              <Link
                key={item.id}
                href={`/stock/${item.id}`}
                className="flex items-center justify-between rounded-lg border border-red-100 bg-red-50 p-3"
              >
                <div>
                  <div className="text-sm font-medium text-red-800">{item.materialName}</div>
                  <div className="text-xs text-red-600">Out of stock</div>
                </div>
                <Badge className="bg-red-100 text-red-700">Critical</Badge>
              </Link>
            ))}
            {lowStockItems.slice(0, 3).map((item) => (
              <Link
                key={item.id}
                href={`/stock/${item.id}`}
                className="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50 p-3"
              >
                <div>
                  <div className="text-sm font-medium text-amber-800">{item.materialName}</div>
                  <div className="text-xs text-amber-600">
                    Balance: {formatDecimalDisplay(item.balance)} {item.unit} (min: {formatDecimalDisplay(item.minimumStock)})
                  </div>
                </div>
                <Badge className="bg-amber-100 text-amber-700">Low</Badge>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Category distribution */}
      {categoryDistribution.length > 0 && (
        <div>
          <h4 className="mb-3 text-sm font-semibold text-slate-700">Inventory by Category</h4>
          <div className="space-y-3">
            {categoryDistribution.map((cat) => {
              const width = maxCategoryCount > 0 ? Math.max(3, (cat.count / maxCategoryCount) * 100) : 0;
              return (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{cat.name}</span>
                    <span className="text-slate-500">{cat.count} items</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${width}%` }} />
                  </div>
                  <div className="text-xs text-slate-500">Value: {formatCurrency(cat.value)}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
