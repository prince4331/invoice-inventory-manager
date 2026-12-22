"use client";

import { useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

export function StockImportExport({ categorySlug }: { categorySlug?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [busy, setBusy] = useState(false);

  const exportUrl = `/api/stock/export${categorySlug ? `?category=${categorySlug}` : ""}`;

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const body = new FormData();
      body.set("file", file);
      if (categorySlug) body.set("category", categorySlug);
      const response = await fetch("/api/stock/import", { method: "POST", body });
      setBusy(false);
      if (!response.ok) {
        const payload = await response.json().catch(() => ({ error: "Import failed" }));
        toast("error", payload.error || "Import failed");
        return;
      }
      toast("success", "Stock imported successfully");
      router.refresh();
    } catch (err) {
      setBusy(false);
      toast("error", err instanceof Error ? err.message : "Import failed. Please try again.");
    }
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Button type="button" variant="outline" onClick={() => { window.location.href = exportUrl + (searchParams.toString() && !categorySlug ? `?${searchParams.toString()}` : ""); }}><Download className="mr-2 h-4 w-4" />Export Excel</Button>
      <input ref={inputRef} type="file" accept=".xlsx,.csv" className="hidden" onChange={(event) => upload(event.target.files?.[0])} />
      <Button type="button" variant="outline" disabled={busy} onClick={() => inputRef.current?.click()}><Upload className="mr-2 h-4 w-4" />{busy ? "Importing..." : "Import Excel"}</Button>
    </div>
  );
}
