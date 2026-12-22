import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildStockXlsx } from "@/lib/stock-xlsx";
import { sanitizeFileNameSegment } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const categorySlug = request.nextUrl.searchParams.get("category");
  const category = categorySlug ? await prisma.stockCategory.findUnique({ where: { slug: categorySlug } }) : null;
  const items = await prisma.stockItem.findMany({
    where: category ? { categoryId: category.id } : {},
    include: { category: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { materialName: "asc" }],
  });

  const workbook = buildStockXlsx(items, category ? `${category.name} CURRENT STOCK` : "CURRENT STOCK");
  const today = new Date().toISOString().slice(0, 10);
  const fileName = `stock-${sanitizeFileNameSegment(category?.name || "full-inventory")}-${today}.xlsx`;

  return new NextResponse(new Uint8Array(workbook), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Length": workbook.length.toString(),
      "Cache-Control": "no-store",
    },
  });
}
