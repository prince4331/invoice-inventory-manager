"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useToast } from "@/components/ui/use-toast";
import { ToastNotification } from "@/components/ui/toast";

export function Toaster({ children }: { children: React.ReactNode }) {
  const { toasts, removeToast } = useToast();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <>
      {children}
      {mounted &&
        createPortal(
          <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)]">
            {toasts.map((t) => (
              <ToastNotification key={t.id} toast={t} onClose={removeToast} />
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
