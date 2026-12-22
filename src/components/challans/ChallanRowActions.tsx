"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit, Eye, FileDown, MoreHorizontal, Printer, Trash2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";
import { deleteDraftChallan, finalizeChallan, regenerateChallanPdf } from "@/lib/actions/challan-actions";

interface ChallanRowActionsProps {
  challanId: string;
  status: string;
}

export function ChallanRowActions({ challanId, status }: ChallanRowActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleDelete = async () => {
    setLoading(true);
    setActionError(null);
    const result = await deleteDraftChallan(challanId);
    setLoading(false);
    setConfirmDelete(false);
    if (!result.success) {
      setActionError(typeof result.error === "string" ? result.error : "Failed to delete challan.");
    }
  };

  const handleDownloadPdf = async () => {
    setLoading(true);
    setActionError(null);
    const result = status === "DRAFT" ? await finalizeChallan(challanId) : await regenerateChallanPdf(challanId);
    setLoading(false);
    if (result.success) {
      window.location.href = `/api/challans/${challanId}/pdf`;
    } else {
      setActionError(typeof result.error === "string" ? result.error : "PDF generation failed.");
    }
  };

  const isDraft = status === "DRAFT";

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
            <DropdownMenuItem onClick={() => router.push(`/challans/${challanId}`)}>
              <Eye className="mr-2 h-4 w-4" /> View
            </DropdownMenuItem>
            {isDraft && (
              <DropdownMenuItem onClick={() => router.push(`/challans/${challanId}/edit`)}>
                <Edit className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={handleDownloadPdf} disabled={loading}>
              <FileDown className="mr-2 h-4 w-4" /> Download PDF
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => window.open(`/print/challans/${challanId}`, "_blank")}>
              <Printer className="mr-2 h-4 w-4" /> Print
            </DropdownMenuItem>
          </DropdownMenuGroup>
          {isDraft && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setConfirmDelete(true)} className="text-red-600 focus:text-red-600">
                <Trash2 className="mr-2 h-4 w-4" /> Delete Draft
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmDelete} onOpenChange={(open) => !open && setConfirmDelete(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this draft challan?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this challan. This action cannot be undone.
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

      {actionError && (
        <div className="fixed bottom-4 right-4 z-50 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 shadow-lg">
          {actionError}
        </div>
      )}
    </>
  );
}
