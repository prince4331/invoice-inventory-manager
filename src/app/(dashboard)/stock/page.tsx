import Link from "next/link";
import { Prisma } from "@prisma/client";
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, BarChart3, Boxes, Clock3, FileSpreadsheet, PackageCheck, PackageX, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StockCategoryTabs } from "@/components/stock/StockCategoryTabs";
import { StockFilters } from "@/components/stock/StockFilters";
import { StockImportExport } from "@/components/stock/StockImportExport";
import { StockItemForm, type StockItemFormCategory } from "@/components/stock/StockItemForm";
import { StockTable } from "@/components/stock/StockTable";
import { getStockDashboardData, normalizeStockFilters, stockStatusLabel } from "@/lib/stock-queries";
import { formatCurrency, formatDecimalDisplay } from "@/lib/utils-invoice";

function formatValue(value: Prisma.Decimal) {
  return formatCurrency(value);
}

function serializeItem(item: Awaited<ReturnType<typeof getStockDashboardData>>["items"][number]) {
  const total = item.openingStock.plus(item.receivedStock);
  return {
    id: item.id,
    categoryId: item.categoryId,
    itemCode: item.itemCode || "",
    origin: item.origin || "",
    materialName: item.materialName,
    openingStock: formatDecimalDisplay(item.openingStock, 3),
    receivedStock: formatDecimalDisplay(item.receivedStock, 3),
    consumption: formatDecimalDisplay(item.consumption, 3),
    balance: formatDecimalDisplay(item.balance, 3),
    total: formatDecimalDisplay(total, 3),
    unit: item.unit,
    rate: formatDecimalDisplay(item.rate, 2),
    minimumStock: formatDecimalDisplay(item.minimumStock, 3),
    supplier: item.supplier || "",
    notes: item.notes || "",
    totalValue: formatValue(item.balance.mul(item.rate)),
    status: stockStatusLabel(item),
    updatedAt: item.updatedAt.toISOString(),
  };
}

function ChartBar({ label, inQty, outQty, max }: { label: string; inQty: Prisma.Decimal; outQty: Prisma.Decimal; max: number }) {
  const inWidth = max > 0 ? Math.max(4, (Number(inQty) / max) * 100) : 0;
  const outWidth = max > 0 ? Math.max(4, (Number(outQty) / max) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-medium text-slate-500"><span>{label}</span><span>{outQty.toFixed(0)} out</span></div>
      <div className="space-y-1">
        <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${inWidth}%` }} /></div>
        <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-blue-500" style={{ width: `${outWidth}%` }} /></div>
      </div>
    </div>
  );
}

export default async function StockDashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = normalizeStockFilters(await searchParams);
  const data = await getStockDashboardData(filters);
  const categories = data.categories.map((category) => ({ id: category.id, name: category.name, slug: category.slug }));
  const formCategories: StockItemFormCategory[] = data.categories.map((category) => ({ id: category.id, name: category.name }));
  const items = data.items.map(serializeItem);
  const maxMonthly = Math.max(1, ...data.monthlyUsage.map((month) => Math.max(Number(month.inQty), Number(month.outQty))));
  const maxCategoryCount = Math.max(1, ...data.categoryDistribution.map((category) => category.count));
  const activeCategory = data.selectedCategory?.slug;
  const baseParams = new URLSearchParams();
  if (filters.category) baseParams.set("category", filters.category);
  if (filters.q) baseParams.set("q", filters.q);
  if (filters.status && filters.status !== "ALL") baseParams.set("status", filters.status);
  if (filters.sort && filters.sort !== "materialName") baseParams.set("sort", filters.sort);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Smart Stock Management</h1>
          <p className="mt-2 text-slate-500">ERP-grade inventory control integrated with invoices, challans, customers, and ledger activity.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StockImportExport categorySlug={activeCategory} />
          <StockItemForm categories={formCategories} defaultCategoryId={data.selectedCategory?.id} triggerLabel="Add Material" />
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Total Stock Items</CardTitle><Boxes className="h-4 w-4 text-blue-600" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">{data.stats.totalItems}</div><p className="text-xs text-slate-500">Across {data.categories.length} categories</p></CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Low Stock Count</CardTitle><AlertTriangle className="h-4 w-4 text-amber-600" /></CardHeader><CardContent><div className="text-2xl font-bold text-amber-700">{data.stats.lowCount}</div><p className="text-xs text-slate-500">Below minimum threshold</p></CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Out of Stock</CardTitle><PackageX className="h-4 w-4 text-red-600" /></CardHeader><CardContent><div className="text-2xl font-bold text-red-700">{data.stats.outCount}</div><p className="text-xs text-slate-500">Requires immediate restock</p></CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Inventory Value</CardTitle><FileSpreadsheet className="h-4 w-4 text-emerald-600" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">{formatValue(data.stats.inventoryValue)}</div><p className="text-xs text-slate-500">Balance x rate</p></CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Monthly Consumption</CardTitle><TrendingDown className="h-4 w-4 text-slate-600" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">{formatDecimalDisplay(data.stats.monthlyConsumption, 3)}</div><p className="text-xs text-slate-500">All units combined</p></CardContent></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-slate-50/70"><CardTitle className="flex items-center text-lg text-slate-800"><BarChart3 className="mr-2 h-5 w-5 text-blue-600" />Stock In vs Stock Out</CardTitle></CardHeader>
          <CardContent className="space-y-4 p-5">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3"><div className="flex items-center text-sm font-semibold text-emerald-800"><ArrowUpCircle className="mr-2 h-4 w-4" />Stock In This Month</div><div className="mt-1 text-xl font-bold text-emerald-900">{formatDecimalDisplay(data.stats.stockInMonth, 3)}</div></div>
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-3"><div className="flex items-center text-sm font-semibold text-blue-800"><ArrowDownCircle className="mr-2 h-4 w-4" />Stock Out This Month</div><div className="mt-1 text-xl font-bold text-blue-900">{formatDecimalDisplay(data.stats.stockOutMonth, 3)}</div></div>
            </div>
            <div className="space-y-4">{data.monthlyUsage.map((month) => <ChartBar key={month.key} label={month.label} inQty={month.inQty} outQty={month.outQty} max={maxMonthly} />)}</div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-slate-50/70"><CardTitle className="text-lg text-slate-800">Category-wise Distribution</CardTitle></CardHeader>
          <CardContent className="space-y-3 p-5">
            {data.categoryDistribution.map((category) => (
              <div key={category.id} className="space-y-1">
                <div className="flex items-center justify-between text-sm"><span className="font-medium text-slate-700">{category.name}</span><span className="text-slate-500">{category.count} items</span></div>
                <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${Math.max(3, (category.count / maxCategoryCount) * 100)}%` }} /></div>
                <div className="text-xs text-slate-500">Value: {formatValue(category.value)}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="border-red-100 shadow-sm"><CardHeader className="pb-3"><CardTitle className="text-base text-red-800">Smart Alerts</CardTitle></CardHeader><CardContent className="space-y-3">{data.outItems.length === 0 && data.lowItems.length === 0 ? <div className="text-sm text-slate-500">No urgent stock warnings.</div> : null}{data.outItems.slice(0, 4).map((item) => <Link key={item.id} href={`/stock/${item.id}`} className="block rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-800"><strong>{item.materialName}</strong> is out of stock.</Link>)}{data.lowItems.slice(0, 4).map((item) => <Link key={item.id} href={`/stock/${item.id}`} className="block rounded-lg border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800"><strong>{item.materialName}</strong> is below minimum stock.</Link>)}</CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="pb-3"><CardTitle className="text-base text-slate-800">Most Used Materials</CardTitle></CardHeader><CardContent className="space-y-2">{data.mostUsed.map((item) => <Link key={item.id} href={`/stock/${item.id}`} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-sm hover:bg-slate-50"><span className="font-medium text-slate-800">{item.materialName}</span><Badge variant="outline">{formatDecimalDisplay(item.consumption, 3)} {item.unit}</Badge></Link>)}</CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="pb-3"><CardTitle className="text-base text-slate-800">Smart Suggestions</CardTitle></CardHeader><CardContent className="space-y-3 text-sm text-slate-700">{data.lowItems[0] ? <div className="rounded-lg border border-amber-100 bg-amber-50 p-3">Restock recommended for <strong>{data.lowItems[0].materialName}</strong>.</div> : null}{data.fastItems[0] ? <div className="rounded-lg border border-blue-100 bg-blue-50 p-3"><strong>{data.fastItems[0].materialName}</strong> has recent fast consumption.</div> : null}{data.unusedItems[0] ? <div className="rounded-lg border border-slate-100 bg-slate-50 p-3"><strong>{data.unusedItems[0].materialName}</strong> has no movement/update in 90 days.</div> : null}{!data.lowItems[0] && !data.fastItems[0] && !data.unusedItems[0] ? <div className="text-slate-500">No stock risk suggestions right now.</div> : null}</CardContent></Card>
      </div>

      <Card className="border-slate-200 shadow-sm overflow-visible">
        <CardHeader className="border-b border-slate-100 bg-white p-0">
          <StockCategoryTabs categories={categories} activeSlug={activeCategory} />
          <div className="flex min-w-0 flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0"><CardTitle className="flex items-center text-lg text-slate-800"><PackageCheck className="mr-2 h-5 w-5 text-emerald-600" />{data.selectedCategory?.name || "Inventory"} Stock Sheet</CardTitle><p className="mt-1 text-sm text-slate-500">Showing {items.length} of {data.totalCount} materials</p></div>
            <div className="min-w-0 w-full lg:w-auto lg:flex-1">
              <StockFilters />
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0"><StockTable items={items} /></CardContent>
        <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center text-slate-500"><Clock3 className="mr-2 h-4 w-4" />Recently updated: {data.recentlyUpdated[0]?.materialName || "No stock records yet"}</div>
          <div className="flex items-center gap-2">
            {filters.page > 1 ? <Link href={`/stock?${new URLSearchParams({ ...Object.fromEntries(baseParams), page: String(filters.page - 1) })}`}><Button variant="outline" size="sm">Previous</Button></Link> : <Button variant="outline" size="sm" disabled>Previous</Button>}
            <span className="text-slate-600">Page {filters.page} of {data.totalPages}</span>
            {filters.page < data.totalPages ? <Link href={`/stock?${new URLSearchParams({ ...Object.fromEntries(baseParams), page: String(filters.page + 1) })}`}><Button variant="outline" size="sm">Next</Button></Link> : <Button variant="outline" size="sm" disabled>Next</Button>}
          </div>
        </div>
      </Card>
    </div>
  );
}
