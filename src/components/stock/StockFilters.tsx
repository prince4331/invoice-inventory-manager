"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function StockFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState(searchParams.get("q") || "");

  const update = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (value && value !== "ALL") params.set(key, value); else params.delete(key);
    startTransition(() => router.push(`/stock?${params.toString()}`));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    update("q", query.trim());
  };

  return (
    <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-none sm:shadow-sm">
      <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap">
        {/* Search */}
        <form onSubmit={submit} className="relative flex w-full flex-col gap-2 sm:flex-row sm:items-center flex-1 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search materials..."
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline" className="w-full sm:w-auto shrink-0">
            Search
          </Button>
        </form>

        {/* Filters */}
        <div className="flex w-full flex-wrap gap-2">
          <Select value={searchParams.get("status") || "ALL"} onValueChange={(value) => update("status", value || "ALL")}>
            <SelectTrigger className="w-full sm:w-[140px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="IN">In Stock</SelectItem>
              <SelectItem value="LOW">Low Stock</SelectItem>
              <SelectItem value="OUT">Out of Stock</SelectItem>
            </SelectContent>
          </Select>

          <Select value={searchParams.get("sort") || "materialName"} onValueChange={(value) => update("sort", value || "materialName")}>
            <SelectTrigger className="w-full sm:w-[160px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="materialName">Material Name</SelectItem>
              <SelectItem value="balance">Balance</SelectItem>
              <SelectItem value="totalValue">Total Value</SelectItem>
              <SelectItem value="updatedAt">Last Updated</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            onClick={() => { setQuery(""); router.push("/stock"); }}
            className="w-full sm:w-auto shrink-0"
          >
            Clear
          </Button>
        </div>
      </div>
    </div>
  );
}
