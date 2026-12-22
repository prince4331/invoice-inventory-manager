"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import type { Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stockCategorySchema, stockItemSchema, stockMovementSchema, stockSettingsSchema, slugifyStockCategory } from "@/lib/stock-validators";
import { createStockMovement, updateStockItemAndRecalculate } from "@/lib/stock-service";

function currentUser(session: Session | null) {
  return session?.user?.email || session?.user?.name || "system";
}

function revalidateStockPaths(stockItemId?: string) {
  revalidatePath("/stock");
  revalidatePath("/settings");
  if (stockItemId) revalidatePath(`/stock/${stockItemId}`);
}

async function uniqueSlug(baseName: string, existingId?: string) {
  const base = slugifyStockCategory(baseName);
  let slug = base;
  let counter = 2;
  while (true) {
    const existing = await prisma.stockCategory.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === existingId) return slug;
    slug = `${base}-${counter}`;
    counter += 1;
  }
}

export async function createStockCategory(formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  const parsed = stockCategorySchema.safeParse(formData);
  if (!parsed.success) return { success: false, error: parsed.error.flatten().fieldErrors };

  try {
    const last = await prisma.stockCategory.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
    await prisma.stockCategory.create({
      data: {
        name: parsed.data.name,
        slug: await uniqueSlug(parsed.data.name),
        sortOrder: (last?.sortOrder || 0) + 10,
      },
    });

    revalidateStockPaths();
    return { success: true };
  } catch (err) {
    console.error("Failed to create stock category:", err);
    const message = err instanceof Error ? err.message : "Failed to create category";
    return { success: false, error: message };
  }
}

export async function updateStockCategory(categoryId: string, formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  const parsed = stockCategorySchema.safeParse(formData);
  if (!parsed.success) return { success: false, error: parsed.error.flatten().fieldErrors };

  try {
    await prisma.stockCategory.update({
      where: { id: categoryId },
      data: { name: parsed.data.name, slug: await uniqueSlug(parsed.data.name, categoryId) },
    });

    revalidateStockPaths();
    return { success: true };
  } catch (err) {
    console.error("Failed to update stock category:", err);
    const message = err instanceof Error ? err.message : "Failed to update category";
    return { success: false, error: message };
  }
}

export async function deleteStockCategory(categoryId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  try {
    const count = await prisma.stockItem.count({ where: { categoryId } });
    if (count > 0) return { success: false, error: "Move or delete stock items before deleting this category." };

    await prisma.stockCategory.delete({ where: { id: categoryId } });
    revalidateStockPaths();
    return { success: true };
  } catch (err) {
    console.error("Failed to delete stock category:", err);
    const message = err instanceof Error ? err.message : "Failed to delete category";
    return { success: false, error: message };
  }
}

export async function createStockItem(formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  const parsed = stockItemSchema.safeParse(formData);
  if (!parsed.success) return { success: false, error: parsed.error.flatten().fieldErrors };

  try {
    const data = parsed.data;
    const openingStock = new Prisma.Decimal(data.openingStock).toDecimalPlaces(3);
    const receivedStock = new Prisma.Decimal(data.receivedStock).toDecimalPlaces(3);
    const consumption = new Prisma.Decimal(data.consumption).toDecimalPlaces(3);
    const balance = openingStock.plus(receivedStock).minus(consumption).toDecimalPlaces(3);

    const item = await prisma.stockItem.create({
      data: {
        categoryId: data.categoryId,
        itemCode: data.itemCode || null,
        origin: data.origin || null,
        materialName: data.materialName,
        openingStock,
        receivedStock,
        consumption,
        balance,
        unit: data.unit,
        rate: new Prisma.Decimal(data.rate).toDecimalPlaces(2),
        minimumStock: new Prisma.Decimal(data.minimumStock).toDecimalPlaces(3),
        supplier: data.supplier || null,
        notes: data.notes || null,
      },
    });

    revalidateStockPaths(item.id);
    return { success: true, stockItemId: item.id };
  } catch (err) {
    console.error("Failed to create stock item:", err);
    const message = err instanceof Error ? err.message : "Failed to create stock item";
    return { success: false, error: { _form: [message] } };
  }
}

export async function updateStockItem(stockItemId: string, formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  const parsed = stockItemSchema.safeParse(formData);
  if (!parsed.success) return { success: false, error: parsed.error.flatten().fieldErrors };

  try {
    await prisma.$transaction((tx) => updateStockItemAndRecalculate(tx, stockItemId, parsed.data));
    revalidateStockPaths(stockItemId);
    return { success: true };
  } catch (err) {
    console.error("Failed to update stock item:", err);
    const message = err instanceof Error ? err.message : "Failed to update stock item";
    return { success: false, error: { _form: [message] } };
  }
}

export async function deleteStockItem(stockItemId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  try {
    await prisma.stockItem.delete({ where: { id: stockItemId } });
    revalidateStockPaths();
    return { success: true };
  } catch (err) {
    console.error("Failed to delete stock item:", err);
    const message = err instanceof Error ? err.message : "Failed to delete stock item";
    return { success: false, error: message };
  }
}

export async function createManualStockMovement(formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  const parsed = stockMovementSchema.safeParse(formData);
  if (!parsed.success) return { success: false, error: parsed.error.flatten().fieldErrors };

  const data = parsed.data;
  const typeMap = {
    ADD: "RECEIVED",
    CONSUME: "CONSUMED",
    RETURN: "RETURNED",
    ADJUST_IN: "ADJUSTMENT_IN",
    ADJUST_OUT: "ADJUSTMENT_OUT",
  } as const;

  try {
    await prisma.$transaction((tx) =>
      createStockMovement(tx, {
        stockItemId: data.stockItemId,
        type: typeMap[data.action],
        quantity: data.quantity,
        source: "MANUAL",
        note: data.note || data.action.replace("_", " "),
        createdBy: currentUser(session),
      })
    );
  } catch (err) {
    return { success: false, error: { _form: [err instanceof Error ? err.message : "Failed to create stock movement"] } };
  }

  revalidateStockPaths(data.stockItemId);
  return { success: true };
}

export async function updateStockSettings(formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  const parsed = stockSettingsSchema.safeParse(formData);
  if (!parsed.success) return { success: false, error: parsed.error.flatten().fieldErrors };

  await prisma.stockSettings.upsert({
    where: { id: 1 },
    update: parsed.data,
    create: parsed.data,
  });

  revalidateStockPaths();
  return { success: true };
}

export async function searchStockItems(query: string) {
  const session = await getServerSession(authOptions);
  if (!session) return [];
  if (!query || query.length < 2) return [];

  const items = await prisma.stockItem.findMany({
    where: {
      OR: [
        { materialName: { contains: query, mode: "insensitive" } },
        { itemCode: { contains: query, mode: "insensitive" } },
      ],
    },
    take: 10,
    orderBy: { materialName: "asc" },
    select: { id: true, materialName: true, itemCode: true, unit: true, rate: true, balance: true },
  });

  return items.map((i) => ({ id: i.id, materialName: i.materialName, itemCode: i.itemCode, unit: i.unit, rate: i.rate.toString(), balance: i.balance.toString() }));
}
