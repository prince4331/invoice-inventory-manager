"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Loader2 } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createManualLedgerEntry, updateLedgerEntry } from "@/lib/actions/ledger-actions";

export type LedgerEntryFormCustomer = { id: string; name: string; address: string | null };
export type EditableLedgerEntry = {
  id: string;
  date: string;
  type: "DEBIT" | "CREDIT";
  sourceType: "PAYMENT" | "MANUAL" | "ADJUSTMENT";
  referenceNo: string;
  description: string;
  amount: string;
};

type LedgerEntryFormProps = {
  customers: LedgerEntryFormCustomer[];
  fixedCustomerId?: string;
  fixedCustomerName?: string;
  initialEntry?: EditableLedgerEntry;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline" | "ghost";
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function defaultSourceForType(type: "DEBIT" | "CREDIT") {
  return type === "CREDIT" ? "PAYMENT" : "MANUAL";
}

export function LedgerEntryForm({
  customers,
  fixedCustomerId,
  fixedCustomerName,
  initialEntry,
  triggerLabel,
  triggerVariant = "default",
}: LedgerEntryFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [customerId, setCustomerId] = useState(fixedCustomerId || customers[0]?.id || "");
  const [date, setDate] = useState(initialEntry?.date || today());
  const [type, setType] = useState<"DEBIT" | "CREDIT">(initialEntry?.type || "CREDIT");
  const [sourceType, setSourceType] = useState<"PAYMENT" | "MANUAL" | "ADJUSTMENT">(
    initialEntry?.sourceType || "PAYMENT"
  );
  const [amount, setAmount] = useState(initialEntry?.amount || "0");
  const [referenceNo, setReferenceNo] = useState(initialEntry?.referenceNo || "");
  const [description, setDescription] = useState(initialEntry?.description || "");

  const isEdit = Boolean(initialEntry);

  const close = () => {
    if (saving) return;
    setOpen(false);
    setErrors({});
  };

  const submit = async () => {
    setSaving(true);
    setErrors({});

    // Client-side validation
    const validationErrors: Record<string, string[]> = {};
    const amt = Number(amount);
    if (!amount || isNaN(amt) || amt <= 0) {
      validationErrors.amount = ["Amount must be greater than 0"];
    }

    if (Object.keys(validationErrors).length > 0) {
      setSaving(false);
      setErrors(validationErrors);
      return;
    }

    try {
      const payload = {
        customerId,
        date,
        type,
        sourceType,
        amount,
        referenceNo,
        description,
      };

      const result: {
        success: boolean;
        error?: string | Record<string, string[]>;
      } = isEdit
        ? await updateLedgerEntry(initialEntry!.id, payload)
        : await createManualLedgerEntry(payload);

      setSaving(false);

      if (result.success) {
        setOpen(false);
        router.refresh();
        return;
      }

      if (result.error) {
        setErrors(typeof result.error === "string" ? { _form: [result.error] } : result.error);
      }
    } catch (err) {
      setSaving(false);
      toast("error", err instanceof Error ? err.message : "An unexpected error occurred. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={buttonVariants({ variant: triggerVariant })}>
        {!isEdit && <Plus className="mr-2 h-4 w-4" />}
        {triggerLabel || (isEdit ? "Edit Entry" : "Add Entry")}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Ledger Entry" : "Add Ledger Entry"}</DialogTitle>
          <DialogDescription>Debit increases receivable. Credit reduces receivable.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {errors._form && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errors._form.join(", ")}</div>}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Customer</Label>
              {fixedCustomerId ? (
                <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                  {fixedCustomerName || "Selected customer"}
                </div>
              ) : (
                <Select value={customerId} onValueChange={(value) => setCustomerId(value || "")}>
                  <SelectTrigger className="w-full bg-white">
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id}>
                        {customer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {errors.customerId && <p className="text-xs text-red-500">{errors.customerId[0]}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="ledger-date">Date</Label>
              <Input id="ledger-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
              {errors.date && <p className="text-xs text-red-500">{errors.date[0]}</p>}
            </div>

            <div className="space-y-2">
              <Label>Entry Type</Label>
              <Select
                value={type}
                onValueChange={(value) => {
                  const nextType = (value || "CREDIT") as "DEBIT" | "CREDIT";
                  setType(nextType);
                  setSourceType(defaultSourceForType(nextType));
                }}
              >
                <SelectTrigger className="w-full bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CREDIT">Credit - Payment / Reduction</SelectItem>
                  <SelectItem value="DEBIT">Debit - Charge / Increase</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Source Type</Label>
              <Select value={sourceType} onValueChange={(value) => setSourceType((value || "MANUAL") as "PAYMENT" | "MANUAL" | "ADJUSTMENT")}>
                <SelectTrigger className="w-full bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PAYMENT">Payment Received</SelectItem>
                  <SelectItem value="MANUAL">Manual Entry</SelectItem>
                  <SelectItem value="ADJUSTMENT">Adjustment</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ledger-amount">Amount</Label>
              <Input id="ledger-amount" type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
              {errors.amount && <p className="text-xs text-red-500">{errors.amount[0]}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="ledger-ref">Reference No</Label>
              <Input id="ledger-ref" value={referenceNo} onChange={(event) => setReferenceNo(event.target.value)} placeholder="Receipt, memo, correction no." />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ledger-description">Description</Label>
            <Textarea id="ledger-description" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} placeholder="Short accounting note" />
            {errors.description && <p className="text-xs text-red-500">{errors.description[0]}</p>}
          </div>
        </div>

        <DialogFooter showCloseButton>
          <Button type="button" onClick={submit} disabled={saving || !customerId}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {saving ? "Saving..." : "Save Entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
