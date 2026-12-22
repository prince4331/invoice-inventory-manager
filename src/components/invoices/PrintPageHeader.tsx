"use client";

import { X, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintPageHeader() {
  return (
    <div className="no-print flex items-center justify-center gap-3 p-3 bg-slate-50 border-b border-slate-200">
      <Button variant="outline" size="sm" onClick={() => { window.close(); setTimeout(() => { if (!window.closed) window.history.back(); }, 100); }}>
        <X className="w-4 h-4 mr-1.5" />
        Close
      </Button>
      <Button size="sm" onClick={() => window.print()}>
        <Printer className="w-4 h-4 mr-1.5" />
        Print
      </Button>
    </div>
  );
}
