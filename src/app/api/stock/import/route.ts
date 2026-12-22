import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseStockImport } from "@/lib/stock-xlsx";
import { slugifyStockCategory } from "@/lib/stock-validators";

function asDecimal(value: string | undefined, scale: number) {
  const cleaned = (value || "0").replace(/[^0-9.]/g, "") || "0";
  return new Prisma.Decimal(cleaned).toDecimalPlaces(scale);
}

async function categoryByName(name: string) {
  const slug = slugifyStockCategory(name || "Imported");
  return prisma.stockCategory.upsert({
    where: { slug },
    update: { name: name || "Imported" },
    create: { name: name || "Imported", slug, sortOrder: 999 },
  });
}

const ALLOWED_EXTENSIONS = [".xlsx", ".xls"];
const ALLOWED_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  const categorySlug = String(form.get("category") || "");
  if (!(file instanceof File)) return NextResponse.json({ error: "File is required" }, { status: 400 });

  // Validate file extension
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return NextResponse.json(
      { error: `Invalid file type. Only ${ALLOWED_EXTENSIONS.join(", ")} files are accepted.` },
      { status: 400 }
    );
  }

  // Validate MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return NextResponse.json(
      { error: "Invalid MIME type. Only Excel spreadsheets are accepted." },
      { status: 400 }
    );
  }

  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: `File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB.` },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const rows = parseStockImport(buffer, file.name);
  const headerIndex = rows.findIndex((row) => row.some((cell) => cell.toLowerCase().includes("item code")));
  const dataRows = rows.slice(headerIndex >= 0 ? headerIndex + 1 : 1).filter((row) => row[2] || row[0]);
  const fallbackCategory = categorySlug ? await prisma.stockCategory.findUnique({ where: { slug: categorySlug } }) : null;

  try {
    const imported = await prisma.$transaction(async (tx) => {
      let count = 0;
      // Cache categories to avoid repeated lookups
      const categoryCache = new Map<string, { id: string; name: string }>();
      if (fallbackCategory) {
        categoryCache.set(fallbackCategory.name, { id: fallbackCategory.id, name: fallbackCategory.name });
      }

      for (const row of dataRows) {
        const materialName = row[2]?.trim();
        if (!materialName || materialName.toLowerCase().includes("name of materials")) continue;
        const categoryName = row[12]?.trim() || fallbackCategory?.name || "Imported";

        let category = categoryCache.get(categoryName);
        if (!category) {
          const slug = slugifyStockCategory(categoryName || "Imported");
          const cat = await tx.stockCategory.upsert({
            where: { slug },
            update: { name: categoryName || "Imported" },
            create: { name: categoryName || "Imported", slug, sortOrder: 999 },
          });
          category = { id: cat.id, name: cat.name };
          categoryCache.set(categoryName, category);
        }

        const openingStock = asDecimal(row[3], 3);
        const receivedStock = asDecimal(row[4], 3);
        const consumption = asDecimal(row[6], 3);
        const balance = openingStock.plus(receivedStock).minus(consumption).toDecimalPlaces(3);
        const data = {
          itemCode: row[0]?.trim() || null,
          origin: row[1]?.trim() || null,
          materialName,
          openingStock,
          receivedStock,
          consumption,
          balance,
          unit: row[8]?.trim() || "KG",
          rate: asDecimal(row[9], 2),
          minimumStock: new Prisma.Decimal("10"),
          supplier: row[13]?.trim() || null,
          notes: row[14]?.trim() || null,
          categoryId: category.id,
        };
        const existing = data.itemCode ? await tx.stockItem.findFirst({ where: { itemCode: data.itemCode }, select: { id: true } }) : null;
        if (existing) {
          await tx.stockItem.update({ where: { id: existing.id }, data });
        } else {
          await tx.stockItem.create({ data });
        }
        count += 1;
      }
      return count;
    });

    revalidatePath("/stock");
    return NextResponse.json({ success: true, imported });
  } catch (err) {
    console.error("Stock import failed:", err);
    const message = err instanceof Error ? err.message : "Import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
