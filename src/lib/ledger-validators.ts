import { z } from "zod";
import { isNonNegativeDecimal, isPositiveDecimal } from "@/lib/utils-invoice";

const decimalStringSchema = z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Invalid decimal format");

export const ledgerEntryFormSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  date: z.string().min(1, "Date is required"),
  type: z.enum(["DEBIT", "CREDIT"]),
  sourceType: z.enum(["PAYMENT", "MANUAL", "ADJUSTMENT"]),
  amount: decimalStringSchema.refine(isPositiveDecimal, "Amount must be greater than 0"),
  referenceNo: z.string().optional(),
  description: z.string().trim().min(1, "Description is required"),
});

export const ledgerEntryUpdateSchema = ledgerEntryFormSchema.omit({ customerId: true });

export const ledgerFilterSchema = z.object({
  q: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  type: z.enum(["ALL", "DEBIT", "CREDIT"]).optional(),
  source: z.enum(["ALL", "INVOICE", "PAYMENT", "MANUAL", "ADJUSTMENT"]).optional(),
  page: z.coerce.number().int().positive().optional(),
});

export type LedgerEntryFormData = z.infer<typeof ledgerEntryFormSchema>;

export function parseLedgerDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date");
  }
  return date;
}

export { isNonNegativeDecimal, isPositiveDecimal };
