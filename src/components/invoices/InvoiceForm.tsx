"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Trash2, Save, Eye, Loader2 } from "lucide-react";
import {
  calculateInvoiceSummary,
  calculateLineAmount,
  formatCurrency,
  numberToWords,
  toDecimalString,
  validateInvoiceSubmission,
} from "@/lib/utils-invoice";
import { createDraftInvoice, updateDraftInvoice, searchCustomers } from "@/lib/actions/invoice-actions";
import { searchStockItems } from "@/lib/actions/stock-actions";
import { normalizeUnit, stockUnits } from "@/lib/stock-validators";
import type { InvoiceItemRow } from "@/lib/validators";

type CustomerOption = { id: string; name: string; address: string | null; phone?: string | null };

interface InvoiceFormProps {
  mode: "create" | "edit";
  invoiceId?: string;
  defaultInvoiceNumber: number;
  customers: CustomerOption[];
  initialData?: {
    invoiceNumber: number;
    date: string;
    customerName: string;
    customerAddress: string;
    phone: string;
    advanceAmount: string;
    notes: string;
    customerId?: string;
    items: InvoiceItemRow[];
  };
}

const unitOptions = stockUnits;

const emptyItem: InvoiceItemRow = {
  description: "",
  quantity: "1",
  unit: "Piece",
  price: "0",
  amount: "0",
};

function validateInvoiceNumberInput(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Invoice number is required";
  }

  const parsed = Number(trimmed);
  if (!/^\d+$/.test(trimmed) || parsed <= 0 || !Number.isSafeInteger(parsed) || parsed > 2147483647) {
    return "Invoice number must be a positive integer";
  }

  return null;
}

export function InvoiceForm({ mode, invoiceId, defaultInvoiceNumber, customers, initialData }: InvoiceFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [isDirty, setIsDirty] = useState(false);

  // Dirty form protection
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const [invoiceNumber, setInvoiceNumber] = useState(String(initialData?.invoiceNumber ?? defaultInvoiceNumber));
  const [date, setDate] = useState(initialData?.date ?? new Date().toISOString().split("T")[0]);
  const [customerName, setCustomerName] = useState(initialData?.customerName ?? "");
  const [customerAddress, setCustomerAddress] = useState(initialData?.customerAddress ?? "");
  const [phone, setPhone] = useState(initialData?.phone ?? "");
  const [customerId, setCustomerId] = useState<string | undefined>(initialData?.customerId ?? undefined);
  const [advanceAmount, setAdvanceAmount] = useState(initialData?.advanceAmount ?? "0");
  const [notes, setNotes] = useState(initialData?.notes ?? "");
  const [items, setItems] = useState<InvoiceItemRow[]>(
    initialData?.items?.length
      ? initialData.items.map((item) => ({ ...item, unit: normalizeUnit(item.unit) }))
      : [{ ...emptyItem }]
  );
  const [stockSuggestions, setStockSuggestions] = useState<Record<number, Array<{ id: string; materialName: string; itemCode?: string | null; unit: string; rate: string; balance?: string }>>>({});
  const suggestionTimers = useRef<Record<number, number>>({});

  // Customer selection modes
  const [searchQuery, setSearchQuery] = useState("");
  const [manualModeNote, setManualModeNote] = useState(false);

  // Customer suggestions
  const [customerSuggestions, setCustomerSuggestions] = useState<CustomerOption[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchCustomerDebounced = useCallback(async (q: string) => {
    if (q.length < 2) { setCustomerSuggestions([]); return; }
    const results = await searchCustomers(q);
    setCustomerSuggestions(results);
    setShowSuggestions(results.length > 0);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => searchCustomerDebounced(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery, searchCustomerDebounced]);

  const selectedCustomer = customerId ? customers.find((c) => c.id === customerId) : undefined;
  const customerOptions =
    customerId && !selectedCustomer
    ? [{ id: customerId, name: customerName || "Selected Customer", address: customerAddress || null, phone: phone || null }, ...customers]
      : customers;

  const applyCustomerSelection = (customer: CustomerOption) => {
    setCustomerId(customer.id);
    setCustomerName(customer.name);
    setCustomerAddress(customer.address || "");
    setPhone(customer.phone || "");
    setSearchQuery(customer.name);
    setShowSuggestions(false);
    setManualModeNote(false);
  };

  const switchToManualMode = () => {
    setCustomerId(undefined);
    setManualModeNote(true);
  };

  const markDirty = useCallback(() => setIsDirty(true), []);

  // Calculation helpers
  const calculateItemAmount = (quantity: string, price: string): string => {
    return toDecimalString(calculateLineAmount(quantity, price));
  };

  const invoiceSummary = useMemo(
    () =>
      calculateInvoiceSummary(
        items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          price: item.price,
        })),
        advanceAmount
      ),
    [items, advanceAmount]
  );

  const totalAmount = invoiceSummary.total;
  const balanceAmount = invoiceSummary.balance;
  const advanceExceedsTotal = invoiceSummary.advance.gt(invoiceSummary.total);

  const updateItem = (index: number, field: keyof InvoiceItemRow, value: string) => {
    setIsDirty(true);
    setItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index] };

      if (field === "quantity") {
        item.quantity = value;
        item.amount = calculateItemAmount(item.quantity, item.price);
      } else if (field === "price") {
        item.price = value;
        item.amount = calculateItemAmount(item.quantity, item.price);
      } else if (field === "unit") {
        item.unit = normalizeUnit(value);
      } else if (field === "description") {
        item.description = value;
      }

      updated[index] = item;
      return updated;
    });
    // Trigger stock suggestions when editing description
    if (field === "description") {
      const q = value.trim();
      if (suggestionTimers.current[index]) window.clearTimeout(suggestionTimers.current[index]);
      if (q.length < 2) {
        setStockSuggestions((s) => ({ ...s, [index]: [] }));
        return;
      }
      suggestionTimers.current[index] = window.setTimeout(async () => {
        try {
          const results = await searchStockItems(q);
          setStockSuggestions((s) => ({ ...s, [index]: results }));
        } catch {
          setStockSuggestions((s) => ({ ...s, [index]: [] }));
        }
      }, 250) as unknown as number;
    }
  };

  const addItem = () => {
    setItems((prev) => [...prev, { ...emptyItem }]);
  };

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    setSaving(true);
    setErrors({});

    try {
      const invoiceNumberError = validateInvoiceNumberInput(invoiceNumber);
      const submissionErrors = validateInvoiceSubmission({
        customerName,
        items: items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          price: item.price,
        })),
        advanceAmount,
      });

      if (invoiceNumberError) {
        submissionErrors.invoiceNumber = [invoiceNumberError];
      }

      if (Object.keys(submissionErrors).length > 0) {
        setSaving(false);
        setErrors(submissionErrors);
        return;
      }

      const normalizedSummary = calculateInvoiceSummary(
        items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          price: item.price,
        })),
        advanceAmount
      );

      const formData = {
        invoiceNumber: invoiceNumber.trim(),
        date,
        customerName: customerName.trim(),
        customerAddress: customerAddress.trim(),
        phone: phone.trim(),
        customerId: customerId ?? undefined,
        advanceAmount: toDecimalString(advanceAmount),
        notes: notes.trim(),
        items: normalizedSummary.items.map((item) => ({
          description: item.description.trim(),
          quantity: toDecimalString(item.quantity),
          unit: item.unit || "pcs",
          price: toDecimalString(item.price),
        })),
      };

      let result;
      if (mode === "create") {
        result = await createDraftInvoice(formData);
      } else {
        result = await updateDraftInvoice(invoiceId!, formData);
      }

      setSaving(false);

      if (result.success) {
        setIsDirty(false);
        if (mode === "create" && "invoiceId" in result) {
          router.push(`/invoices/${result.invoiceId}/preview`);
        } else {
          router.push(`/invoices/${invoiceId}/preview`);
        }
      } else if (result.error) {
        if (typeof result.error === "string") {
          setErrors({ _form: [result.error] });
        } else {
          setErrors(result.error as Record<string, string[]>);
        }
      }
    } catch (err) {
      setSaving(false);
      toast("error", err instanceof Error ? err.message : "An unexpected error occurred. Please try again.");
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          {mode === "create" ? "Create Invoice" : "Edit Draft Invoice"}
        </h1>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button variant="outline" onClick={() => router.back()} className="w-full sm:w-auto">Cancel</Button>
          <Button
            variant="outline"
            onClick={() => {
              if (invoiceId) router.push(`/invoices/${invoiceId}/preview`);
            }}
            disabled={mode === "create" || !invoiceId}
            className="w-full sm:w-auto"
          >
            <Eye className="w-4 h-4 mr-2" />
            Preview
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto" onClick={handleSubmit} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            {saving ? "Saving..." : "Save Draft"}
          </Button>
        </div>
      </div>

      {/* Form errors */}
      {errors._form && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-md text-sm">{errors._form.join(", ")}</div>
      )}

      {/* Invoice Details */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader><CardTitle>Invoice Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="invoiceNumber">Invoice Number</Label>
              <Input
                id="invoiceNumber"
                type="number"
                value={invoiceNumber}
                onChange={(e) => { setInvoiceNumber(e.target.value); markDirty(); }}
                step="1"
              />
              <p className="text-xs text-slate-500">Auto-generated. You can edit before finalizing.</p>
              {errors.invoiceNumber && <p className="text-xs text-red-500">{errors.invoiceNumber[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" value={date} onChange={(e) => { setDate(e.target.value); markDirty(); }} />
              {errors.date && <p className="text-xs text-red-500">{errors.date[0]}</p>}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Customer Info */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader><CardTitle>Customer Information</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500 mb-4">Select a saved customer or type a new one manually.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-2">
              <Label htmlFor="existingCustomer">Select Existing Customer</Label>
              <Select
                value={customerId || "manual"}
                onValueChange={(value) => {
                  if (value === "manual") {
                    switchToManualMode();
                    return;
                  }

                  const selected = customers.find((c) => c.id === value);
                  if (selected) {
                    applyCustomerSelection(selected);
                  }
                }}
              >
                <SelectTrigger id="existingCustomer" className="w-full h-10">
                  <SelectValue placeholder="Choose a saved customer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Use New Customer / Manual Entry</SelectItem>
                  {customerOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}{c.address ? ` - ${c.address}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {customers.length === 0 && (
                <p className="text-xs text-slate-500">No saved customers yet. Type customer details manually.</p>
              )}
            </div>

            <div className="space-y-2 relative">
              <Label htmlFor="customerSearch">Search Saved Customer</Label>
              <Input
                id="customerSearch"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => customerSuggestions.length > 0 && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Search by customer name"
                role="combobox"
                aria-expanded={showSuggestions}
                aria-haspopup="listbox"
                aria-controls="customer-suggestions"
              />
              {showSuggestions && (
                <div id="customer-suggestions" role="listbox" className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-40 overflow-auto">
                  {customerSuggestions.length === 0 ? (
                    <div className="p-3 text-sm text-slate-500">No saved customers yet. Type customer details manually.</div>
                  ) : (
                    customerSuggestions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        role="option"
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 text-sm"
                        onMouseDown={() => {
                          applyCustomerSelection(c);
                        }}
                      >
                        <div className="font-medium">{c.name}</div>
                        {c.address && <div className="text-slate-400 text-xs truncate">{c.address}</div>}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="customerName">Customer Name</Label>
              <Input
                id="customerName"
                value={customerName}
                onChange={(e) => {
                  const value = e.target.value;
                  if (customerId && selectedCustomer && value !== selectedCustomer.name) {
                    switchToManualMode();
                  }
                  setCustomerName(value);
                  markDirty();
                }}
                placeholder="Enter customer name"
              />
              {errors.customerName && <p className="text-xs text-red-500">{errors.customerName[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerAddress">Customer Address</Label>
              <Input
                id="customerAddress"
                value={customerAddress}
                onChange={(e) => {
                  const value = e.target.value;
                  const selectedAddress = selectedCustomer?.address || "";
                  if (customerId && value !== selectedAddress) {
                    switchToManualMode();
                  }
                  setCustomerAddress(value);
                  markDirty();
                }}
                placeholder="Enter customer address"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); markDirty(); }}
                placeholder="Enter phone number"
              />
            </div>
          </div>

          {customerId && (
            <p className="text-xs text-emerald-600 mt-3">Linked to saved customer: {selectedCustomer?.name || "selected record"}</p>
          )}
          {!customerId && manualModeNote && (
            <p className="text-xs text-amber-700 mt-3">Using manual customer details.</p>
          )}
        </CardContent>
      </Card>

      {/* Item Table */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <CardTitle>Items</CardTitle>
          <Button variant="outline" size="sm" onClick={addItem} className="w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-1" /> Add Item
          </Button>
        </CardHeader>
        <CardContent>
          {errors.items && <p className="text-xs text-red-500 mb-2">{errors.items[0]}</p>}
          <div className="space-y-4 md:hidden">
            {items.map((item, index) => (
              <Card key={index} className="border border-slate-200 bg-slate-50/40 shadow-none">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold text-slate-700">Sl No. {index + 1}</div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeItem(index)}
                      disabled={items.length <= 1}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 px-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label>Description of Goods</Label>
                    <Input
                      value={item.description}
                      onChange={(e) => updateItem(index, "description", e.target.value)}
                      placeholder="Item description"
                      className="border-slate-200"
                    />
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)_110px] gap-3 items-end">
                    <div className="space-y-2 min-w-0">
                      <Label>Quantity</Label>
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateItem(index, "quantity", e.target.value)}
                        step="0.01"
                        className="border-slate-200"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Unit</Label>
                      <Select
                        value={item.unit || "pcs"}
                        onValueChange={(value) => {
                          if (value) updateItem(index, "unit", value);
                        }}
                      >
                        <SelectTrigger className="w-full h-10 border-slate-200">
                          <SelectValue placeholder="pcs" />
                        </SelectTrigger>
                        <SelectContent>
                          {unitOptions.map((unit) => (
                            <SelectItem key={unit} value={unit}>
                              {unit}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Price</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={item.price}
                      onChange={(e) => updateItem(index, "price", e.target.value)}
                      min={0}
                      className="border-slate-200"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Amount</Label>
                    <div className="text-right font-medium text-slate-700 px-3 py-2 bg-white rounded border border-slate-200">
                      {formatCurrency(invoiceSummary.items[index]?.amount ?? "0")}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">Sl.</TableHead>
                  <TableHead className="min-w-[200px]">Description of Goods</TableHead>
                  <TableHead className="w-24">Qty</TableHead>
                  <TableHead className="w-24">Unit</TableHead>
                  <TableHead className="w-32">Price</TableHead>
                  <TableHead className="w-32">Amount</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell className="text-center font-medium text-slate-500">{index + 1}</TableCell>
                    <TableCell>
                      <div className="relative">
                        <Input
                          value={item.description}
                          onChange={(e) => updateItem(index, "description", e.target.value)}
                          placeholder="Item description"
                          className="border-slate-200"
                          role="combobox"
                          aria-expanded={stockSuggestions[index] && stockSuggestions[index].length > 0}
                          aria-haspopup="listbox"
                          aria-controls={`stock-suggestions-${index}`}
                        />
                        {stockSuggestions[index] && stockSuggestions[index].length > 0 && (
                          <div id={`stock-suggestions-${index}`} role="listbox" className="absolute z-10 bg-white border border-slate-200 mt-1 w-full rounded-sm shadow max-h-40 overflow-auto">
                            {stockSuggestions[index].map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                role="option"
                                className="w-full text-left px-2 py-1 hover:bg-slate-50 text-sm"
                                onMouseDown={() => {
                                  updateItem(index, "description", s.materialName + (s.itemCode ? ` (${s.itemCode})` : ""));
                                  updateItem(index, "unit", s.unit || "Piece");
                                  updateItem(index, "price", s.rate || "0");
                                  updateItem(index, "stockItemId", s.id);
                                  setStockSuggestions((sc) => ({ ...sc, [index]: [] }));
                                }}
                              >
                                <div className="font-medium">{s.materialName}</div>
                                <div className="text-xs text-slate-500">{s.itemCode || s.unit} — {s.balance} {s.unit}</div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateItem(index, "quantity", e.target.value)}
                        step="0.01"
                        className="border-slate-200"
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        value={item.unit || "pcs"}
                        onValueChange={(value) => {
                          if (value) updateItem(index, "unit", value);
                        }}
                      >
                        <SelectTrigger className="w-full h-10 border-slate-200">
                          <SelectValue placeholder="pcs" />
                        </SelectTrigger>
                        <SelectContent>
                          {unitOptions.map((unit) => (
                            <SelectItem key={unit} value={unit}>
                              {unit}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        value={item.price}
                        onChange={(e) => updateItem(index, "price", e.target.value)}
                        min={0}
                        className="border-slate-200"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="text-right font-medium text-slate-700 px-2 py-2 bg-slate-50 rounded">
                        {formatCurrency(invoiceSummary.items[index]?.amount ?? "0")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(index)}
                        disabled={items.length <= 1}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Totals & Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Notes */}
        <Card className="shadow-sm border-slate-200">
          <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
          <CardContent>
            <Textarea
              value={notes}
              onChange={(e) => { setNotes(e.target.value); markDirty(); }}
              placeholder="Optional notes..."
              rows={4}
            />
          </CardContent>
        </Card>

        {/* Summary */}
        <Card className="shadow-sm border-slate-200">
          <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between text-lg">
              <span className="text-slate-600">Total</span>
              <span className="font-bold text-slate-900">{formatCurrency(totalAmount)}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <Label className="text-slate-600 shrink-0">Advance</Label>
              <Input
                type="number"
                step="0.01"
                value={advanceAmount}
                onChange={(e) => { setAdvanceAmount(e.target.value); markDirty(); }}
                min={0}
                className="max-w-[160px] text-right"
              />
            </div>
            {advanceExceedsTotal && (
              <p className="text-xs text-red-500 text-right">Advance cannot exceed the invoice total</p>
            )}
            <Separator />
            <div className="flex justify-between text-lg">
              <span className="text-slate-600">Balance</span>
              <span className={`font-bold ${advanceExceedsTotal ? "text-red-600" : "text-emerald-600"}`}>
                {formatCurrency(balanceAmount)}
              </span>
            </div>
            <Separator />
            <div className="pt-2">
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Amount in Words</p>
              <p className="text-sm font-medium text-slate-700 italic break-words">{numberToWords(totalAmount)}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
