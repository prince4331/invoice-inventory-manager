"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MoreHorizontal, Eye, Edit, Trash2, Copy, FileDown, Printer, Ban } from "lucide-react";
import { deleteDraftInvoice as deleteDraft, duplicateInvoice } from "@/lib/actions/invoice-actions";
import { finalizeInvoice, regeneratePdf, voidInvoice } from "@/lib/actions/finalize-actions";
import { askGenerateChallanForInvoice } from "@/components/invoices/finalize-flow";

interface InvoiceRowActionsProps {
  invoiceId: string;
  status: string;
}

export function InvoiceRowActions({ invoiceId, status }: InvoiceRowActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"delete" | "void" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleDelete = async () => {
    setLoading(true);
    setActionError(null);
    await deleteDraft(invoiceId);
    setLoading(false);
    setConfirmAction(null);
  };

  const handleDuplicate = async () => {
    setLoading(true);
    setActionError(null);
    const result = await duplicateInvoice(invoiceId);
    setLoading(false);
    if (result.success && result.invoiceId) {
      router.push(`/invoices/${result.invoiceId}/edit`);
    } else {
      setActionError("Failed to duplicate invoice.");
    }
  };

  const handleVoid = async () => {
    setLoading(true);
    setActionError(null);
    await voidInvoice(invoiceId);
    setLoading(false);
    setConfirmAction(null);
  };

  const handleDownloadPdf = async () => {
    setLoading(true);
    setActionError(null);
    const result = status === "DRAFT"
      ? await finalizeInvoice(invoiceId, { generateChallan: await askGenerateChallanForInvoice() })
      : await regeneratePdf(invoiceId);
    setLoading(false);
    if (result.success) {
      window.location.href = `/api/invoices/${invoiceId}/pdf`;
    } else {
      setActionError(typeof result.error === "string" ? result.error : "PDF generation failed.");
    }
  };

  const isDraft = status === "DRAFT";
  const isFinalized = status === "FINALIZED";
  const isVoided = status === "VOIDED";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-8 w-8 p-0")}
          disabled={loading}
        >
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Open menu</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => router.push(`/invoices/${invoiceId}`)}>
              <Eye className="mr-2 h-4 w-4" /> View
            </DropdownMenuItem>
            {isDraft && (
              <DropdownMenuItem onClick={() => router.push(`/invoices/${invoiceId}/edit`)}>
                <Edit className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={handleDuplicate}>
              <Copy className="mr-2 h-4 w-4" /> Duplicate
            </DropdownMenuItem>
            {(isDraft || isFinalized) && (
              <DropdownMenuItem onClick={handleDownloadPdf} disabled={loading}>
                <FileDown className="mr-2 h-4 w-4" /> Download PDF
              </DropdownMenuItem>
            )}
            {!isVoided && (
              <DropdownMenuItem onClick={() => window.open(`/print/invoices/${invoiceId}`, "_blank")}>
                <Printer className="mr-2 h-4 w-4" /> Print
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          {(isDraft || isFinalized) && <DropdownMenuSeparator />}
          {isDraft && (
            <DropdownMenuItem onClick={() => setConfirmAction("delete")} className="text-red-600 focus:text-red-600">
              <Trash2 className="mr-2 h-4 w-4" /> Delete Draft
            </DropdownMenuItem>
          )}
          {isFinalized && (
            <DropdownMenuItem onClick={() => setConfirmAction("void")} className="text-red-600 focus:text-red-600">
              <Ban className="mr-2 h-4 w-4" /> Void Invoice
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Delete confirmation */}
      <AlertDialog open={confirmAction === "delete"} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this draft?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this invoice draft. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Void confirmation */}
      <AlertDialog open={confirmAction === "void"} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Void this invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              This will mark the invoice as voided. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleVoid} className="bg-red-600 hover:bg-red-700 text-white">
              Void Invoice
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Inline error */}
      {actionError && (
        <div className="fixed bottom-4 right-4 z-50 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 shadow-lg">
          {actionError}
        </div>
      )}
    </>
  );
}
