"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/use-toast";
import { Loader2, Plus, Save } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createStockItem, updateStockItem } from "@/lib/actions/stock-actions";
import { normalizeUnit, stockUnits } from "@/lib/stock-validators";

export type StockItemFormCategory = { id: string; name: string };
export type StockItemFormData = {
  id?: string;
  categoryId: string;
  itemCode: string;
  origin: string;
  materialName: string;
  openingStock: string;
  receivedStock: string;
  consumption: string;
  unit: string;
  rate: string;
  minimumStock: string;
  supplier: string;
  notes: string;
};

type Props = {
  categories: StockItemFormCategory[];
  defaultCategoryId?: string;
  initialData?: StockItemFormData;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline" | "ghost";
};

function emptyForm(categoryId = ""): StockItemFormData {
  return {
    categoryId,
    itemCode: "",
    origin: "",
    materialName: "",
    openingStock: "0",
    receivedStock: "0",
    consumption: "0",
    unit: "KG",
    rate: "0",
    minimumStock: "10",
    supplier: "",
    notes: "",
  };
}

export function StockItemForm({ categories, defaultCategoryId, initialData, triggerLabel, triggerVariant = "default" }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [form, setForm] = useState<StockItemFormData>(
    initialData
      ? { ...initialData, unit: normalizeUnit(initialData.unit) }
      : emptyForm(defaultCategoryId || categories[0]?.id || "")
  );
  const isEdit = Boolean(initialData?.id);

  const update = (key: keyof StockItemFormData, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async () => {
    setSaving(true);
    setErrors({});

    // Client-side validation
    const validationErrors: Record<string, string[]> = {};
    if (!form.materialName.trim()) {
      validationErrors.materialName = ["Material name is required"];
    }
    const openingStock = Number(form.openingStock);
    if (isNaN(openingStock) || openingStock < 0) {
      validationErrors.openingStock = ["Opening stock must be >= 0"];
    }
    const rate = Number(form.rate);
    if (isNaN(rate) || rate < 0) {
      validationErrors.rate = ["Rate must be >= 0"];
    }

    if (Object.keys(validationErrors).length > 0) {
      setSaving(false);
      setErrors(validationErrors);
      return;
    }

    try {
      const result = isEdit && initialData?.id ? await updateStockItem(initialData.id, form) : await createStockItem(form);
      setSaving(false);
      if (result.success) {
        setOpen(false);
        router.refresh();
        return;
      }
      const failure = result as { error?: string | Record<string, string[]> };
      setErrors(typeof failure.error === "string" ? { _form: [failure.error] } : failure.error || { _form: ["Failed to save stock item"] });
    } catch (err) {
      setSaving(false);
      toast("error", err instanceof Error ? err.message : "An unexpected error occurred. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={buttonVariants({ variant: triggerVariant })}>
        {!isEdit && <Plus className="mr-2 h-4 w-4" />}{triggerLabel || (isEdit ? "Edit Stock" : "Add Stock Item")}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Stock Item" : "Add Stock Item"}</DialogTitle>
          <DialogDescription>Balance and total value are calculated automatically.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {errors._form && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errors._form.join(", ")}</div>}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={form.categoryId} onValueChange={(value) => update("categoryId", value || "")}>
                <SelectTrigger className="w-full bg-white"><SelectValue /></SelectTrigger>
                <SelectContent>{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Item Code</Label><Input value={form.itemCode} onChange={(event) => update("itemCode", event.target.value)} /></div>
            <div className="space-y-2"><Label>Origin</Label><Input value={form.origin} onChange={(event) => update("origin", event.target.value)} /></div>
            <div className="space-y-2 md:col-span-2"><Label>Material Name</Label><Input value={form.materialName} onChange={(event) => update("materialName", event.target.value)} />{errors.materialName && <p className="text-xs text-red-500">{errors.materialName[0]}</p>}</div>
            <div className="space-y-2"><Label>Unit</Label><Input list="stock-units" value={form.unit} onChange={(event) => update("unit", event.target.value)} /><datalist id="stock-units">{stockUnits.map((unit) => <option key={unit} value={unit} />)}</datalist></div>
            <div className="space-y-2"><Label>Opening Stock</Label><Input type="number" step="0.001" value={form.openingStock} onChange={(event) => update("openingStock", event.target.value)} />{errors.openingStock && <p className="text-xs text-red-500">{errors.openingStock[0]}</p>}</div>
            <div className="space-y-2"><Label>Received Stock</Label><Input type="number" step="0.001" value={form.receivedStock} onChange={(event) => update("receivedStock", event.target.value)} /></div>
            <div className="space-y-2"><Label>Consumption</Label><Input type="number" step="0.001" value={form.consumption} onChange={(event) => update("consumption", event.target.value)} /></div>
            <div className="space-y-2"><Label>Rate</Label><Input type="number" step="0.01" value={form.rate} onChange={(event) => update("rate", event.target.value)} />{errors.rate && <p className="text-xs text-red-500">{errors.rate[0]}</p>}</div>
            <div className="space-y-2"><Label>Low Stock Threshold</Label><Input type="number" step="0.001" value={form.minimumStock} onChange={(event) => update("minimumStock", event.target.value)} /></div>
            <div className="space-y-2"><Label>Supplier</Label><Input value={form.supplier} onChange={(event) => update("supplier", event.target.value)} /></div>
            <div className="space-y-2 md:col-span-3"><Label>Notes</Label><Textarea value={form.notes} onChange={(event) => update("notes", event.target.value)} rows={3} /></div>
          </div>
        </div>
        <DialogFooter showCloseButton>
          <Button type="button" onClick={submit} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Save Stock</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
