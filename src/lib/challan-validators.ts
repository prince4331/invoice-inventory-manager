import { z } from "zod";
import { isPositiveDecimal } from "@/lib/utils-invoice";
import { normalizeUnit, stockUnits } from "@/lib/stock-validators";

const decimalStringSchema = z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Invalid decimal format");
const challanNumberSchema = z
  .custom<string | number>((value) => typeof value === "string" || typeof value === "number", {
    message: "Challan number is required",
  })
  .transform((value) => String(value).trim())
  .refine((value) => value.length > 0, "Challan number is required")
  .refine((value) => /^\d+$/.test(value), "Challan number must be a positive integer")
  .transform((value) => Number(value))
  .refine(
    (value) => Number.isSafeInteger(value) && value > 0 && value <= 2147483647,
    "Challan number must be a positive integer"
  );

export const challanItemSchema = z.object({
  description: z.string().min(1, "Description is required").max(500, "Description must be 500 characters or less"),
  quantity: decimalStringSchema.refine(isPositiveDecimal, "Quantity must be greater than 0"),
  unit: z.preprocess((value) => (typeof value === "string" ? normalizeUnit(value) : value), z.enum(stockUnits)).default("Piece"),
  stockItemId: z.string().optional(),
});

export const challanFormSchema = z.object({
  challanNumber: challanNumberSchema,
  date: z.string().min(1, "Date is required"),
  customerName: z.string().min(1, "Customer name is required").max(200, "Customer name must be 200 characters or less"),
  customerAddress: z.string().max(500, "Address must be 500 characters or less").default(""),
  customerId: z.string().optional(),
  phone: z.string().max(50, "Phone must be 50 characters or less").optional(),
  items: z.array(challanItemSchema).min(1, "At least one item is required"),
});

export type ChallanFormData = z.infer<typeof challanFormSchema>;

export interface ChallanItemRow {
  id?: string;
  description: string;
  quantity: string;
  unit: string;
  stockItemId?: string;
}

export function validateChallanSubmission(input: {
  customerName: string;
  items: Array<{ description: string; quantity: string; unit?: string }>;
}): Record<string, string[]> {
  const errors: Record<string, string[]> = {
    ...(input.customerName.trim() ? {} : { customerName: ["Customer name is required"] }),
  };

  if (input.items.length === 0) {
    errors.items = ["At least one item is required"];
    return errors;
  }

  input.items.forEach((item, index) => {
    const itemLabel = `Item ${index + 1}`;

    if (!item.description.trim()) {
      errors.items = [...(errors.items || []), `${itemLabel} description is required`];
    }

    if (!isPositiveDecimal(item.quantity)) {
      errors.items = [...(errors.items || []), `${itemLabel} quantity must be greater than 0`];
    }
  });

  return errors;
}
