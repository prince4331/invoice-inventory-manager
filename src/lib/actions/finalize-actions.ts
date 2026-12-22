"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { generateInvoicePdf } from "@/lib/pdf-generator";
import { cookies, headers } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { toDecimalString, validateInvoiceSubmission } from "@/lib/utils-invoice";
import { buildInvoiceSnapshot } from "@/lib/invoice-render-data";
import { buildChallanSnapshot } from "@/lib/challan-render-data";
import { createInvoiceLedgerEntry, deleteInvoiceLedgerEntry } from "@/lib/ledger-service";
import { applySourceStockDeductions, restoreSourceStockDeductions } from "@/lib/stock-service";

type FinalizeInvoiceOptions = {
  generateChallan?: boolean;
};

async function getRequestBaseUrl() {
  // Prefer explicit PDF_BASE_URL env var (use localhost on VPS to bypass Nginx)
  const envBase = process.env.PDF_BASE_URL;
  if (envBase?.trim()) return envBase.trim();
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  if (!host) return undefined;
  const protocolHeader = h.get("x-forwarded-proto");
  const protocol = (protocolHeader || "http").split(",")[0]?.trim() || "http";
  return `${protocol}://${host}`;
}

/**
 * Finalize a draft invoice: validate, generate PDF, lock, and save.
 * Uses the safe flow: generate PDF outside transaction, then short DB transaction.
 */
export async function finalizeInvoice(invoiceId: string, options: FinalizeInvoiceOptions = {}) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  // 1. Load invoice with items
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { items: true },
  });

  if (!invoice) return { success: false, error: "Invoice not found" };
  if (invoice.status !== "DRAFT") return { success: false, error: "Only draft invoices can be finalized" };
  if (!invoice.invoiceNumber) return { success: false, error: "Invoice number is required for finalization" };
  if (!Number.isSafeInteger(invoice.invoiceNumber) || invoice.invoiceNumber <= 0 || invoice.invoiceNumber > 2147483647) {
    return { success: false, error: "Invoice number must be a positive integer" };
  }
  if (!invoice.customerName.trim()) return { success: false, error: "Customer name is required" };
  if (invoice.items.length === 0) return { success: false, error: "Invoice must have at least one item" };

  // 2. Check invoice number uniqueness among finalized invoices
  const existingFinalized = await prisma.invoice.findFirst({
    where: {
      invoiceNumber: invoice.invoiceNumber,
      status: "FINALIZED",
      id: { not: invoiceId },
    },
  });
  if (existingFinalized) {
    return { success: false, error: "Invoice number already used" };
  }

  const invoiceItems = invoice.items.map((item) => ({
    description: item.description,
    quantity: item.quantity.toString(),
    unit: item.unit || "pcs",
    price: item.price.toString(),
  }));

  const validationErrors = validateInvoiceSubmission({
    customerName: invoice.customerName,
    items: invoiceItems,
    advanceAmount: invoice.advanceAmount.toString(),
  });

  if (Object.keys(validationErrors).length > 0) {
    const messages = Object.values(validationErrors).flat();
    return { success: false, error: messages[0] || "Invoice validation failed" };
  }

  // 3. Recalculate totals server-side with Decimal-safe math and build final snapshot
  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });
  const finalSnapshot = buildInvoiceSnapshot(invoice, settings);
  const totalAmount = new Prisma.Decimal(toDecimalString(finalSnapshot.totalAmount));
  const advanceAmount = new Prisma.Decimal(toDecimalString(finalSnapshot.advanceAmount));
  const balanceAmount = new Prisma.Decimal(toDecimalString(finalSnapshot.balanceAmount));

  // 4. Get session cookie for Puppeteer auth
  const cookieStore = await cookies();
  const sessionToken =
    cookieStore.get("next-auth.session-token") ||
    cookieStore.get("__Secure-next-auth.session-token");

  if (!sessionToken) {
    return { success: false, error: "Authentication session not found. Please log in again." };
  }

  const sessionCookieString = `${sessionToken.name}=${sessionToken.value}`;
  const requestBaseUrl = await getRequestBaseUrl();

  // 5. Short database transaction to finalize. PDF rendering is retriable and
  // must not decide whether stock/ledger/accounting commits succeed.
  try {
    await prisma.$transaction(async (tx) => {
      // Re-check invoice is still DRAFT
      const freshInvoice = await tx.invoice.findUnique({ where: { id: invoiceId } });
      if (!freshInvoice || freshInvoice.status !== "DRAFT") {
        throw new Error("Invoice is no longer a draft");
      }
      if (freshInvoice.challanId) {
        const linkedChallan = await tx.challan.findUnique({ where: { id: freshInvoice.challanId }, select: { status: true, challanNumber: true } });
        if (!linkedChallan || linkedChallan.status !== "FINALIZED") {
          throw new Error("Linked challan must be finalized before invoice finalization");
        }
      }

      // Re-check invoice number uniqueness
      const dupeCheck = await tx.invoice.findFirst({
        where: {
          invoiceNumber: invoice.invoiceNumber,
          status: "FINALIZED",
          id: { not: invoiceId },
        },
      });
      if (dupeCheck) {
        throw new Error("Invoice number already used");
      }

      const now = new Date();

      let linkedChallanId = freshInvoice.challanId;
      if (options.generateChallan && !linkedChallanId) {
        const lastFinalizedChallan = await tx.challan.findFirst({
          where: { status: "FINALIZED", challanNumber: { not: null } },
          orderBy: { challanNumber: "desc" },
          select: { challanNumber: true },
        });
        const nextChallanNumber = (lastFinalizedChallan?.challanNumber ?? 0) + 1;
        const autoChallan = await tx.challan.create({
          data: {
            challanNumber: nextChallanNumber,
            status: "FINALIZED",
            date: freshInvoice.date,
            ...(freshInvoice.customerId ? { customer: { connect: { id: freshInvoice.customerId } } } : {}),
            customerName: freshInvoice.customerName,
            customerAddress: freshInvoice.customerAddress || "",
            phone: freshInvoice.phone,
            finalizedAt: now,
            items: {
              create: invoice.items.map((item) => ({
                description: item.description,
                quantity: item.quantity,
                unit: item.unit || "pcs",
              })),
            },
          },
          include: { items: true },
        });
        await tx.challan.update({
          where: { id: autoChallan.id },
          data: { finalSnapshot: buildChallanSnapshot(autoChallan, settings) as unknown as Prisma.InputJsonValue },
        });
        await applySourceStockDeductions(tx, {
          source: "CHALLAN",
          referenceId: autoChallan.id,
          referenceNo: `Challan #${nextChallanNumber}`,
          lines: autoChallan.items.map((item) => ({
            id: item.id,
            description: item.description,
            quantity: item.quantity,
            unit: item.unit || "pcs",
          })),
          createdBy: session.user?.email || session.user?.name || "system",
        });
        linkedChallanId = autoChallan.id;
      }

      // Update invoice to FINALIZED
      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          status: "FINALIZED",
          totalAmount,
          advanceAmount,
          balanceAmount,
          finalizedAt: now,
          finalSnapshot: finalSnapshot as unknown as Prisma.InputJsonValue,
          ...(linkedChallanId ? { challan: { connect: { id: linkedChallanId } } } : {}),
        },
      });

      await createInvoiceLedgerEntry(
        tx,
        {
          id: freshInvoice.id,
          invoiceNumber: invoice.invoiceNumber,
          date: freshInvoice.date,
            customerId: freshInvoice.customerId,
            customerName: freshInvoice.customerName,
            customerAddress: freshInvoice.customerAddress,
            totalAmount,
          },
        session.user?.email || session.user?.name || "system"
      );

      if (!linkedChallanId) {
        await applySourceStockDeductions(tx, {
          source: "INVOICE",
          referenceId: freshInvoice.id,
          referenceNo: `Invoice #${invoice.invoiceNumber}`,
          lines: invoice.items.map((item) => ({
            id: item.id,
            description: item.description,
            quantity: item.quantity,
            unit: item.unit || "pcs",
          })),
          createdBy: session.user?.email || session.user?.name || "system",
        });
      }

      // Update next invoice number if needed
      if (settings) {
        const nextNum = invoice.invoiceNumber! + 1;
        if (nextNum > settings.invoiceNextNumber) {
          await tx.companySettings.update({
            where: { id: 1 },
            data: { invoiceNextNumber: nextNum },
          });
        }
      }
    });
  } catch (err) {
    console.error("Finalization transaction failed:", err);
    const isUniqueError = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
    const message = isUniqueError ? "Invoice number already used" : err instanceof Error ? err.message : "Finalization failed";
    return { success: false, error: message };
  }

  let pdfReady = false;
  let pdfWarning: string | undefined;
  try {
    const pdfResult = await generateInvoicePdf(invoiceId, invoice.invoiceNumber, sessionCookieString, requestBaseUrl);
    await prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        pdfPath: pdfResult.filePath,
        pdfHash: pdfResult.hash,
        pdfGeneratedAt: new Date(),
      },
    });
    pdfReady = true;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error("PDF generation failed after finalization:", errorMessage);
    pdfWarning = `Invoice finalized, but PDF generation timed out. Open the invoice and click Download PDF again. Details: ${errorMessage}`;
  }

  revalidatePath("/invoices");
  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/ledger");
  revalidatePath("/stock");
  revalidatePath("/challans");
  if (invoice.customerId) {
    revalidatePath(`/ledger/${invoice.customerId}`);
    revalidatePath(`/print/ledger/${invoice.customerId}`);
  }
  revalidatePath("/");
  return { success: true, pdfReady, warning: pdfWarning };
}

/**
 * Void a finalized invoice. Does not delete PDF or snapshot.
 */
export async function voidInvoice(invoiceId: string, voidReason?: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice) return { success: false, error: "Invoice not found" };
  if (invoice.status !== "FINALIZED") return { success: false, error: "Only finalized invoices can be voided" };

  await prisma.$transaction(async (tx) => {
    await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        status: "VOIDED",
        voidedAt: new Date(),
        voidReason: voidReason?.trim() || null,
      },
    });

    await deleteInvoiceLedgerEntry(tx, invoiceId);

    if (invoice.challanId) {
      await restoreSourceStockDeductions(tx, {
        source: "CHALLAN",
        referenceId: invoice.challanId,
        note: `Linked invoice voided${voidReason ? `: ${voidReason.trim()}` : ""}`,
        createdBy: session.user?.email || session.user?.name || "system",
      });
    } else {
      await restoreSourceStockDeductions(tx, {
        source: "INVOICE",
        referenceId: invoiceId,
        note: `Invoice voided${voidReason ? `: ${voidReason.trim()}` : ""}`,
        createdBy: session.user?.email || session.user?.name || "system",
      });
    }
  });

  revalidatePath("/invoices");
  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/ledger");
  revalidatePath("/stock");
  revalidatePath("/challans");
  if (invoice.customerId) {
    revalidatePath(`/ledger/${invoice.customerId}`);
    revalidatePath(`/print/ledger/${invoice.customerId}`);
  }
  revalidatePath("/");
  return { success: true };
}

/**
 * Regenerate PDF for an existing finalized invoice without changing its status or snapshot.
 * Used by admins/devs to apply new template fixes to old invoices.
 */
export async function regeneratePdf(invoiceId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice) return { success: false, error: "Invoice not found" };
  if (invoice.status !== "FINALIZED" && invoice.status !== "VOIDED") {
    return { success: false, error: "Only finalized or voided invoices can be regenerated" };
  }
  if (!invoice.invoiceNumber) return { success: false, error: "Invoice number is missing" };

  const cookieStore = await cookies();
  const sessionToken =
    cookieStore.get("next-auth.session-token") ||
    cookieStore.get("__Secure-next-auth.session-token");

  if (!sessionToken) {
    return { success: false, error: "Authentication session not found." };
  }

  const sessionCookieString = `${sessionToken.name}=${sessionToken.value}`;
  const requestBaseUrl = await getRequestBaseUrl();

  // Generate new PDF
  let pdfResult;
  try {
    pdfResult = await generateInvoicePdf(invoiceId, invoice.invoiceNumber, sessionCookieString, requestBaseUrl);
  } catch (err) {
    console.error("PDF regeneration failed:", err);
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: `Failed to regenerate PDF: ${message}` };
  }

  // Update record with new PDF details
  await prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      pdfPath: pdfResult.filePath,
      pdfHash: pdfResult.hash,
      pdfGeneratedAt: new Date(),
    },
  });

  revalidatePath("/invoices");
  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/");
  return { success: true };
}
