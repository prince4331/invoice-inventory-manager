"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { challanFormSchema, validateChallanSubmission } from "@/lib/challan-validators";
import { buildChallanSnapshot } from "@/lib/challan-render-data";
import { deletePdfFile, generateChallanPdf } from "@/lib/pdf-generator";
import { toDecimalString } from "@/lib/utils-invoice";
import { applySourceStockDeductions } from "@/lib/stock-service";

async function getRequestBaseUrl() {
  const envBase = process.env.PDF_BASE_URL;
  if (envBase?.trim()) return envBase.trim();
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  if (!host) return undefined;
  const protocolHeader = h.get("x-forwarded-proto");
  const protocol = (protocolHeader || "http").split(",")[0]?.trim() || "http";
  return `${protocol}://${host}`;
}

function validateChallanNumber(number: number | null): string | null {
  if (!number) {
    return "Challan number is required";
  }

  if (!Number.isSafeInteger(number) || number <= 0 || number > 2147483647) {
    return "Challan number must be a positive integer";
  }

  return null;
}

type ChallanTx = Prisma.TransactionClient;

async function resolveCustomerId(
  tx: ChallanTx,
  customerName: string,
  customerAddress: string,
  phone?: string,
  customerId?: string,
) {
  const cName = customerName.trim();
  const cAddress = customerAddress.trim() || null;

  if (customerId) {
    return customerId;
  }

  if (!cName) {
    return undefined;
  }

  const existing = await tx.customer.findFirst({
    where: {
      name: { equals: cName, mode: "insensitive" },
      address: cAddress,
    },
  });

  if (existing) {
    return existing.id;
  }

  const customer = await tx.customer.create({
    data: {
      name: cName,
      address: cAddress,
      phone: phone?.trim() || null,
    },
  });

  return customer.id;
}

export async function getNextChallanNumber(): Promise<number> {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  const lastFinalized = await prisma.challan.findFirst({
    where: {
      status: "FINALIZED",
      challanNumber: { not: null },
    },
    orderBy: { challanNumber: "desc" },
    select: { challanNumber: true },
  });

  return (lastFinalized?.challanNumber ?? 0) + 1;
}

export async function createDraftChallan(formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  const parsed = challanFormSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;
  const validationErrors = validateChallanSubmission({
    customerName: data.customerName,
    items: data.items,
  });

  if (Object.keys(validationErrors).length > 0) {
    return { success: false, error: validationErrors };
  }

  const customerId = await resolveCustomerId(prisma, data.customerName, data.customerAddress, data.phone, data.customerId);

  const challan = await prisma.challan.create({
    data: {
      challanNumber: data.challanNumber,
      status: "DRAFT",
      date: new Date(data.date),
      customerName: data.customerName.trim(),
      customerAddress: data.customerAddress.trim(),
      ...(customerId ? { customer: { connect: { id: customerId } } } : {}),
      phone: data.phone?.trim() || null,
      items: {
        create: data.items.map((item) => ({
            description: item.description.trim(),
            quantity: new Prisma.Decimal(toDecimalString(item.quantity)),
            unit: item.unit || "pcs",
            stockItemId: (item as any).stockItemId || undefined,
        })),
      },
    },
  });

  revalidatePath("/challans");
  revalidatePath("/");
  return { success: true, challanId: challan.id };
}

export async function updateDraftChallan(challanId: string, formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  const existing = await prisma.challan.findUnique({ where: { id: challanId } });
  if (!existing) {
    return { success: false, error: { _form: ["Challan not found"] } };
  }
  if (existing.status !== "DRAFT") {
    return { success: false, error: { _form: ["Only draft challans can be edited"] } };
  }

  const parsed = challanFormSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;
  const validationErrors = validateChallanSubmission({
    customerName: data.customerName,
    items: data.items,
  });

  if (Object.keys(validationErrors).length > 0) {
    return { success: false, error: validationErrors };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const customerId = await resolveCustomerId(tx, data.customerName, data.customerAddress, data.phone, data.customerId);

      await tx.challanItem.deleteMany({ where: { challanId } });

      await tx.challan.update({
        where: { id: challanId },
        data: {
          challanNumber: data.challanNumber,
          date: new Date(data.date),
          customerName: data.customerName.trim(),
          customerAddress: data.customerAddress.trim(),
          customer: customerId ? { connect: { id: customerId } } : { disconnect: true },
          phone: data.phone?.trim() || null,
          items: {
            create: data.items.map((item) => ({
              description: item.description.trim(),
              quantity: new Prisma.Decimal(toDecimalString(item.quantity)),
              unit: item.unit || "pcs",
            })),
          },
        },
      });
    });

    revalidatePath("/challans");
    revalidatePath(`/challans/${challanId}`);
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    console.error("Failed to update draft challan:", err);
    const message = err instanceof Error ? err.message : "Failed to update challan";
    return { success: false, error: { _form: [message] } };
  }
}

export async function deleteDraftChallan(challanId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  const challan = await prisma.challan.findUnique({ where: { id: challanId } });
  if (!challan) return { success: false, error: "Challan not found" };
  if (challan.status !== "DRAFT") return { success: false, error: "Only draft challans can be deleted" };

  await prisma.challan.delete({ where: { id: challanId } });

  revalidatePath("/challans");
  revalidatePath("/");
  return { success: true };
}

export async function finalizeChallan(challanId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  const challan = await prisma.challan.findUnique({
    where: { id: challanId },
    include: { items: true },
  });

  if (!challan) return { success: false, error: "Challan not found" };
  if (challan.status !== "DRAFT") return { success: false, error: "Only draft challans can be finalized" };

  const numberError = validateChallanNumber(challan.challanNumber);
  if (numberError) return { success: false, error: numberError };
  if (!challan.customerName.trim()) return { success: false, error: "Customer name is required" };
  if (challan.items.length === 0) return { success: false, error: "Challan must have at least one item" };

  const existingFinalized = await prisma.challan.findFirst({
    where: {
      challanNumber: challan.challanNumber,
      status: "FINALIZED",
      id: { not: challanId },
    },
  });
  if (existingFinalized) {
    return { success: false, error: "Challan number already used" };
  }

  const validationErrors = validateChallanSubmission({
    customerName: challan.customerName,
    items: challan.items.map((item) => ({
      description: item.description,
      quantity: item.quantity.toString(),
      unit: item.unit || "pcs",
    })),
  });

  if (Object.keys(validationErrors).length > 0) {
    const messages = Object.values(validationErrors).flat();
    return { success: false, error: messages[0] || "Challan validation failed" };
  }

  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });
  const finalSnapshot = buildChallanSnapshot(challan, settings);

  const cookieStore = await cookies();
  const sessionToken =
    cookieStore.get("next-auth.session-token") ||
    cookieStore.get("__Secure-next-auth.session-token");

  if (!sessionToken) {
    return { success: false, error: "Authentication session not found. Please log in again." };
  }

  const sessionCookieString = `${sessionToken.name}=${sessionToken.value}`;
  const requestBaseUrl = await getRequestBaseUrl();

  let pdfResult;
  try {
    pdfResult = await generateChallanPdf(
      challanId,
      challan.challanNumber!,
      challan.customerName,
      sessionCookieString,
      requestBaseUrl
    );
  } catch (err) {
    console.error("Challan PDF generation failed:", err);
    return { success: false, error: "Failed to generate PDF. Please try again." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const freshChallan = await tx.challan.findUnique({ where: { id: challanId } });
      if (!freshChallan || freshChallan.status !== "DRAFT") {
        throw new Error("Challan is no longer a draft");
      }

      const dupeCheck = await tx.challan.findFirst({
        where: {
          challanNumber: challan.challanNumber,
          status: "FINALIZED",
          id: { not: challanId },
        },
      });
      if (dupeCheck) {
        throw new Error("Challan number already used");
      }

      const now = new Date();
      await tx.challan.update({
        where: { id: challanId },
        data: {
          status: "FINALIZED",
          finalizedAt: now,
          finalSnapshot: finalSnapshot as unknown as Prisma.InputJsonValue,
          pdfPath: pdfResult!.filePath,
          pdfHash: pdfResult!.hash,
          pdfGeneratedAt: now,
        },
      });

      await applySourceStockDeductions(tx, {
        source: "CHALLAN",
        referenceId: freshChallan.id,
        referenceNo: `Challan #${challan.challanNumber}`,
        lines: challan.items.map((item) => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit || "pcs",
        })),
        createdBy: session.user?.email || session.user?.name || "system",
      });
    });
  } catch (err) {
    deletePdfFile(pdfResult.filePath);
    console.error("Challan finalization transaction failed:", err);
    const isUniqueError = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
    const message = isUniqueError ? "Challan number already used" : err instanceof Error ? err.message : "Finalization failed";
    return { success: false, error: message };
  }

  revalidatePath("/challans");
  revalidatePath(`/challans/${challanId}`);
  revalidatePath("/stock");
  revalidatePath("/");
  return { success: true };
}

// Re-export shared search function for backward compatibility
import { searchCustomers as _searchCustomers } from "./invoice-actions";
export async function searchChallanCustomers(query: string) {
  return _searchCustomers(query);
}

/**
 * Regenerate PDF for a finalized challan without changing status or snapshot.
 */
export async function regenerateChallanPdf(challanId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  const challan = await prisma.challan.findUnique({ where: { id: challanId } });
  if (!challan) return { success: false, error: "Challan not found" };
  if (challan.status !== "FINALIZED") {
    return { success: false, error: "Only finalized challans can have PDF regenerated" };
  }

  const cookieStore = await cookies();
  const sessionToken =
    cookieStore.get("next-auth.session-token") ||
    cookieStore.get("__Secure-next-auth.session-token");

  if (!sessionToken) {
    return { success: false, error: "Authentication session not found. Please log in again." };
  }

  const sessionCookieString = `${sessionToken.name}=${sessionToken.value}`;
  const requestBaseUrl = await getRequestBaseUrl();

  let pdfResult;
  try {
    pdfResult = await generateChallanPdf(
      challanId,
      challan.challanNumber!,
      challan.customerName,
      sessionCookieString,
      requestBaseUrl
    );
  } catch (err) {
    console.error("Challan PDF regeneration failed:", err);
    return { success: false, error: "Failed to regenerate PDF." };
  }

  await prisma.challan.update({
    where: { id: challanId },
    data: {
      pdfPath: pdfResult.filePath,
      pdfHash: pdfResult.hash,
      pdfGeneratedAt: new Date(),
    },
  });

  revalidatePath("/challans");
  revalidatePath(`/challans/${challanId}`);
  return { success: true };
}
