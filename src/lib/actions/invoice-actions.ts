"use server";

import { prisma } from "@/lib/prisma";
import { invoiceFormSchema } from "@/lib/validators";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { calculateInvoiceSummary, toDecimalString, validateInvoiceSubmission } from "@/lib/utils-invoice";
import { ensureLedgerForCustomer } from "@/lib/ledger-service";

export async function getNextInvoiceNumber(): Promise<number> {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  const lastFinalized = await prisma.invoice.findFirst({
    where: {
      status: "FINALIZED",
      invoiceNumber: { not: null },
    },
    orderBy: { invoiceNumber: "desc" },
    select: { invoiceNumber: true },
  });

  return (lastFinalized?.invoiceNumber ?? 0) + 1;
}

async function validateLinkedChallan(challanId: string | null, invoiceId?: string) {
  if (!challanId) return null;

  const challan = await prisma.challan.findUnique({
    where: { id: challanId },
    select: { id: true, status: true, challanNumber: true, invoices: { select: { id: true } } },
  });
  if (!challan) return "Selected challan was not found.";
  if (challan.status !== "FINALIZED") return "Only finalized challans can be linked to an invoice.";
  const linkedInvoice = challan.invoices.find((invoice) => invoice.id !== invoiceId);
  if (linkedInvoice) return `Challan #${challan.challanNumber || ""} is already linked to another invoice.`;
  return null;
}

export async function createDraftInvoice(formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  const parsed = invoiceFormSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;
  const linkedChallanId = data.challanId?.trim() || null;
  const challanError = await validateLinkedChallan(linkedChallanId);
  if (challanError) return { success: false, error: { challanId: [challanError] } };

  const validationErrors = validateInvoiceSubmission({
    customerName: data.customerName,
    items: data.items,
    advanceAmount: data.advanceAmount,
  });

  if (Object.keys(validationErrors).length > 0) {
    return { success: false, error: validationErrors };
  }

  const summary = calculateInvoiceSummary(data.items, data.advanceAmount);
  const itemsToCreate = summary.items.map((item) => ({
    description: item.description,
    quantity: new Prisma.Decimal(toDecimalString(item.quantity)),
    unit: item.unit || "pcs",
    price: new Prisma.Decimal(toDecimalString(item.price)),
    amount: new Prisma.Decimal(toDecimalString(item.amount)),
    stockItemId: (item as any).stockItemId || null,
  }));

  const totalAmount = new Prisma.Decimal(toDecimalString(summary.total));
  const advanceAmount = new Prisma.Decimal(toDecimalString(summary.advance));
  const balanceAmount = new Prisma.Decimal(toDecimalString(summary.balance));

  try {
    const invoiceId = await prisma.$transaction(async (tx) => {
      // Resolve customer. If client provided `customerId` use it directly (preserve snapshot).
      let customerId: string | undefined;
      const cName = data.customerName.trim();
      const cAddress = data.customerAddress?.trim() || null;

      if (data.customerId) {
        customerId = data.customerId;
      } else if (cName) {
        const existing = await tx.customer.findFirst({
          where: {
            name: { equals: cName, mode: "insensitive" },
            address: cAddress,
          },
        });

        if (existing) {
          customerId = existing.id;
        } else {
          const newCustomer = await tx.customer.create({
            data: {
              name: cName,
              address: cAddress,
              phone: data.phone?.trim() || null,
            },
          });
          customerId = newCustomer.id;
        }
      }

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber: data.invoiceNumber,
          status: "DRAFT",
          date: new Date(data.date),
          customerName: data.customerName.trim(),
          customerAddress: data.customerAddress || null,
          phone: data.phone?.trim() || null,
          ...(customerId ? { customer: { connect: { id: customerId } } } : {}),
          ...(linkedChallanId ? { challan: { connect: { id: linkedChallanId } } } : {}),
          totalAmount,
          advanceAmount,
          balanceAmount,
          notes: data.notes || null,
          items: {
            create: itemsToCreate,
          },
        },
      });

      if (customerId) {
        await ensureLedgerForCustomer(tx, customerId);
      }

      return invoice.id;
    });

    revalidatePath("/invoices");
    revalidatePath("/ledger");
    revalidatePath("/");
    return { success: true, invoiceId };
  } catch (err) {
    console.error("Failed to create draft invoice:", err);
    const message = err instanceof Error ? err.message : "Failed to create invoice";
    return { success: false, error: { _form: [message] } };
  }
}

export async function updateDraftInvoice(invoiceId: string, formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  // First check if invoice is still a DRAFT
  const existing = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!existing) {
    return { success: false, error: { _form: ["Invoice not found"] } };
  }
  if (existing.status !== "DRAFT") {
    return { success: false, error: { _form: ["Only draft invoices can be edited"] } };
  }

  const parsed = invoiceFormSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;
  const linkedChallanId = data.challanId?.trim() || null;
  const challanError = await validateLinkedChallan(linkedChallanId, invoiceId);
  if (challanError) return { success: false, error: { challanId: [challanError] } };

  const validationErrors = validateInvoiceSubmission({
    customerName: data.customerName,
    items: data.items,
    advanceAmount: data.advanceAmount,
  });

  if (Object.keys(validationErrors).length > 0) {
    return { success: false, error: validationErrors };
  }

  const summary = calculateInvoiceSummary(data.items, data.advanceAmount);
  const itemsToCreate = summary.items.map((item) => ({
    description: item.description,
    quantity: new Prisma.Decimal(toDecimalString(item.quantity)),
    unit: item.unit || "pcs",
    price: new Prisma.Decimal(toDecimalString(item.price)),
    amount: new Prisma.Decimal(toDecimalString(item.amount)),
    stockItemId: (item as any).stockItemId || null,
  }));

  const totalAmount = new Prisma.Decimal(toDecimalString(summary.total));
  const advanceAmount = new Prisma.Decimal(toDecimalString(summary.advance));
  const balanceAmount = new Prisma.Decimal(toDecimalString(summary.balance));

  try {
    await prisma.$transaction(async (tx) => {
      // Resolve customer. If client provided `customerId` use it directly (preserve snapshot).
      let customerId: string | undefined;
      const cName = data.customerName.trim();
      const cAddress = data.customerAddress?.trim() || null;

      if (data.customerId) {
        customerId = data.customerId;
      } else if (cName) {
        const existingCustomer = await tx.customer.findFirst({
          where: {
            name: { equals: cName, mode: "insensitive" },
            address: cAddress,
          },
        });

        if (existingCustomer) {
          customerId = existingCustomer.id;
        } else {
          const newCustomer = await tx.customer.create({
            data: {
              name: cName,
              address: cAddress,
              phone: data.phone?.trim() || null,
            },
          });
          customerId = newCustomer.id;
        }
      }

      // Delete old items and create new ones (simpler than diffing)
      await tx.invoiceItem.deleteMany({ where: { invoiceId } });

      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          invoiceNumber: data.invoiceNumber,
          date: new Date(data.date),
          customerName: data.customerName.trim(),
          customerAddress: data.customerAddress || null,
          phone: data.phone?.trim() || null,
          customer: customerId ? { connect: { id: customerId } } : { disconnect: true },
          challan: linkedChallanId ? { connect: { id: linkedChallanId } } : { disconnect: true },
          totalAmount,
          advanceAmount,
          balanceAmount,
          notes: data.notes || null,
          items: {
            create: itemsToCreate,
          },
        },
      });

      if (customerId) {
        await ensureLedgerForCustomer(tx, customerId);
      }
    });

    revalidatePath("/invoices");
    revalidatePath(`/invoices/${invoiceId}`);
    revalidatePath("/ledger");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    console.error("Failed to update draft invoice:", err);
    const message = err instanceof Error ? err.message : "Failed to update invoice";
    return { success: false, error: { _form: [message] } };
  }
}

export async function deleteDraftInvoice(invoiceId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice) {
    return { success: false, error: "Invoice not found" };
  }
  if (invoice.status !== "DRAFT") {
    return { success: false, error: "Only draft invoices can be deleted" };
  }

  await prisma.invoice.delete({ where: { id: invoiceId } });

  revalidatePath("/invoices");
  revalidatePath("/");
  return { success: true };
}

export async function duplicateInvoice(invoiceId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  const source = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { items: true },
  });
  if (!source) {
    return { success: false, error: "Invoice not found" };
  }

  const nextNumber = await getNextInvoiceNumber();
  const summary = calculateInvoiceSummary(
    source.items.map((item) => ({
      description: item.description,
      quantity: item.quantity.toString(),
      unit: item.unit || "pcs",
      price: item.price.toString(),
    })),
    source.advanceAmount.toString()
  );

  const newInvoice = await prisma.invoice.create({
    data: {
      invoiceNumber: nextNumber,
      status: "DRAFT",
      date: new Date(),
      customerName: source.customerName,
      customerAddress: source.customerAddress,
      phone: source.phone,
      ...(source.customerId ? { customer: { connect: { id: source.customerId } } } : {}),
      totalAmount: new Prisma.Decimal(toDecimalString(summary.total)),
      advanceAmount: new Prisma.Decimal(toDecimalString(summary.advance)),
      balanceAmount: new Prisma.Decimal(toDecimalString(summary.balance)),
      notes: source.notes,
      items: {
        create: summary.items.map((item) => ({
          description: item.description,
          quantity: new Prisma.Decimal(toDecimalString(item.quantity)),
          unit: item.unit || "pcs",
          price: new Prisma.Decimal(toDecimalString(item.price)),
          amount: new Prisma.Decimal(toDecimalString(item.amount)),
          stockItemId: (item as any).stockItemId || null,
        })),
      },
    },
  });

  revalidatePath("/invoices");
  revalidatePath("/");
  return { success: true, invoiceId: newInvoice.id };
}

export async function searchCustomers(query: string) {
  const session = await getServerSession(authOptions);
  if (!session) return [];

  if (!query || query.length < 2) return [];
  const customers = await prisma.customer.findMany({
    where: {
      name: { contains: query, mode: "insensitive" },
    },
    take: 10,
    orderBy: { name: "asc" },
  });
  return customers.map((c) => ({ id: c.id, name: c.name, address: c.address, phone: c.phone }));
}
