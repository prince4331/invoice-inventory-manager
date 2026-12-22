"use client";

import { X } from "lucide-react";
import type { Toast, ToastType } from "@/components/ui/use-toast";

const bgByType: Record<ToastType, string> = {
  success: "bg-emerald-600",
  error: "bg-red-600",
  info: "bg-blue-600",
};

export function ToastNotification({
  toast,
  onClose,
}: {
  toast: Toast;
  onClose: (id: number) => void;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-lg px-4 py-3 text-white text-sm shadow-lg ${bgByType[toast.type]} animate-slide-in`}
      role="status"
    >
      <span className="min-w-0 flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={() => onClose(toast.id)}
        className="shrink-0 rounded-md p-0.5 text-white/80 hover:text-white hover:bg-white/20"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
