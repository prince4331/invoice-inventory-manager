"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";

export default function SearchBox({ initialQuery = "", placeholder = "Search...", paramName = "q" }: { initialQuery?: string; placeholder?: string; paramName?: string }) {
  const [q, setQ] = useState(initialQuery);
  const router = useRouter();

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const url = new URL(window.location.href);
    if (q.trim()) url.searchParams.set(paramName, q.trim());
    else url.searchParams.delete(paramName);
    router.push(url.pathname + url.search);
  };

  return (
    <form onSubmit={submit} className="relative flex items-center w-full">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
      <Input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        className="pl-9 pr-3"
      />
      <Button type="submit" size="sm" className="ml-2 hidden sm:inline-flex">Search</Button>
    </form>
  );
}
