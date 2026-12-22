import { z } from "zod";
import { isNonNegativeDecimal, isPositiveDecimal } from "@/lib/utils-invoice";
import { normalizeUnit, stockUnits } from "@/lib/stock-validators";

const decimalStringSchema = z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Invalid decimal format");
const invoiceNumberSchema = z
  .custom<string | number>((value) => typeof value === "string" || typeof value === "number", {
    message: "Invoice number is required",
  })
  .transform((value) => String(value).trim())
  .refine((value) => value.length > 0, "Invoice number is required")
  .refine((value) => /^\d+$/.test(value), "Invoice number must be a positive integer")
  .transform((value) => Number(value))
  .refine((value) => Number.isSafeInteger(value) && value > 0 && value <= 2147483647, "Invoice number must be a positive integer");

export const invoiceItemSchema = z.object({
  description: z.string().min(1, "Description is required").max(500, "Description must be 500 characters or less"),
  quantity: decimalStringSchema.refine(isPositiveDecimal, "Quantity must be greater than 0"),
  unit: z.preprocess((value) => (typeof value === "string" ? normalizeUnit(value) : value), z.enum(stockUnits)).default("Piece"),
  price: decimalStringSchema.refine(isPositiveDecimal, "Price must be greater than 0"),
  stockItemId: z.string().optional(),
});

export const invoiceFormSchema = z.object({
  invoiceNumber: invoiceNumberSchema,
  date: z.string().min(1, "Date is required"),
  customerName: z.string().min(1, "Customer name is required").max(200, "Customer name must be 200 characters or less"),
  customerAddress: z.string().max(500, "Address must be 500 characters or less").optional(),
  phone: z.string().max(50, "Phone must be 50 characters or less").optional(),
  customerId: z.string().optional(),
  challanId: z.string().optional(),
  items: z.array(invoiceItemSchema).min(1, "At least one item is required"),
  advanceAmount: decimalStringSchema.refine(isNonNegativeDecimal, "Invalid advance amount").default("0"),
  notes: z.string().max(1000, "Notes must be 1000 characters or less").optional(),
});

export type InvoiceFormData = z.infer<typeof invoiceFormSchema>;

export interface InvoiceItemRow {
  id?: string;
  description: string;
  quantity: string;
  unit: string;
  price: string;
  amount: string;
  stockItemId?: string;
}
