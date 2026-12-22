import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { InvoiceA4Template } from "@/components/invoices/InvoiceA4Template";
import { PrintPageHeader } from "@/components/invoices/PrintPageHeader";
import { buildInvoiceTemplateData } from "@/lib/invoice-render-data";

interface PrintInvoicePageProps {
  params: Promise<{ id: string }>;
}

export default async function PrintInvoicePage({ params }: PrintInvoicePageProps) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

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
    <div style={{ background: "white", minHeight: "100vh" }}>
      <PrintPageHeader />
      <InvoiceA4Template {...templateData} />
    </div>
  );
}
