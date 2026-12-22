import { Prisma, type StockMovementSource, type StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type StockTx = Prisma.TransactionClient;

const ZERO = new Prisma.Decimal("0");

export type StockSourceLine = {
  id: string;
  description: string;
  quantity: Prisma.Decimal;
  unit: string;
};

export function toStockDecimal(value: string | Prisma.Decimal | number) {
  const decimal = value instanceof Prisma.Decimal ? value : new Prisma.Decimal(String(value || "0"));
  return new Prisma.Decimal(decimal.toFixed(3));
}

export function toMoneyDecimal(value: string | Prisma.Decimal | number) {
  const decimal = value instanceof Prisma.Decimal ? value : new Prisma.Decimal(String(value || "0"));
  return new Prisma.Decimal(decimal.toFixed(2));
}

function movementEffect(type: StockMovementType, quantity: Prisma.Decimal) {
  switch (type) {
    case "RECEIVED":
    case "RETURNED":
    case "ADJUSTMENT_IN":
      return { receivedDelta: quantity, consumptionDelta: ZERO };
    case "CONSUMED":
    case "ADJUSTMENT_OUT":
    case "INVOICE_DEDUCTION":
    case "CHALLAN_DEDUCTION":
      return { receivedDelta: ZERO, consumptionDelta: quantity };
    case "RESTORE":
      return { receivedDelta: ZERO, consumptionDelta: quantity.negated() };
    default:
      return { receivedDelta: ZERO, consumptionDelta: ZERO };
  }
}

export type StockStatus = "OUT_OF_STOCK" | "LOW_STOCK" | "IN_STOCK";

export function stockStatus(balance: Prisma.Decimal, minimumStock: Prisma.Decimal): StockStatus {
  if (balance.lte(ZERO)) return "OUT_OF_STOCK";
  if (balance.lte(minimumStock)) return "LOW_STOCK";
  return "IN_STOCK";
}

export async function recalculateStockItem(tx: StockTx, stockItemId: string) {
  const item = await tx.stockItem.findUnique({ where: { id: stockItemId } });
  if (!item) throw new Error("Stock item not found");

  const balance = item.openingStock.plus(item.receivedStock).minus(item.consumption);
  return tx.stockItem.update({
    where: { id: stockItemId },
    data: { balance: new Prisma.Decimal(balance.toFixed(3)) },
  });
}

export async function createStockMovement(
  tx: StockTx,
  input: {
    stockItemId: string;
    type: StockMovementType;
    quantity: string | Prisma.Decimal | number;
    source: StockMovementSource;
    referenceId?: string | null;
    referenceLineId?: string | null;
    note?: string | null;
    createdBy?: string | null;
  }
) {
  const quantity = toStockDecimal(input.quantity);
  if (quantity.lte(ZERO)) throw new Error("Stock movement quantity must be greater than zero");

  const item = await tx.stockItem.findUnique({ where: { id: input.stockItemId } });
  if (!item) throw new Error("Stock item not found");

  const effect = movementEffect(input.type, quantity);
  const receivedStock = item.receivedStock.plus(effect.receivedDelta);
  const consumption = item.consumption.plus(effect.consumptionDelta);
  const balance = item.openingStock.plus(receivedStock).minus(consumption);
  if (balance.lt(ZERO)) {
    throw new Error(`Insufficient stock for ${item.materialName}. Available balance is ${item.balance.toFixed(3)} ${item.unit}.`);
  }

  const updated = await tx.stockItem.update({
    where: { id: item.id },
    data: {
      receivedStock: new Prisma.Decimal(receivedStock.toFixed(3)),
      consumption: new Prisma.Decimal(consumption.toFixed(3)),
      balance: new Prisma.Decimal(balance.toFixed(3)),
    },
  });

  await tx.stockMovement.create({
    data: {
      stockItemId: item.id,
      type: input.type,
      quantity,
      source: input.source,
      referenceId: input.referenceId ?? null,
      referenceLineId: input.referenceLineId ?? null,
      note: input.note?.trim() || null,
      balanceAfter: updated.balance,
      createdBy: input.createdBy?.trim() || null,
    },
  });

  return updated;
}

export async function updateStockItemAndRecalculate(
  tx: StockTx,
  stockItemId: string,
  data: {
    categoryId: string;
    itemCode?: string | null;
    origin?: string | null;
    materialName: string;
    openingStock: string | Prisma.Decimal;
    receivedStock: string | Prisma.Decimal;
    consumption: string | Prisma.Decimal;
    unit: string;
    rate: string | Prisma.Decimal;
    minimumStock: string | Prisma.Decimal;
    supplier?: string | null;
    notes?: string | null;
  }
) {
  const openingStock = toStockDecimal(data.openingStock);
  const receivedStock = toStockDecimal(data.receivedStock);
  const consumption = toStockDecimal(data.consumption);
  const balance = openingStock.plus(receivedStock).minus(consumption);

  return tx.stockItem.update({
    where: { id: stockItemId },
    data: {
      categoryId: data.categoryId,
      itemCode: data.itemCode?.trim() || null,
      origin: data.origin?.trim() || null,
      materialName: data.materialName.trim(),
      openingStock,
      receivedStock,
      consumption,
      balance: new Prisma.Decimal(balance.toFixed(3)),
      unit: data.unit.trim(),
      rate: toMoneyDecimal(data.rate),
      minimumStock: toStockDecimal(data.minimumStock),
      supplier: data.supplier?.trim() || null,
      notes: data.notes?.trim() || null,
    },
  });
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function findStockItemForLine(items: Array<{ id: string; itemCode: string | null; materialName: string; unit: string }>, line: StockSourceLine) {
  const desc = normalize(line.description);
  const exactCode = items.find((item) => item.itemCode && desc.includes(normalize(item.itemCode)));
  if (exactCode) return exactCode;

  return items
    .filter((item) => normalize(item.unit) === normalize(line.unit))
    .sort((a, b) => b.materialName.length - a.materialName.length)
    .find((item) => {
      const material = normalize(item.materialName);
      return material && (desc === material || desc.includes(material) || material.includes(desc));
    });
}

export async function applySourceStockDeductions(
  tx: StockTx,
  input: {
    source: Extract<StockMovementSource, "INVOICE" | "CHALLAN">;
    referenceId: string;
    referenceNo: string;
    lines: StockSourceLine[];
    createdBy?: string | null;
  }
) {
  const settings = await tx.stockSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {},
  });
  if (!settings.autoDeductionEnabled) return [];

  const stockItems = await tx.stockItem.findMany({
    select: { id: true, itemCode: true, materialName: true, unit: true },
  });

  const created: Array<{ stockItemId: string; lineId: string }> = [];
  const type: StockMovementType = input.source === "INVOICE" ? "INVOICE_DEDUCTION" : "CHALLAN_DEDUCTION";

  for (const line of input.lines) {
    const existing = await tx.stockMovement.findFirst({
      where: { source: input.source, referenceId: input.referenceId, referenceLineId: line.id, type },
      select: { id: true },
    });
    if (existing) continue;

    const item = findStockItemForLine(stockItems, line);
    if (!item) continue;

    await createStockMovement(tx, {
      stockItemId: item.id,
      type,
      quantity: line.quantity,
      source: input.source,
      referenceId: input.referenceId,
      referenceLineId: line.id,
      note: `${input.referenceNo}: ${line.description}`,
      createdBy: input.createdBy,
    });
    created.push({ stockItemId: item.id, lineId: line.id });
  }

  return created;
}

export async function restoreSourceStockDeductions(
  tx: StockTx,
  input: {
    source: Extract<StockMovementSource, "INVOICE" | "CHALLAN">;
    referenceId: string;
    note: string;
    createdBy?: string | null;
  }
) {
  const movements = await tx.stockMovement.findMany({
    where: {
      source: input.source,
      referenceId: input.referenceId,
      type: input.source === "INVOICE" ? "INVOICE_DEDUCTION" : "CHALLAN_DEDUCTION",
    },
  });

  for (const movement of movements) {
    const restoreLineId = `${movement.referenceLineId || movement.id}:restore`;
    const existingRestore = await tx.stockMovement.findFirst({
      where: {
        stockItemId: movement.stockItemId,
        source: input.source,
        referenceId: input.referenceId,
        referenceLineId: restoreLineId,
        type: "RESTORE",
      },
      select: { id: true },
    });
    if (existingRestore) continue;

    await createStockMovement(tx, {
      stockItemId: movement.stockItemId,
      type: "RESTORE",
      quantity: movement.quantity,
      source: input.source,
      referenceId: input.referenceId,
      referenceLineId: restoreLineId,
      note: input.note,
      createdBy: input.createdBy,
    });
  }
}

export async function getStockSettings() {
  return prisma.stockSettings.upsert({ where: { id: 1 }, update: {}, create: {} });
}
