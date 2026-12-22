"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Edit, ExternalLink, FileDown, Loader2, Printer, Trash2 } from "lucide-react";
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
import { deleteDraftChallan, finalizeChallan, regenerateChallanPdf } from "@/lib/actions/challan-actions";
import { toast } from "@/components/ui/use-toast";

interface ChallanPreviewToolbarProps {
  challanId: string;
  status: string;
}

export function ChallanPreviewToolbar({ challanId, status }: ChallanPreviewToolbarProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const isDraft = status === "DRAFT";
  const isFinalized = status === "FINALIZED";

  const handleDelete = async () => {
    setDeleting(true);
    const result = await deleteDraftChallan(challanId);
    if (result.success) {
      router.push("/challans");
    } else {
      setDeleting(false);
      toast("error", result.error || "Failed to delete challan.");
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    const result = isDraft ? await finalizeChallan(challanId) : await regenerateChallanPdf(challanId);
    setDownloadingPdf(false);
    if (result.success) {
      window.location.href = `/api/challans/${challanId}/pdf`;
    } else {
      toast("error", result.error || "PDF generation failed.");
    }
  };

  return (
    <div className="challan-preview-toolbar flex flex-wrap items-center gap-2 mb-4 print:hidden">
      <Button variant="outline" onClick={() => router.push("/challans")} className="w-full sm:w-auto">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      {isDraft && (
        <Button variant="outline" onClick={() => router.push(`/challans/${challanId}/edit`)} className="w-full sm:w-auto">
          <Edit className="w-4 h-4 mr-2" />
          Edit Draft
        </Button>
      )}

      <Button
        variant="outline"
        onClick={() => window.open(`/print/challans/${challanId}`, "_blank")}
        className="w-full sm:w-auto"
      >
        <ExternalLink className="w-4 h-4 mr-2" />
        Open Print View
      </Button>

      <Button
        variant="outline"
        onClick={() => {
          const printWindow = window.open(`/print/challans/${challanId}`, "_blank");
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

      {isDraft && (
        <AlertDialog>
          <AlertDialogTrigger
            className={cn(
              buttonVariants({ variant: "outline" }),
              "text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 w-full sm:w-auto"
            )}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this draft challan?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. The draft challan and all its items will be permanently removed.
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
