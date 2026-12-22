"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Eye, Loader2, Plus, Save, Trash2 } from "lucide-react";
import {
  createDraftChallan,
  searchChallanCustomers,
  updateDraftChallan,
} from "@/lib/actions/challan-actions";
import { searchStockItems } from "@/lib/actions/stock-actions";
import { validateChallanSubmission, type ChallanItemRow } from "@/lib/challan-validators";
import { normalizeUnit, stockUnits } from "@/lib/stock-validators";
import { toDecimalString } from "@/lib/utils-invoice";

type CustomerOption = { id: string; name: string; address: string | null; phone?: string | null };

interface ChallanFormProps {
  mode: "create" | "edit";
  defaultChallanNumber: number;
  challanId?: string;
  customers: CustomerOption[];
  initialData?: {
    challanNumber: number;
    date: string;
    customerName: string;
    customerAddress: string;
    phone: string;
    customerId?: string;
    items: ChallanItemRow[];
  };
}

const unitOptions = stockUnits;

const emptyItem: ChallanItemRow = {
  description: "",
  quantity: "1",
  unit: "Piece",
};

function validateChallanNumberInput(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Challan number is required";
  }

  const parsed = Number(trimmed);
  if (!/^\d+$/.test(trimmed) || parsed <= 0 || !Number.isSafeInteger(parsed) || parsed > 2147483647) {
    return "Challan number must be a positive integer";
  }

  return null;
}

export function ChallanForm({
  mode,
  defaultChallanNumber,
  challanId,
  customers,
  initialData,
}: ChallanFormProps) {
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

  const [challanNumber, setChallanNumber] = useState(String(initialData?.challanNumber ?? defaultChallanNumber));
  const [date, setDate] = useState(initialData?.date ?? new Date().toISOString().split("T")[0]);
  const [customerName, setCustomerName] = useState(initialData?.customerName ?? "");
  const [customerAddress, setCustomerAddress] = useState(initialData?.customerAddress ?? "");
  const [phone, setPhone] = useState(initialData?.phone ?? "");
  const [customerId, setCustomerId] = useState<string | undefined>(initialData?.customerId ?? undefined);
  const [items, setItems] = useState<ChallanItemRow[]>(
    initialData?.items?.length
      ? initialData.items.map((item) => ({ ...item, unit: normalizeUnit(item.unit) }))
      : [{ ...emptyItem }]
  );
  const [stockSuggestions, setStockSuggestions] = useState<Record<number, Array<{ id: string; materialName: string; itemCode?: string | null; unit: string; rate: string; balance?: string }>>>({});
  const suggestionTimers = useRef<Record<number, number>>({});

  const [searchQuery, setSearchQuery] = useState("");
  const [manualModeNote, setManualModeNote] = useState(false);
  const [customerSuggestions, setCustomerSuggestions] = useState<
    CustomerOption[]
  >([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchCustomerDebounced = useCallback(async (q: string) => {
    if (q.length < 2) {
      setCustomerSuggestions([]);
      return;
    }

    const results = await searchChallanCustomers(q);
    setCustomerSuggestions(results);
    setShowSuggestions(results.length > 0);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => searchCustomerDebounced(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery, searchCustomerDebounced]);

  const selectedCustomer = customerId ? customers.find((customer) => customer.id === customerId) : undefined;
  const customerOptions =
    customerId && !selectedCustomer
    ? [{ id: customerId, name: customerName || "Selected Customer", address: customerAddress || null, phone: phone || null }, ...customers]
      : customers;

  const switchToManualMode = () => {
    setCustomerId(undefined);
    setManualModeNote(true);
  };

  const applyCustomerSelection = (customer: CustomerOption) => {
    setCustomerId(customer.id);
    setCustomerName(customer.name);
    setCustomerAddress(customer.address || "");
    setPhone(customer.phone || "");
    setSearchQuery(customer.name);
    setShowSuggestions(false);
    setManualModeNote(false);
  };

  const updateItem = (index: number, field: keyof ChallanItemRow, value: string) => {
    setIsDirty(true);
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: field === "unit" ? normalizeUnit(value) : value,
      };
      return updated;
    });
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
    setItems((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleSubmit = async () => {
    setSaving(true);
    setErrors({});

    try {
      const challanNumberError = validateChallanNumberInput(challanNumber);
      const submissionErrors = validateChallanSubmission({
        customerName,
        items: items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
        })),
      });

      if (challanNumberError) {
        submissionErrors.challanNumber = [challanNumberError];
      }

      if (Object.keys(submissionErrors).length > 0) {
        setSaving(false);
        setErrors(submissionErrors);
        return;
      }

      const formData = {
        challanNumber: challanNumber.trim(),
        date,
        customerName: customerName.trim(),
        customerAddress: customerAddress.trim(),
        customerId: customerId ?? undefined,
        phone: phone.trim(),
        items: items.map((item) => ({
          description: item.description.trim(),
          quantity: toDecimalString(item.quantity),
          unit: item.unit || "pcs",
        })),
      };

      const result =
        mode === "create"
          ? await createDraftChallan(formData)
          : await updateDraftChallan(challanId!, formData);

      setSaving(false);

      if (result.success) {
        setIsDirty(false);
        if (mode === "create" && "challanId" in result) {
          router.push(`/challans/${result.challanId}`);
        } else {
          router.push(`/challans/${challanId}`);
        }
        return;
      }

      if ("error" in result && result.error) {
        setErrors(result.error as Record<string, string[]>);
      }
    } catch (err) {
      setSaving(false);
      toast("error", err instanceof Error ? err.message : "An unexpected error occurred. Please try again.");
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          {mode === "create" ? "Create Challan" : "Edit Draft Challan"}
        </h1>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button variant="outline" onClick={() => router.back()} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (challanId) router.push(`/challans/${challanId}`);
            }}
            disabled={mode === "create" || !challanId}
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

      {errors._form && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-md text-sm">
          {errors._form.join(", ")}
        </div>
      )}

      <Card className="shadow-sm border-slate-200">
        <CardHeader>
          <CardTitle>Challan Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="challanNumber">Challan No</Label>
              <Input
                id="challanNumber"
                type="number"
                value={challanNumber}
                onChange={(event) => { setChallanNumber(event.target.value); setIsDirty(true); }}
                step="1"
              />
              <p className="text-xs text-slate-500">Auto-generated. You can edit before finalizing.</p>
              {errors.challanNumber && <p className="text-xs text-red-500">{errors.challanNumber[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" value={date} onChange={(event) => { setDate(event.target.value); setIsDirty(true); }} />
              {errors.date && <p className="text-xs text-red-500">{errors.date[0]}</p>}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-slate-200">
        <CardHeader>
          <CardTitle>Customer Information</CardTitle>
        </CardHeader>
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

                  const selected = customers.find((customer) => customer.id === value);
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
                  {customerOptions.map((customer) => (
                    <SelectItem key={customer.id} value={customer.id}>
                      {customer.name}
                      {customer.address ? ` - ${customer.address}` : ""}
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
                onChange={(event) => setSearchQuery(event.target.value)}
                onFocus={() => customerSuggestions.length > 0 && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Search by customer name"
                role="combobox"
                aria-expanded={showSuggestions}
                aria-haspopup="listbox"
                aria-controls="challan-customer-suggestions"
              />
              {showSuggestions && (
                <div id="challan-customer-suggestions" role="listbox" className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-40 overflow-auto">
                  {customerSuggestions.length === 0 ? (
                    <div className="p-3 text-sm text-slate-500">No saved customers found.</div>
                  ) : (
                    customerSuggestions.map((customer) => (
                      <button
                        key={customer.id}
                        type="button"
                        role="option"
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 text-sm"
                        onMouseDown={() => applyCustomerSelection(customer)}
                      >
                        <div className="font-medium">{customer.name}</div>
                        {customer.address && <div className="text-slate-400 text-xs truncate">{customer.address}</div>}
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
                onChange={(event) => {
                  const value = event.target.value;
                  if (customerId && selectedCustomer && value !== selectedCustomer.name) {
                    switchToManualMode();
                  }
                  setCustomerName(value);
                  setIsDirty(true);
                }}
                placeholder="Enter customer name"
              />
              {errors.customerName && <p className="text-xs text-red-500">{errors.customerName[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={phone} onChange={(event) => { setPhone(event.target.value); setIsDirty(true); }} placeholder="Optional phone" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="customerAddress">Address</Label>
              <Input
                id="customerAddress"
                value={customerAddress}
                onChange={(event) => {
                  const value = event.target.value;
                  const selectedAddress = selectedCustomer?.address || "";
                  if (customerId && value !== selectedAddress) {
                    switchToManualMode();
                  }
                  setCustomerAddress(value);
                  setIsDirty(true);
                }}
                placeholder="Enter customer address"
              />
            </div>
          </div>

          {customerId && (
            <p className="text-xs text-emerald-600 mt-3">
              Linked to saved customer: {selectedCustomer?.name || "selected record"}
            </p>
          )}
          {!customerId && manualModeNote && <p className="text-xs text-amber-700 mt-3">Using manual customer details.</p>}
        </CardContent>
      </Card>

      <Card className="shadow-sm border-slate-200">
        <CardHeader className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <CardTitle>Items</CardTitle>
          <Button variant="outline" size="sm" onClick={addItem} className="w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-1" />
            Add Item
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
                      onChange={(event) => updateItem(index, "description", event.target.value)}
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
                        onChange={(event) => updateItem(index, "quantity", event.target.value)}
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
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">Sl.</TableHead>
                  <TableHead className="min-w-[260px]">Description of Goods</TableHead>
                  <TableHead className="w-32">Quantity</TableHead>
                  <TableHead className="w-28">Unit</TableHead>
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
                          onChange={(event) => updateItem(index, "description", event.target.value)}
                          placeholder="Item description"
                          className="border-slate-200"
                          role="combobox"
                          aria-expanded={stockSuggestions[index] && stockSuggestions[index].length > 0}
                          aria-haspopup="listbox"
                          aria-controls={`challan-stock-suggestions-${index}`}
                        />
                        {stockSuggestions[index] && stockSuggestions[index].length > 0 && (
                          <div id={`challan-stock-suggestions-${index}`} role="listbox" className="absolute z-10 bg-white border border-slate-200 mt-1 w-full rounded-sm shadow max-h-40 overflow-auto">
                            {stockSuggestions[index].map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                role="option"
                                className="w-full text-left px-2 py-1 hover:bg-slate-50 text-sm"
                                onMouseDown={() => {
                                  updateItem(index, "description", s.materialName + (s.itemCode ? ` (${s.itemCode})` : ""));
                                  updateItem(index, "unit", s.unit || "Piece");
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
                        onChange={(event) => updateItem(index, "quantity", event.target.value)}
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
    </div>
  );
}
