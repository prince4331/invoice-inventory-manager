import { z } from "zod";

const decimalString = z.string().trim().regex(/^\d+(\.\d{1,3})?$/, "Invalid decimal format");
const moneyString = z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Invalid money format");

export const stockUnits = ["Box", "Bottle", "Drum", "Gram", "KG", "Liter", "ML", "Packet", "Piece"] as const;

const unitAliases: Record<string, (typeof stockUnits)[number]> = {
  box: "Box",
  boxes: "Box",
  bottle: "Bottle",
  bottles: "Bottle",
  drum: "Drum",
  drums: "Drum",
  g: "Gram",
  gram: "Gram",
  grams: "Gram",
  kg: "KG",
  kilogram: "KG",
  kilograms: "KG",
  liter: "Liter",
  liters: "Liter",
  litre: "Liter",
  litres: "Liter",
  ml: "ML",
  milliliter: "ML",
  milliliters: "ML",
  millilitre: "ML",
  millilitres: "ML",
  packet: "Packet",
  packets: "Packet",
  piece: "Piece",
  pieces: "Piece",
  pcs: "Piece",
};

export function normalizeUnit(value: string | null | undefined): (typeof stockUnits)[number] {
  const trimmed = (value || "").trim();
  if (!trimmed) return "Piece";

  const alias = unitAliases[trimmed.toLowerCase()];
  if (alias) return alias;

  const directMatch = stockUnits.find((unit) => unit.toLowerCase() === trimmed.toLowerCase());
  return directMatch || "Piece";
}

export const stockCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(200, "Category name must be 200 characters or less"),
});

export const stockItemSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  itemCode: z.string().trim().max(100, "Item code must be 100 characters or less").optional(),
  origin: z.string().trim().max(200, "Origin must be 200 characters or less").optional(),
  materialName: z.string().trim().min(1, "Material name is required").max(300, "Material name must be 300 characters or less"),
  openingStock: decimalString.default("0"),
  receivedStock: decimalString.default("0"),
  consumption: decimalString.default("0"),
  unit: z.preprocess((value) => (typeof value === "string" ? normalizeUnit(value) : value), z.enum(stockUnits)),
  rate: moneyString.default("0"),
  minimumStock: decimalString.default("10"),
  supplier: z.string().trim().max(200, "Supplier must be 200 characters or less").optional(),
  notes: z.string().trim().max(500, "Notes must be 500 characters or less").optional(),
});

export const stockMovementSchema = z.object({
  stockItemId: z.string().min(1, "Stock item is required"),
  action: z.enum(["ADD", "CONSUME", "RETURN", "ADJUST_IN", "ADJUST_OUT"]),
  quantity: decimalString.refine((value) => Number(value) > 0, "Quantity must be greater than zero"),
  note: z.string().trim().max(500, "Note must be 500 characters or less").optional(),
});

export const stockSettingsSchema = z.object({
  defaultLowStockThreshold: decimalString.default("10"),
  autoDeductionEnabled: z.boolean(),
  decimalPrecision: z.coerce.number().int().min(0).max(4),
  defaultUnit: z.preprocess((value) => (typeof value === "string" ? normalizeUnit(value) : value), z.enum(stockUnits)),
});

export function slugifyStockCategory(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "category";
}
