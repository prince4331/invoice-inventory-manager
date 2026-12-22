"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateStockSettings } from "@/lib/actions/stock-actions";
import { normalizeUnit, stockUnits } from "@/lib/stock-validators";

type FormState = {
  defaultLowStockThreshold: string;
  autoDeductionEnabled: string;
  decimalPrecision: string;
  defaultUnit: string;
};

type StockSettingsFormData = {
  defaultLowStockThreshold: string;
  autoDeductionEnabled: boolean;
  decimalPrecision: number;
  defaultUnit: string;
};

export function StockSettingsForm({ initialData }: { initialData: StockSettingsFormData }) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<FormState>({
    defaultLowStockThreshold: initialData.defaultLowStockThreshold,
    autoDeductionEnabled: initialData.autoDeductionEnabled ? "true" : "false",
    decimalPrecision: String(initialData.decimalPrecision),
    defaultUnit: normalizeUnit(initialData.defaultUnit),
  });

  const update = (key: keyof FormState, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    setFieldErrors({});

    // Validate decimalPrecision is between 0 and 4
    const precision = Number(form.decimalPrecision);
    if (isNaN(precision) || !Number.isInteger(precision) || precision < 0 || precision > 4) {
      setFieldErrors({ decimalPrecision: "Must be a whole number between 0 and 4" });
      setSaving(false);
      return;
    }

    // Validate defaultLowStockThreshold >= 0
    const threshold = Number(form.defaultLowStockThreshold);
    if (isNaN(threshold) || threshold < 0) {
      setFieldErrors({ defaultLowStockThreshold: "Must be 0 or greater" });
      setSaving(false);
      return;
    }

    const result = await updateStockSettings({
      defaultLowStockThreshold: form.defaultLowStockThreshold,
      autoDeductionEnabled: form.autoDeductionEnabled === "true",
      decimalPrecision: form.decimalPrecision,
      defaultUnit: form.defaultUnit,
    });
    setSaving(false);
    if (result.success) setMessage("Stock settings updated successfully.");
    else {
      const failure = result as { error?: string | { _form?: string[] } };
      setError(typeof failure.error === "string" ? failure.error : failure.error?._form?.[0] || "Failed to update stock settings.");
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {message && <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}
      {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="defaultLowStockThreshold">Default Low Stock Threshold</Label>
          <Input id="defaultLowStockThreshold" type="number" step="0.001" value={form.defaultLowStockThreshold} onChange={(event) => { update("defaultLowStockThreshold", event.target.value); setFieldErrors((prev) => ({ ...prev, defaultLowStockThreshold: "" })); }} />
          {fieldErrors.defaultLowStockThreshold && <p className="text-xs text-red-500">{fieldErrors.defaultLowStockThreshold}</p>}
        </div>
        <div className="space-y-2">
          <Label>Auto Stock Deduction</Label>
          <Select value={form.autoDeductionEnabled} onValueChange={(value) => update("autoDeductionEnabled", value || "true")}>
            <SelectTrigger className="w-full bg-white"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="true">Enabled</SelectItem><SelectItem value="false">Disabled</SelectItem></SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="decimalPrecision">Decimal Precision</Label>
          <Input id="decimalPrecision" type="number" min="0" max="4" value={form.decimalPrecision} onChange={(event) => { update("decimalPrecision", event.target.value); setFieldErrors((prev) => ({ ...prev, decimalPrecision: "" })); }} />
          {fieldErrors.decimalPrecision && <p className="text-xs text-red-500">{fieldErrors.decimalPrecision}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="defaultUnit">Default Unit</Label>
          <Input id="defaultUnit" list="stock-settings-units" value={form.defaultUnit} onChange={(event) => update("defaultUnit", event.target.value)} />
          <datalist id="stock-settings-units">{stockUnits.map((unit) => <option key={unit} value={unit} />)}</datalist>
        </div>
      </div>
      <div className="flex justify-end border-t border-slate-100 pt-4">
        <Button type="submit" disabled={saving} className="bg-blue-600 text-white hover:bg-blue-700">{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Save Stock Settings</Button>
      </div>
    </form>
  );
}
