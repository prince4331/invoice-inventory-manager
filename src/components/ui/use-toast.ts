"use client";

import { useCallback, useRef, useState } from "react";

export type ToastType = "success" | "error" | "info";

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

let _toastId = 0;
let _addToast: ((toast: Omit<Toast, "id">) => void) | null = null;

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timerRefs = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timerRefs.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timerRefs.current.delete(id);
    }
  }, []);

  const addToast = useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = ++_toastId;
      setToasts((prev) => {
        const next = [...prev, { ...toast, id }];
        // Keep max 3 visible
        if (next.length > 3) {
          const removed = next.shift()!;
          const timer = timerRefs.current.get(removed.id);
          if (timer) {
            clearTimeout(timer);
            timerRefs.current.delete(removed.id);
          }
        }
        return next;
      });

      const timer = setTimeout(() => removeToast(id), 5000);
      timerRefs.current.set(id, timer);
    },
    [removeToast]
  );

  _addToast = addToast;

  return { toasts, addToast, removeToast };
}

/** Call this from anywhere to show a toast. */
export function toast(type: ToastType, message: string) {
  _addToast?.({ type, message });
}
