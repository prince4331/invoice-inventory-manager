"use client";

import { useSearchParams } from "next/navigation";
import { FileDown, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LedgerExportPrintActions({ customerId }: { customerId: string }) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          window.location.href = `/api/ledger/${customerId}/export${queryString ? `?${queryString}` : ""}`;
        }}
      >
        <FileDown className="mr-2 h-4 w-4" />
        Export Excel
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() => window.open(`/print/ledger/${customerId}${queryString ? `?${queryString}` : ""}`, "_blank")}
      >
        <Printer className="mr-2 h-4 w-4" />
        Print
      </Button>
    </div>
  );
}
