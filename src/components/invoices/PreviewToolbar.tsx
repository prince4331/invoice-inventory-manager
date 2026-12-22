"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Edit, Printer, ExternalLink, FileDown, Loader2 } from "lucide-react";
import { finalizeInvoice, regeneratePdf } from "@/lib/actions/finalize-actions";
import { askGenerateChallanForInvoice } from "@/components/invoices/finalize-flow";
import { toast } from "@/components/ui/use-toast";

interface PreviewToolbarProps {
  invoiceId: string;
  status: string;
}

export function PreviewToolbar({ invoiceId, status }: PreviewToolbarProps) {
  const router = useRouter();
  const isDraft = status === "DRAFT";
  const isFinalized = status === "FINALIZED" || status === "VOIDED";
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    const result = isDraft
      ? await finalizeInvoice(invoiceId, { generateChallan: await askGenerateChallanForInvoice() })
      : await regeneratePdf(invoiceId);
    setDownloadingPdf(false);
    if (result.success) {
      if ("pdfReady" in result && result.pdfReady === false) {
        const warning = "warning" in result && typeof result.warning === "string" ? result.warning : "Invoice finalized, but PDF generation timed out. Please click Download PDF again.";
        toast("error", warning);
        router.refresh();
        return;
      }
      window.location.href = `/api/invoices/${invoiceId}/pdf`;
    } else {
      toast("error", result.error || "PDF generation failed.");
    }
  };

  return (
    <div className="preview-toolbar flex flex-wrap items-center gap-2 mb-4 print:hidden">
      <Button variant="outline" onClick={() => router.push("/invoices")} className="w-full sm:w-auto">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      {isDraft && (
        <Button variant="outline" onClick={() => router.push(`/invoices/${invoiceId}/edit`)} className="w-full sm:w-auto">
          <Edit className="w-4 h-4 mr-2" />
          Edit Draft
        </Button>
      )}

      <Button
        variant="outline"
        onClick={() => window.open(`/print/invoices/${invoiceId}`, "_blank")}
        className="w-full sm:w-auto"
      >
        <ExternalLink className="w-4 h-4 mr-2" />
        Open Print View
      </Button>

      <Button
        variant="outline"
        onClick={() => {
          const printWindow = window.open(`/print/invoices/${invoiceId}`, "_blank");
          if (printWindow) {
            printWindow.addEventListener("load", () => {
              setTimeout(() => printWindow.print(), 500);
            });
          }
        }}
        className="w-full sm:w-auto"
      >
        <Printer className="w-4 h-4 mr-2" />
        Print
      </Button>

      {(isDraft || isFinalized) && (
        <Button
          variant="outline"
          onClick={handleDownloadPdf}
          disabled={downloadingPdf}
          className="w-full sm:w-auto"
        >
          {downloadingPdf ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <FileDown className="w-4 h-4 mr-2" />
          )}
          {downloadingPdf ? "Preparing PDF..." : "Download PDF"}
        </Button>
      )}
    </div>
  );
}
