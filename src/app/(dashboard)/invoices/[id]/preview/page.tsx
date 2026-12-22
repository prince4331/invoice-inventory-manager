import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { InvoiceA4Template } from "@/components/invoices/InvoiceA4Template";
import { PreviewToolbar } from "@/components/invoices/PreviewToolbar";
import { buildInvoiceTemplateData } from "@/lib/invoice-render-data";
import "@/styles/a4-print.css";

interface PreviewPageProps {
  params: Promise<{ id: string }>;
}

export default async function InvoicePreviewPage({ params }: PreviewPageProps) {
  const { id } = await params;

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!invoice) return notFound();

  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });

  if (!settings) return notFound();

  const templateData = buildInvoiceTemplateData(invoice, settings);

  return (
    <div>
      {/* Toolbar (hidden on print) */}
      <PreviewToolbar invoiceId={id} status={invoice.status} />

      {/* A4 Preview Container */}
      <div className="preview-outer-wrapper w-full max-w-full overflow-x-auto overflow-y-visible bg-slate-200 py-4 px-2 sm:py-6 sm:px-4 print:p-0 print:bg-white">
        <div className="min-w-[210mm] w-[210mm] mx-auto shadow-2xl print:shadow-none">
          <InvoiceA4Template {...templateData} />
        </div>
      </div>
    </div>
  );
}
