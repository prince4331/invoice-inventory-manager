"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/use-toast";
import { Loader2, Plus, Save } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createManualStockMovement } from "@/lib/actions/stock-actions";

type Props = { stockItemId: string; triggerLabel?: string; triggerVariant?: "default" | "outline" | "ghost" };

export function StockMovementForm({ stockItemId, triggerLabel = "Stock Action", triggerVariant = "outline" }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [action, setAction] = useState<"ADD" | "CONSUME" | "RETURN" | "ADJUST_IN" | "ADJUST_OUT">("ADD");
  const [quantity, setQuantity] = useState("0");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const submit = async () => {
    setSaving(true);
    setError("");
    setFieldErrors({});

    // Client-side validation
    const qty = Number(quantity);
    if (!quantity || isNaN(qty) || qty <= 0) {
      setSaving(false);
      setFieldErrors({ quantity: "Quantity must be greater than 0" });
      return;
    }

    try {
      const result = await createManualStockMovement({ stockItemId, action, quantity, note });
      setSaving(false);
      if (result.success) {
        setOpen(false);
        setQuantity("0");
        setNote("");
        router.refresh();
      } else {
        const failure = result as { error?: string | { _form?: string[] } };
        setError(typeof failure.error === "string" ? failure.error : failure.error?._form?.[0] || "Failed to save movement");
      }
    } catch (err) {
      setSaving(false);
      toast("error", err instanceof Error ? err.message : "An unexpected error occurred. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={buttonVariants({ variant: triggerVariant })}>
        <Plus className="mr-2 h-4 w-4" />{triggerLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manual Stock Action</DialogTitle>
          <DialogDescription>Every action is logged in movement history.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <div className="space-y-2"><Label>Action</Label><Select value={action} onValueChange={(value) => setAction((value || "ADD") as typeof action)}><SelectTrigger className="w-full bg-white"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ADD">Add Stock</SelectItem><SelectItem value="CONSUME">Consume Stock</SelectItem><SelectItem value="RETURN">Return Stock</SelectItem><SelectItem value="ADJUST_IN">Adjust Stock In</SelectItem><SelectItem value="ADJUST_OUT">Adjust Stock Out</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label>Quantity</Label><Input type="number" step="0.001" value={quantity} onChange={(event) => setQuantity(event.target.value)} />{fieldErrors.quantity && <p className="text-xs text-red-500">{fieldErrors.quantity}</p>}</div>
          <div className="space-y-2"><Label>Note / Reference</Label><Textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} /></div>
        </div>
        <DialogFooter showCloseButton>
          <Button type="button" onClick={submit} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Save Action</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
