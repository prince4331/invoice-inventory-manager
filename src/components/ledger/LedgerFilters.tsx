"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function LedgerFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState(searchParams.get("q") || "");

  const update = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (value && value !== "ALL") params.set(key, value);
    else params.delete(key);
    startTransition(() => router.push(`?${params.toString()}`));
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    update("q", query.trim());
  };

  const clear = () => {
    setQuery("");
    startTransition(() => router.push(window.location.pathname));
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-[minmax(220px,1.2fr)_160px_160px_160px_160px_auto]">
        <form onSubmit={submitSearch} className="relative flex gap-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reference or note" className="pl-9" />
          <Button type="submit" variant="outline">Search</Button>
        </form>

        <Input type="date" value={searchParams.get("from") || ""} onChange={(event) => update("from", event.target.value)} />
        <Input type="date" value={searchParams.get("to") || ""} onChange={(event) => update("to", event.target.value)} />

        <Select value={searchParams.get("type") || "ALL"} onValueChange={(value) => update("type", value || "ALL")}>
          <SelectTrigger className="w-full bg-white"><SelectValue placeholder="Entry type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            <SelectItem value="DEBIT">Debit Only</SelectItem>
            <SelectItem value="CREDIT">Credit Only</SelectItem>
          </SelectContent>
        </Select>

        <Select value={searchParams.get("source") || "ALL"} onValueChange={(value) => update("source", value || "ALL")}>
          <SelectTrigger className="w-full bg-white"><SelectValue placeholder="Source" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Sources</SelectItem>
            <SelectItem value="INVOICE">Invoices</SelectItem>
            <SelectItem value="PAYMENT">Payments</SelectItem>
            <SelectItem value="MANUAL">Manual</SelectItem>
            <SelectItem value="ADJUSTMENT">Adjustments</SelectItem>
          </SelectContent>
        </Select>

        <Button type="button" variant="outline" onClick={clear}>Clear</Button>
      </div>
    </div>
  );
}
