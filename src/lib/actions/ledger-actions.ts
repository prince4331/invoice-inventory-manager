"use server";

import { Prisma } from "@prisma/client";
import type { Session } from "next-auth";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ledgerEntryFormSchema, ledgerEntryUpdateSchema, parseLedgerDate } from "@/lib/ledger-validators";
import { createLedgerEntry, deleteLedgerEntry, ensureLedgerForCustomer, updateManualLedgerEntry } from "@/lib/ledger-service";

function currentUserLabel(session: Session | null) {
  return session?.user?.email || session?.user?.name || "system";
}

function revalidateLedgerPaths(customerId?: string) {
  revalidatePath("/ledger");
  revalidatePath("/");
  if (customerId) {
    revalidatePath(`/ledger/${customerId}`);
    revalidatePath(`/print/ledger/${customerId}`);
  }
}

export async function createManualLedgerEntry(formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  const parsed = ledgerEntryFormSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      await createLedgerEntry(tx, {
        customerId: data.customerId,
        date: parseLedgerDate(data.date),
        type: data.type,
        sourceType: data.sourceType,
        referenceNo: data.referenceNo,
        description: data.description,
        amount: data.amount,
        createdBy: currentUserLabel(session),
      });
    });
  } catch (err) {
    return {
      success: false,
      error: { _form: [err instanceof Error ? err.message : "Failed to create ledger entry"] },
    };
  }

  revalidateLedgerPaths(data.customerId);
  return { success: true };
}

export async function updateLedgerEntry(entryId: string, formData: unknown) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: { _form: ["Unauthorized"] } };

  const parsed = ledgerEntryUpdateSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;
  let customerId: string | undefined;

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.ledgerEntry.findUnique({
        where: { id: entryId },
        select: { ledger: { select: { customerId: true } } },
      });
      customerId = existing?.ledger.customerId;

      await updateManualLedgerEntry(tx, {
        entryId,
        date: parseLedgerDate(data.date),
        type: data.type,
        sourceType: data.sourceType,
        referenceNo: data.referenceNo,
        description: data.description,
        amount: data.amount,
      });
    });
  } catch (err) {
    return {
      success: false,
      error: { _form: [err instanceof Error ? err.message : "Failed to update ledger entry"] },
    };
  }

  revalidateLedgerPaths(customerId);
  return { success: true };
}

export async function deleteManualLedgerEntry(entryId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  let customerId: string | undefined;

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.ledgerEntry.findUnique({
        where: { id: entryId },
        select: { ledger: { select: { customerId: true } } },
      });
      customerId = existing?.ledger.customerId;
      await deleteLedgerEntry(tx, entryId);
    });
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to delete ledger entry" };
  }

  revalidateLedgerPaths(customerId);
  return { success: true };
}

export async function ensureCustomerLedger(customerId: string) {
  const session = await getServerSession(authOptions);
  if (!session) return { success: false, error: "Unauthorized" };

  try {
    await prisma.$transaction((tx) => ensureLedgerForCustomer(tx, customerId));
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: "Failed to create customer ledger" };
  }

  revalidateLedgerPaths(customerId);
  return { success: true };
}
