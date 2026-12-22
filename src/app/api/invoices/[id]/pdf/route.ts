import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readPdfFile } from "@/lib/pdf-generator";
import { sanitizeFileNameSegment } from "@/lib/utils";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Auth check
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Find invoice
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    select: { id: true, status: true, invoiceNumber: true, pdfPath: true, customerName: true },
  });

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  if (invoice.status !== "FINALIZED" && invoice.status !== "VOIDED") {
    return NextResponse.json({ error: "PDF is only available for finalized or voided invoices" }, { status: 400 });
  }

  if (!invoice.pdfPath) {
    return NextResponse.json({ error: "PDF file not found" }, { status: 404 });
  }

  // Read PDF file
  const pdfBuffer = readPdfFile(invoice.pdfPath);
  if (!pdfBuffer) {
    return NextResponse.json({ error: "PDF file is missing from storage" }, { status: 404 });
  }

  const invoiceNumber = invoice.invoiceNumber;
  const customerSlug = sanitizeFileNameSegment(invoice.customerName || "");
  const fileName = customerSlug
    ? `invoice-${invoiceNumber}-${customerSlug}.pdf`
    : `invoice-${invoiceNumber}.pdf`;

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
