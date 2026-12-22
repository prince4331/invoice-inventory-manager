"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit, Copy, Trash2, Loader2, Eye, FileDown, Ban, Printer } from "lucide-react";
import { deleteDraftInvoice, duplicateInvoice } from "@/lib/actions/invoice-actions";
import { finalizeInvoice, regeneratePdf, voidInvoice } from "@/lib/actions/finalize-actions";
import { askGenerateChallanForInvoice } from "@/components/invoices/finalize-flow";
import { toast } from "@/components/ui/use-toast";

interface InvoiceActionsProps {
  invoice: {
    id: string;
    status: string;
    pdfPath: string | null;
  };
}

export function InvoiceActions({ invoice }: InvoiceActionsProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [voidDialogOpen, setVoidDialogOpen] = useState(false);

  const isDraft = invoice.status === "DRAFT";
  const isFinalized = invoice.status === "FINALIZED";
  const isVoided = invoice.status === "VOIDED";

  const handleDelete = async () => {
    setDeleting(true);
    const result = await deleteDraftInvoice(invoice.id);
    if (result.success) {
      router.push("/invoices");
    } else {
      setDeleting(false);
      toast("error", result.error || "Failed to delete invoice.");
    }
  };

  const handleDuplicate = async () => {
    setDuplicating(true);
    const result = await duplicateInvoice(invoice.id);
    if (result.success && "invoiceId" in result) {
      router.push(`/invoices/${result.invoiceId}`);
    } else {
      setDuplicating(false);
      toast("error", "error" in result && result.error ? result.error : "Failed to duplicate invoice.");
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    const result = isDraft
      ? await finalizeInvoice(invoice.id, { generateChallan: await askGenerateChallanForInvoice() })
      : await regeneratePdf(invoice.id);
    setDownloadingPdf(false);
    if (result.success) {
      if ("pdfReady" in result && result.pdfReady === false) {
        const warning = "warning" in result && typeof result.warning === "string" ? result.warning : "Invoice finalized, but PDF generation timed out. Please click Download PDF again.";
        toast("error", warning);
        router.refresh();
        return;
      }
      window.location.href = `/api/invoices/${invoice.id}/pdf`;
    } else {
      toast("error", result.error || "PDF generation failed.");
    }
  };

  const handleVoid = async () => {
    setVoiding(true);
    const result = await voidInvoice(invoice.id, voidReason);
    setVoiding(false);
    if (result.success) {
      setVoidDialogOpen(false);
      router.refresh();
    } else {
      toast("error", result.error || "Failed to void invoice.");
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {/* Edit - Draft only */}
      {isDraft && (
        <Button variant="outline" onClick={() => router.push(`/invoices/${invoice.id}/edit`)}>
          <Edit className="w-4 h-4 mr-2" />
          Edit
        </Button>
      )}

      {/* Preview */}
      <Button variant="outline" onClick={() => router.push(`/invoices/${invoice.id}/preview`)}>
        <Eye className="w-4 h-4 mr-2" />
        Preview
      </Button>

      {(isDraft || isFinalized || isVoided) && (
        <Button
          variant="outline"
          onClick={handleDownloadPdf}
          disabled={downloadingPdf}
        >
          {downloadingPdf ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <FileDown className="w-4 h-4 mr-2" />
          )}
          {downloadingPdf ? "Preparing PDF..." : "Download PDF"}
        </Button>
      )}

      {/* Print - Finalized/Voided */}
      {(isFinalized || isVoided) && (
        <Button variant="outline" onClick={() => window.open(`/print/invoices/${invoice.id}`, "_blank")}>
          <Printer className="w-4 h-4 mr-2" />
          Print
        </Button>
      )}

      {/* Duplicate */}
      <Button variant="outline" onClick={handleDuplicate} disabled={duplicating}>
        {duplicating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Copy className="w-4 h-4 mr-2" />}
        Duplicate
      </Button>

      {/* Void - Finalized only */}
      {isFinalized && (
        <Dialog open={voidDialogOpen} onOpenChange={setVoidDialogOpen}>
          <DialogTrigger
            className={cn(
              buttonVariants({ variant: "outline" }),
              "text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
            )}
          >
            <Ban className="w-4 h-4 mr-2" />
            Void Invoice
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Void this invoice?</DialogTitle>
              <DialogDescription>
                Voiding this invoice will mark it as cancelled. The PDF will be preserved for record keeping.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-2">
              <Label htmlFor="voidReason">Reason (optional)</Label>
              <Input
                id="voidReason"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g. Duplicate invoice, Customer cancelled..."
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setVoidDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={handleVoid}
                disabled={voiding}
              >
                {voiding ? "Voiding..." : "Void Invoice"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete - Draft only */}
      {isDraft && (
        <AlertDialog>
          <AlertDialogTrigger
            className={cn(
              buttonVariants({ variant: "outline" }),
              "text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
            )}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this draft invoice?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. The draft invoice and all its items will be permanently removed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-red-600 hover:bg-red-700 text-white"
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
