import { toDecimalString, type DecimalInput } from "@/lib/utils-invoice";

export interface ChallanSnapshotItem {
  description: string;
  quantity: string;
  unit: string;
}

export interface ChallanSnapshot {
  challanNumber: number | null;
  date: string;
  customerName: string;
  customerAddress: string;
  phone: string | null;
  items: ChallanSnapshotItem[];
  company: {
    companyName: string;
    companySubtitle: string;
    address: string;
    recipientSignature: string;
    authorizedSignature: string;
  } | null;
}

export interface ChallanTemplateData {
  companyName: string;
  companySubtitle: string;
  companyAddress: string;
  recipientSignature: string;
  authorizedSignature: string;
  challanNumber: number | null;
  date: string;
  customerName: string;
  customerAddress: string;
  phone: string | null;
  items: ChallanSnapshotItem[];
}

interface ChallanSourceItem {
  description: string;
  quantity: DecimalInput;
  unit?: string | null;
}

interface ChallanSource {
  challanNumber: number | null;
  status: string;
  date: Date | string;
  customerName: string;
  customerAddress: string;
  phone?: string | null;
  finalSnapshot?: unknown;
  items: ChallanSourceItem[];
}

interface CompanySource {
  companyName: string;
  companySubtitle: string;
  address: string;
  recipientSignature: string;
  authorizedSignature: string;
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function toIsoString(date: Date | string): string {
  return date instanceof Date ? date.toISOString() : new Date(date).toISOString();
}

function formatChallanDate(date: string): string {
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? "" : dateFormatter.format(parsedDate);
}

function getFinalSnapshot(challan: ChallanSource): ChallanSnapshot | null {
  if (challan.status !== "FINALIZED" || !challan.finalSnapshot || typeof challan.finalSnapshot !== "object") {
    return null;
  }

  const snapshot = challan.finalSnapshot as Partial<ChallanSnapshot>;
  if (!Array.isArray(snapshot.items)) {
    return null;
  }

  return snapshot as ChallanSnapshot;
}

export function buildChallanSnapshot(challan: ChallanSource, settings: CompanySource | null): ChallanSnapshot {
  return {
    challanNumber: challan.challanNumber ?? null,
    date: toIsoString(challan.date),
    customerName: challan.customerName,
    customerAddress: challan.customerAddress,
    phone: challan.phone ?? null,
    items: challan.items.map((item) => ({
      description: item.description,
      quantity: toDecimalString(item.quantity),
      unit: item.unit || "pcs",
    })),
    company: settings
      ? {
          companyName: settings.companyName,
          companySubtitle: settings.companySubtitle,
          address: settings.address,
          recipientSignature: settings.recipientSignature,
          authorizedSignature: settings.authorizedSignature,
        }
      : null,
  };
}

export function buildChallanTemplateData(challan: ChallanSource, settings: CompanySource): ChallanTemplateData {
  const snapshot = getFinalSnapshot(challan) ?? buildChallanSnapshot(challan, settings);
  const company = snapshot.company;

  return {
    companyName: company?.companyName ?? settings.companyName,
    companySubtitle: company?.companySubtitle ?? settings.companySubtitle,
    companyAddress: company?.address ?? settings.address,
    recipientSignature: company?.recipientSignature ?? settings.recipientSignature,
    authorizedSignature: company?.authorizedSignature ?? settings.authorizedSignature,
    challanNumber: snapshot.challanNumber ?? null,
    date: formatChallanDate(snapshot.date),
    customerName: snapshot.customerName ?? "",
    customerAddress: snapshot.customerAddress ?? "",
    phone: snapshot.phone ?? null,
    items: (snapshot.items ?? []).map((item) => ({
      description: item.description ?? "",
      quantity: item.quantity ?? "0",
      unit: item.unit || "pcs",
    })),
  };
}
