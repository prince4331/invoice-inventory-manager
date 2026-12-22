import Link from "next/link";
import { notFound } from "next/navigation";
import { Prisma } from "@prisma/client";
import { ArrowLeft, BarChart3, Boxes, Clock3, FileSpreadsheet, History, PackageX, TrendingDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StockItemForm, type StockItemFormCategory } from "@/components/stock/StockItemForm";
import { StockMovementForm } from "@/components/stock/StockMovementForm";
import { prisma } from "@/lib/prisma";
import { getStockItemDetail, stockStatusLabel } from "@/lib/stock-queries";
import { formatCurrency } from "@/lib/utils-invoice";

function decimalText(value: Prisma.Decimal, scale = 3) {
  return value.toFixed(scale);
}

function statusClass(status: string) {
  if (status === "OUT_OF_STOCK") return "border-red-200 bg-red-50 text-red-700";
  if (status === "LOW_STOCK") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

function movementTone(type: string) {
  if (["RECEIVED", "RETURNED", "ADJUSTMENT_IN", "RESTORE"].includes(type)) return "text-emerald-700 bg-emerald-50 border-emerald-100";
  if (["INVOICE_DEDUCTION", "CHALLAN_DEDUCTION"].includes(type)) return "text-blue-700 bg-blue-50 border-blue-100";
  return "text-amber-800 bg-amber-50 border-amber-100";
}

export default async function StockItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [item, categories] = await Promise.all([
    getStockItemDetail(id),
    prisma.stockCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  if (!item) notFound();

  const formCategories: StockItemFormCategory[] = categories.map((category) => ({ id: category.id, name: category.name }));
  const status = stockStatusLabel(item);
  const totalStock = item.openingStock.plus(item.receivedStock);
  const totalValue = item.balance.mul(item.rate);
  const consumedPercent = Number(totalStock.gt(0) ? item.consumption.div(totalStock).mul(100).toDecimalPlaces(1) : new Prisma.Decimal(0));
  const initialData = {
    id: item.id,
    categoryId: item.categoryId,
    itemCode: item.itemCode || "",
    origin: item.origin || "",
    materialName: item.materialName,
    openingStock: decimalText(item.openingStock),
    receivedStock: decimalText(item.receivedStock),
    consumption: decimalText(item.consumption),
    unit: item.unit,
    rate: item.rate.toFixed(2),
    minimumStock: decimalText(item.minimumStock),
    supplier: item.supplier || "",
    notes: item.notes || "",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link href={`/stock?category=${item.category.slug}`} className="inline-flex items-center text-sm font-medium text-blue-700 hover:underline"><ArrowLeft className="mr-1 h-4 w-4" />Back to stock</Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{item.materialName}</h1>
            <Badge variant="outline" className={statusClass(status)}>{status.replaceAll("_", " ")}</Badge>
          </div>
          <p className="mt-2 text-slate-500">{item.category.name} inventory history, valuation, and automatic movement trail.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StockMovementForm stockItemId={item.id} triggerLabel="Manual Stock Action" />
          <StockItemForm categories={formCategories} initialData={initialData} triggerLabel="Edit Material" triggerVariant="outline" />
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Balance</CardTitle><Boxes className="h-4 w-4 text-blue-600" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">{decimalText(item.balance)} {item.unit}</div><p className="text-xs text-slate-500">Minimum: {decimalText(item.minimumStock)} {item.unit}</p></CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Total Value</CardTitle><FileSpreadsheet className="h-4 w-4 text-emerald-600" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">{formatCurrency(totalValue)}</div><p className="text-xs text-slate-500">Rate: {formatCurrency(item.rate)}</p></CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Opening + Received</CardTitle><BarChart3 className="h-4 w-4 text-slate-600" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">{decimalText(totalStock)}</div><p className="text-xs text-slate-500">Calculated base stock</p></CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Consumption</CardTitle><TrendingDown className="h-4 w-4 text-amber-600" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">{decimalText(item.consumption)}</div><p className="text-xs text-slate-500">{consumedPercent}% of total stock</p></CardContent></Card>
        <Card className="border-slate-200 shadow-sm"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-slate-500">Last Updated</CardTitle><Clock3 className="h-4 w-4 text-slate-600" /></CardHeader><CardContent><div className="text-lg font-bold text-slate-900">{item.updatedAt.toLocaleDateString("en-GB")}</div><p className="text-xs text-slate-500">{item.itemCode || "No Item code"}</p></CardContent></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-slate-50/70"><CardTitle className="flex items-center text-lg text-slate-800"><History className="mr-2 h-5 w-5 text-blue-600" />Movement Timeline</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-sm">
                <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="border-b px-4 py-3">Date</th><th className="border-b px-4 py-3">Type</th><th className="border-b px-4 py-3 text-right">Quantity</th><th className="border-b px-4 py-3">Source</th><th className="border-b px-4 py-3">Reference</th><th className="border-b px-4 py-3">Notes</th><th className="border-b px-4 py-3 text-right">Balance After</th></tr></thead>
                <tbody>
                  {item.movements.length === 0 ? <tr><td colSpan={7} className="py-10 text-center text-slate-500">No stock movements recorded yet.</td></tr> : item.movements.map((movement) => (
                    <tr key={movement.id} className="hover:bg-slate-50"><td className="border-b px-4 py-3">{movement.createdAt.toLocaleDateString("en-GB")}</td><td className="border-b px-4 py-3"><span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${movementTone(movement.type)}`}>{movement.type.replaceAll("_", " ")}</span></td><td className="border-b px-4 py-3 text-right font-semibold">{decimalText(movement.quantity)} {item.unit}</td><td className="border-b px-4 py-3">{movement.source}</td><td className="border-b px-4 py-3">{movement.referenceId || "-"}</td><td className="border-b px-4 py-3 text-slate-600">{movement.note || "-"}</td><td className="border-b px-4 py-3 text-right font-bold">{decimalText(movement.balanceAfter)} {item.unit}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm"><CardHeader><CardTitle className="text-lg text-slate-800">Material Details</CardTitle></CardHeader><CardContent className="space-y-3 text-sm"><div className="flex justify-between"><span className="text-slate-500">Origin</span><span className="font-medium text-slate-900">{item.origin || "-"}</span></div><div className="flex justify-between"><span className="text-slate-500">Supplier</span><span className="font-medium text-slate-900">{item.supplier || "-"}</span></div><div className="flex justify-between"><span className="text-slate-500">Unit</span><span className="font-medium text-slate-900">{item.unit}</span></div><div className="rounded-lg bg-slate-50 p-3 text-slate-600">{item.notes || "No notes added."}</div></CardContent></Card>
          <Card className="border-slate-200 shadow-sm"><CardHeader><CardTitle className="text-lg text-slate-800">Stock Health</CardTitle></CardHeader><CardContent className="space-y-4"><div className="space-y-1"><div className="flex justify-between text-sm"><span>Consumed</span><span>{consumedPercent}%</span></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-blue-600" style={{ width: `${Math.min(100, consumedPercent)}%` }} /></div></div>{status === "OUT_OF_STOCK" ? <div className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-800"><PackageX className="mb-2 h-4 w-4" />Out of stock. Purchase or transfer is required before new invoice/challan deductions.</div> : null}{status === "LOW_STOCK" ? <div className="rounded-lg border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">Restock recommended. Current balance is near or below the configured threshold.</div> : null}{status === "IN_STOCK" ? <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-800">Stock is above the configured low-stock threshold.</div> : null}</CardContent></Card>
        </div>
      </div>
    </div>
  );
}
