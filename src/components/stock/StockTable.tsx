"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { deleteStockItem, updateStockItem } from "@/lib/actions/stock-actions";
import { toast } from "@/components/ui/use-toast";
import { formatDecimalDisplay } from "@/lib/utils-invoice";
import type { StockItemFormData } from "@/components/stock/StockItemForm";

type StockRow = StockItemFormData & {
  id: string;
  balance: string;
  total: string;
  totalValue: string;
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  updatedAt: string;
};

type Props = {
  items: StockRow[];
};

const cell = "border border-slate-200 px-3 py-2 align-top text-sm";
const head = "border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-600 whitespace-nowrap";

function statusClass(status: string) {
  if (status === "OUT_OF_STOCK") return "bg-red-50 text-red-700 border-red-200";
  if (status === "LOW_STOCK") return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-emerald-50 text-emerald-700 border-emerald-200";
}

export function StockTable({ items }: Props) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<StockItemFormData | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const startEdit = (item: StockRow) => {
    setEditingId(item.id);
    setDraft({
      id: item.id,
      categoryId: item.categoryId,
      itemCode: item.itemCode,
      origin: item.origin,
      materialName: item.materialName,
      openingStock: item.openingStock,
      receivedStock: item.receivedStock,
      consumption: item.consumption,
      unit: item.unit,
      rate: item.rate,
      minimumStock: item.minimumStock,
      supplier: item.supplier,
      notes: item.notes,
    });
  };

  const updateDraft = (key: keyof StockItemFormData, value: string) => setDraft((prev) => prev ? { ...prev, [key]: value } : prev);

  const save = async () => {
    if (!editingId || !draft) return;
    setBusy(true);
    setSaveError(null);
    try {
      const result = await updateStockItem(editingId, draft);
      setBusy(false);
      if (result.success) {
        setEditingId(null);
        setDraft(null);
        router.refresh();
      } else {
        const failure = result as { error?: string | Record<string, string[]> };
        const errMsg = typeof failure.error === "string" ? failure.error : "Failed to update stock item";
        setSaveError(errMsg);
        toast("error", errMsg);
      }
    } catch (err) {
      setBusy(false);
      toast("error", err instanceof Error ? err.message : "An unexpected error occurred. Please try again.");
    }
  };

  const remove = async (id: string) => {
    setDeleteError(null);
    const result = await deleteStockItem(id);
    if (result.success) router.refresh();
    else setDeleteError(typeof result.error === "string" ? result.error : "Failed to delete stock item");
  };

  return (
    <div className="overflow-x-auto -mx-px">
      {saveError && (
        <div className="mb-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{saveError}</div>
      )}
      {deleteError && (
        <div className="mb-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{deleteError}</div>
      )}
      <div className="mb-2 text-xs text-slate-400 sm:hidden">Scroll right to see all columns &rarr;</div>
      <table className="w-full min-w-[1000px] border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50">
          <tr>
            <th className={head}>Item Code</th>
            <th className={head}>Origin</th>
            <th className={head}>Material Name</th>
            <th className={`${head} text-right`}>Opening</th>
            <th className={`${head} text-right`}>Received</th>
            <th className={`${head} text-right`}>Total</th>
            <th className={`${head} text-right`}>Consumption</th>
            <th className={`${head} text-right`}>Balance</th>
            <th className={head}>Unit</th>
            <th className={`${head} text-right`}>Rate</th>
            <th className={`${head} text-right`}>Value</th>
            <th className={head}>Status</th>
            <th className={head}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={13} className="border border-slate-200 py-12 text-center text-slate-500">
                No stock items found.
              </td>
            </tr>
          ) : items.map((item) => {
            const isEditing = editingId === item.id && draft;
            return (
              <tr key={item.id} className="hover:bg-blue-50/30 transition-colors">
                <td className={cell}>{isEditing ? <Input value={draft.itemCode} onChange={(e) => updateDraft("itemCode", e.target.value)} className="h-8 text-xs" /> : (item.itemCode || <span className="text-slate-400">-</span>)}</td>
                <td className={cell}>{isEditing ? <Input value={draft.origin} onChange={(e) => updateDraft("origin", e.target.value)} className="h-8 text-xs" /> : (item.origin || <span className="text-slate-400">-</span>)}</td>
                <td className={`${cell} font-medium`}>
                  {isEditing ? (
                    <Input value={draft.materialName} onChange={(e) => updateDraft("materialName", e.target.value)} className="h-8 text-xs" />
                  ) : (
                    <Link href={`/stock/${item.id}`} className="text-blue-600 hover:text-blue-800 hover:underline">
                      {item.materialName}
                    </Link>
                  )}
                </td>
                <td className={`${cell} text-right font-mono`}>{isEditing ? <Input type="number" step="0.001" value={draft.openingStock} onChange={(e) => updateDraft("openingStock", e.target.value)} className="h-8 text-xs text-right" /> : formatDecimalDisplay(item.openingStock, 3)}</td>
                <td className={`${cell} text-right font-mono`}>{isEditing ? <Input type="number" step="0.001" value={draft.receivedStock} onChange={(e) => updateDraft("receivedStock", e.target.value)} className="h-8 text-xs text-right" /> : formatDecimalDisplay(item.receivedStock, 3)}</td>
                <td className={`${cell} text-right font-mono font-semibold`}>{item.total}</td>
                <td className={`${cell} text-right font-mono`}>{isEditing ? <Input type="number" step="0.001" value={draft.consumption} onChange={(e) => updateDraft("consumption", e.target.value)} className="h-8 text-xs text-right" /> : formatDecimalDisplay(item.consumption, 3)}</td>
                <td className={`${cell} text-right font-mono font-bold`}>{formatDecimalDisplay(item.balance, 3)}</td>
                <td className={cell}>{isEditing ? <Input value={draft.unit} onChange={(e) => updateDraft("unit", e.target.value)} className="h-8 text-xs" /> : item.unit}</td>
                <td className={`${cell} text-right font-mono`}>{isEditing ? <Input type="number" step="0.01" value={draft.rate} onChange={(e) => updateDraft("rate", e.target.value)} className="h-8 text-xs text-right" /> : formatDecimalDisplay(item.rate, 2)}</td>
                <td className={`${cell} text-right font-mono font-semibold`}>{item.totalValue}</td>
                <td className={cell}>
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${statusClass(item.status)}`}>
                    {item.status.replaceAll("_", " ")}
                  </span>
                </td>
                <td className={cell}>
                  {isEditing ? (
                    <div className="flex gap-1">
                      <Button size="sm" onClick={save} disabled={busy} className="h-7 px-2" aria-label="Save changes">
                        <Save className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { setEditingId(null); setDraft(null); }} className="h-7 px-2" aria-label="Cancel editing">
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => startEdit(item)} className="h-7 px-2 text-xs" aria-label={`Edit ${item.materialName}`}>
                        Edit
                      </Button>
                      <Link href={`/stock/${item.id}`}>
                        <Button size="sm" variant="ghost" className="h-7 px-2" aria-label={`View ${item.materialName}`}>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      <AlertDialog>
                        <AlertDialogTrigger
                          className="inline-flex h-7 items-center justify-center rounded-md px-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors"
                          aria-label={`Delete ${item.materialName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete stock item?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete &quot;{item.materialName}&quot; and all its movement history. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove(item.id)} className="bg-red-600 hover:bg-red-700 text-white">
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
