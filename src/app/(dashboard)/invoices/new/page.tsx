import { prisma } from "@/lib/prisma";
import { InvoiceForm } from "@/components/invoices/InvoiceForm";
import { getNextInvoiceNumber } from "@/lib/actions/invoice-actions";

export default async function NewInvoicePage() {
  const [nextNumber, customers] = await Promise.all([
    getNextInvoiceNumber(),
    prisma.customer.findMany({
      select: { id: true, name: true, address: true, phone: true },
      orderBy: [{ name: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  return <InvoiceForm mode="create" defaultInvoiceNumber={nextNumber} customers={customers} />;
}
