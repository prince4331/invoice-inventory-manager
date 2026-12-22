import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { readPdfFile } from "@/lib/pdf-generator";
import { prisma } from "@/lib/prisma";
import { sanitizeFileNameSegment } from "@/lib/utils";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const challan = await prisma.challan.findUnique({
    where: { id },
    select: { id: true, status: true, challanNumber: true, pdfPath: true, customerName: true },
  });

  if (!challan) {
    return NextResponse.json({ error: "Challan not found" }, { status: 404 });
  }

  if (challan.status !== "FINALIZED") {
    return NextResponse.json({ error: "PDF is only available for finalized challans" }, { status: 400 });
  }

  if (!challan.pdfPath) {
    return NextResponse.json({ error: "PDF file not found" }, { status: 404 });
  }

  const pdfBuffer = readPdfFile(challan.pdfPath);
  if (!pdfBuffer) {
    return NextResponse.json({ error: "PDF file is missing from storage" }, { status: 404 });
  }

  const customerSlug = sanitizeFileNameSegment(challan.customerName || "");
  const fileName = customerSlug
    ? `challan-${challan.challanNumber}-${customerSlug}.pdf`
    : `challan-${challan.challanNumber}.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Length": pdfBuffer.length.toString(),
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}
