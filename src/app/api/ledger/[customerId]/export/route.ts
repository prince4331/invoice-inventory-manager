import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLedgerDetailData, normalizeLedgerFilters } from "@/lib/ledger-queries";
import { buildLedgerXlsx } from "@/lib/xlsx-export";
import { sanitizeFileNameSegment } from "@/lib/utils";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { customerId } = await params;
  const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const filters = normalizeLedgerFilters(searchParams);
  const data = await getLedgerDetailData(customerId, filters, { paginate: false });

  if (!data) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });
  const filterParts = [
    filters.from ? `From ${filters.from}` : null,
    filters.to ? `To ${filters.to}` : null,
    filters.type && filters.type !== "ALL" ? filters.type : null,
    filters.source && filters.source !== "ALL" ? filters.source : null,
    filters.q ? `Search: ${filters.q}` : null,
  ].filter(Boolean);

  const workbook = buildLedgerXlsx({
    companyName: settings?.companyName || "Demo Trading Co.",
    customerName: data.customer.name,
    customerAddress: data.customer.address,
    entries: data.entries,
    totalDebit: data.totalDebit.toString(),
    totalCredit: data.totalCredit.toString(),
    finalBalance: data.finalBalance.toString(),
    generatedAt: new Date(),
    filtersLabel: filterParts.length ? filterParts.join(" | ") : "All transactions",
  });

  const today = new Date().toISOString().slice(0, 10);
  const customerSlug = sanitizeFileNameSegment(data.customer.name) || "customer";
  const fileName = `ledger-${customerSlug}-${today}.xlsx`;

  return new NextResponse(new Uint8Array(workbook), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Length": workbook.length.toString(),
      "Cache-Control": "no-store",
    },
  });
}
