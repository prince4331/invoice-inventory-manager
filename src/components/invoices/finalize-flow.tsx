"use client";

import { useState, useEffect, useCallback } from "react";
import { createRoot } from "react-dom/client";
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

function ChallanConfirmDialog({ onResolve }: { onResolve: (value: boolean) => void }) {
  return (
    <AlertDialog defaultOpen onOpenChange={(open) => { if (!open) onResolve(false); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Generate a challan for this invoice?</AlertDialogTitle>
          <AlertDialogDescription>
            <strong>OK</strong> = Yes, create challan automatically and deduct stock from challan.
            <br />
            <strong>Cancel</strong> = No, deduct stock directly from invoice.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => onResolve(false)}>
            No, deduct from invoice
          </AlertDialogCancel>
          <AlertDialogAction onClick={() => onResolve(true)}>
            Yes, create challan
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function askGenerateChallanForInvoice(): Promise<boolean> {
  return new Promise((resolve) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    const cleanup = (value: boolean) => {
      resolve(value);
      setTimeout(() => {
        root.unmount();
        container.remove();
      }, 100);
    };

    root.render(<ChallanConfirmDialog onResolve={cleanup} />);
  });
}
