"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { deleteManualLedgerEntry } from "@/lib/actions/ledger-actions";
import { LedgerEntryForm } from "@/components/ledger/LedgerEntryForm";

type LedgerEntryActionsProps = {
  entry: {
    id: string;
    date: string;
    type: "DEBIT" | "CREDIT";
    sourceType: "INVOICE" | "PAYMENT" | "MANUAL" | "ADJUSTMENT";
    sourceId?: string | null;
    referenceNo: string;
    description: string;
    amount: string;
  };
  customerId: string;
  customerName: string;
};

export function LedgerEntryActions({ entry, customerId, customerName }: LedgerEntryActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const isInvoice = entry.sourceType === "INVOICE";

  const handleDelete = async () => {
    setLoading(true);
    setDeleteError(null);
    const result = await deleteManualLedgerEntry(entry.id);
    setLoading(false);
    setConfirmDelete(false);
    if (result.success) router.refresh();
    else setDeleteError(typeof result.error === "string" ? result.error : "Failed to delete ledger entry");
  };

  if (isInvoice) {
    return entry.sourceId ? (
      <Button type="button" variant="ghost" size="sm" onClick={() => router.push(`/invoices/${entry.sourceId}/preview`)} aria-label="View linked invoice">
        <ExternalLink className="h-4 w-4" />
      </Button>
    ) : null;
  }

  const editableSourceType = entry.sourceType as "PAYMENT" | "MANUAL" | "ADJUSTMENT";

  return (
    <div className="flex items-center justify-end gap-1">
      <LedgerEntryForm
        customers={[{ id: customerId, name: customerName, address: null }]}
        fixedCustomerId={customerId}
        fixedCustomerName={customerName}
        initialEntry={{
          id: entry.id,
          date: entry.date,
          type: entry.type,
          sourceType: editableSourceType,
          referenceNo: entry.referenceNo,
          description: entry.description,
          amount: entry.amount,
        }}
        triggerLabel="Edit"
        triggerVariant="ghost"
      />
      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDelete(true)} disabled={loading} aria-label="Delete ledger entry">
        <Trash2 className="h-4 w-4 text-red-500" />
      </Button>

      <AlertDialog open={confirmDelete} onOpenChange={(open) => !open && setConfirmDelete(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this ledger entry?</AlertDialogTitle>
            <AlertDialogDescription>
              Later balances will be recalculated. This action cannot be undone.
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

      {deleteError && (
        <div className="fixed bottom-4 right-4 z-50 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 shadow-lg">
          {deleteError}
        </div>
      )}
    </div>
  );
}
