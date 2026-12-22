import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { InvoiceForm } from "@/components/invoices/InvoiceForm";
import { getNextInvoiceNumber } from "@/lib/actions/invoice-actions";

interface EditInvoicePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditInvoicePage({ params }: EditInvoicePageProps) {
  const { id } = await params;

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!invoice) return notFound();

  // Only DRAFT invoices can be edited
  if (invoice.status !== "DRAFT") {
    redirect(`/invoices/${id}`);
  }

  const [nextNumber, customers] = await Promise.all([
    getNextInvoiceNumber(),
    prisma.customer.findMany({
      select: { id: true, name: true, address: true, phone: true },
      orderBy: [{ name: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const initialData = {
    invoiceNumber: invoice.invoiceNumber ?? nextNumber,
    date: invoice.date.toISOString().split("T")[0],
    customerName: invoice.customerName,
    customerAddress: invoice.customerAddress || "",
    phone: invoice.phone || "",
    customerId: invoice.customerId ?? undefined,
    advanceAmount: invoice.advanceAmount.toString(),
    notes: invoice.notes || "",
    items: invoice.items.map((item) => ({
      id: item.id,
      description: item.description,
      quantity: String(item.quantity),
      unit: item.unit || "pcs",
      price: item.price.toString(),
      amount: item.amount.toString(),
    })),
  };

  return (
    <InvoiceForm
      mode="edit"
      invoiceId={id}
      defaultInvoiceNumber={nextNumber}
      customers={customers}
      initialData={initialData}
    />
  );
}
