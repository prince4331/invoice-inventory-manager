"use client";

import { useState } from "react";
import { CompanySettings } from "@prisma/client";
import { updateSettings } from "@/lib/actions/settings-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Loader2 } from "lucide-react";

interface SettingsState {
  companyName: string;
  companySubtitle: string;
  address: string;
  invoiceNextNumber: string;
  recipientSignature: string;
  authorizedSignature: string;
}

export function SettingsForm({ initialData }: { initialData: CompanySettings }) {
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successAt, setSuccessAt] = useState<number | null>(null);
  const [invoiceNumberError, setInvoiceNumberError] = useState("");

  const [form, setForm] = useState<SettingsState>({
    companyName: initialData.companyName ?? "",
    companySubtitle: initialData.companySubtitle ?? "",
    address: initialData.address ?? "",
    invoiceNextNumber: String(initialData.invoiceNextNumber ?? ""),
    recipientSignature: initialData.recipientSignature ?? "",
    authorizedSignature: initialData.authorizedSignature ?? "",
  });

  const [initialForm, setInitialForm] = useState<SettingsState>({
    companyName: initialData.companyName ?? "",
    companySubtitle: initialData.companySubtitle ?? "",
    address: initialData.address ?? "",
    invoiceNextNumber: String(initialData.invoiceNextNumber ?? ""),
    recipientSignature: initialData.recipientSignature ?? "",
    authorizedSignature: initialData.authorizedSignature ?? "",
  });

  const isDirty =
    form.companyName !== initialForm.companyName ||
    form.companySubtitle !== initialForm.companySubtitle ||
    form.address !== initialForm.address ||
    form.invoiceNextNumber !== initialForm.invoiceNextNumber ||
    form.recipientSignature !== initialForm.recipientSignature ||
    form.authorizedSignature !== initialForm.authorizedSignature;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg("");
    setErrorMsg("");
    setInvoiceNumberError("");

    // Validate invoiceNextNumber is a positive integer
    const nextNum = Number(form.invoiceNextNumber);
    if (!form.invoiceNextNumber || isNaN(nextNum) || !Number.isInteger(nextNum) || nextNum <= 0) {
      setInvoiceNumberError("Must be a positive whole number");
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.set("companyName", form.companyName);
    formData.set("companySubtitle", form.companySubtitle);
    formData.set("address", form.address);
    formData.set("invoiceNextNumber", form.invoiceNextNumber);
    formData.set("recipientSignature", form.recipientSignature);
    formData.set("authorizedSignature", form.authorizedSignature);

    const result = await updateSettings(formData);

    if (result.success) {
      setSuccessMsg("Settings updated successfully!");
    } else {
      setErrorMsg(result.error || "Failed to update settings.");
    }
    setLoading(false);
    if (result.success) {
      setSuccessAt(Date.now());
      setInitialForm(form);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {successMsg && (
        <div className="p-3 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-sm flex items-center justify-between">
          <div>{successMsg}</div>
          {successAt && <div className="text-xs text-emerald-700/80">Saved {new Date(successAt).toLocaleTimeString()}</div>}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-md text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="companyName">Company Name</Label>
          <Input id="companyName" name="companyName" value={form.companyName} onChange={handleChange} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="companySubtitle">Company Subtitle</Label>
          <Input id="companySubtitle" name="companySubtitle" value={form.companySubtitle} onChange={handleChange} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="address">Address</Label>
          <Input id="address" name="address" value={form.address} onChange={handleChange} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="invoiceNextNumber">Next Invoice Number</Label>
          <Input
            id="invoiceNextNumber"
            name="invoiceNextNumber"
            type="number"
            min="1"
            value={form.invoiceNextNumber}
            onChange={(e) => { handleChange(e); setInvoiceNumberError(""); }}
            required
          />
          {invoiceNumberError && <p className="text-xs text-red-500 mt-1">{invoiceNumberError}</p>}
        </div>

        <div className="space-y-2 md:col-span-2 pt-4 border-t border-slate-100">
          <h3 className="font-medium text-sm text-slate-700 mb-2">Signatures</h3>
        </div>

        <div className="space-y-2">
          <Label htmlFor="recipientSignature">Recipient Signature Text</Label>
          <Input id="recipientSignature" name="recipientSignature" value={form.recipientSignature} onChange={handleChange} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="authorizedSignature">Authorized Signature Text</Label>
          <Input id="authorizedSignature" name="authorizedSignature" value={form.authorizedSignature} onChange={handleChange} />
        </div>
      </div>
      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between">
        <div className="text-sm text-slate-500">Changes affect future invoices and previews only. Finalized invoices are not modified.</div>
        <div className="mt-3 sm:mt-0">
          <Button type="submit" disabled={loading || !isDirty} className="bg-blue-600 hover:bg-blue-700 text-white">
            {loading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {loading ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </div>
    </form>
  );
}
