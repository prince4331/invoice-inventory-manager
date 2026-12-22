"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const settingsSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required").max(200, "Company name must be 200 characters or less"),
  companySubtitle: z.string().trim().max(300, "Subtitle must be 300 characters or less").default(""),
  address: z.string().trim().max(500, "Address must be 500 characters or less").default(""),
  invoiceNextNumber: z.coerce
    .number()
    .int("Invoice number must be an integer")
    .min(1, "Invoice number must be at least 1")
    .max(2147483647, "Invoice number is too large"),
  recipientSignature: z.string().trim().max(200, "Signature must be 200 characters or less").default(""),
  authorizedSignature: z.string().trim().max(200, "Signature must be 200 characters or less").default(""),
});

export async function updateSettings(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return { success: false, error: "Unauthorized" };
    }

    const raw = {
      companyName: formData.get("companyName"),
      companySubtitle: formData.get("companySubtitle"),
      address: formData.get("address"),
      invoiceNextNumber: formData.get("invoiceNextNumber"),
      recipientSignature: formData.get("recipientSignature"),
      authorizedSignature: formData.get("authorizedSignature"),
    };

    const parsed = settingsSchema.safeParse(raw);
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      const firstError = Object.values(errors).flat()[0] || "Invalid settings";
      return { success: false, error: firstError };
    }

    const data = parsed.data;
    await prisma.companySettings.update({
      where: { id: 1 },
      data: {
        companyName: data.companyName,
        companySubtitle: data.companySubtitle,
        address: data.address,
        invoiceNextNumber: data.invoiceNextNumber,
        recipientSignature: data.recipientSignature,
        authorizedSignature: data.authorizedSignature,
      },
    });

    revalidatePath("/settings");
    revalidatePath("/invoices/new");
    return { success: true };
  } catch (err: unknown) {
    console.error("Failed to update settings:", err);
    const message = err instanceof Error ? err.message : "Failed to update settings";
    return { success: false, error: message };
  }
}
