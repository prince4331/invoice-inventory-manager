import {
  calculateInvoiceSummary,
  toDecimalString,
  type DecimalInput,
} from "@/lib/utils-invoice";

export interface InvoiceSnapshotItem {
  description: string;
  quantity: string;
  unit: string;
  price: string;
  amount: string;
}

export interface InvoiceSnapshot {
  invoiceNumber: number | null;
  date: string;
  customerName: string;
  customerAddress: string | null;
  phone: string | null;
  totalAmount: string;
  advanceAmount: string;
  balanceAmount: string;
  notes: string | null;
  items: InvoiceSnapshotItem[];
  company: {
    companyName: string;
    companySubtitle: string;
    address: string;
    recipientSignature: string;
    authorizedSignature: string;
  } | null;
}

export interface InvoiceTemplateData {
  companyName: string;
  companySubtitle: string;
  companyAddress: string;
  recipientSignature: string;
  authorizedSignature: string;
  invoiceNumber: number | null;
  date: string;
  customerName: string;
  customerAddress: string | null;
  phone: string | null;
  items: InvoiceSnapshotItem[];
  totalAmount: string;
  advanceAmount: string;
  balanceAmount: string;
}

interface InvoiceSourceItem {
  description: string;
  quantity: DecimalInput;
  unit?: string | null;
  price: DecimalInput;
}

interface InvoiceSource {
  invoiceNumber: number | null;
  status: string;
  date: Date | string;
  customerName: string;
  customerAddress: string | null;
  phone?: string | null;
  advanceAmount: DecimalInput;
  totalAmount: DecimalInput;
  balanceAmount: DecimalInput;
  notes?: string | null;
  finalSnapshot?: unknown;
  items: InvoiceSourceItem[];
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

function isLockedStatus(status: string): boolean {
  return status === "FINALIZED" || status === "VOIDED";
}

function toIsoString(date: Date | string): string {
  return date instanceof Date ? date.toISOString() : new Date(date).toISOString();
}

function formatInvoiceDate(date: string): string {
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? "" : dateFormatter.format(parsedDate);
}

function getFinalSnapshot(invoice: InvoiceSource): InvoiceSnapshot | null {
  if (!isLockedStatus(invoice.status) || !invoice.finalSnapshot || typeof invoice.finalSnapshot !== "object") {
    return null;
  }

  const snapshot = invoice.finalSnapshot as Partial<InvoiceSnapshot>;
  if (!Array.isArray(snapshot.items)) {
    return null;
  }

  return snapshot as InvoiceSnapshot;
}

export function buildInvoiceSnapshot(invoice: InvoiceSource, settings: CompanySource | null): InvoiceSnapshot {
  const summary = calculateInvoiceSummary(
    invoice.items.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unit: item.unit || "pcs",
      price: item.price,
    })),
    invoice.advanceAmount
  );

  return {
    invoiceNumber: invoice.invoiceNumber ?? null,
    date: toIsoString(invoice.date),
    customerName: invoice.customerName,
    customerAddress: invoice.customerAddress,
    phone: invoice.phone ?? null,
    totalAmount: toDecimalString(summary.total),
    advanceAmount: toDecimalString(summary.advance),
    balanceAmount: toDecimalString(summary.balance),
    notes: invoice.notes ?? null,
    items: summary.items.map((item) => ({
      description: item.description,
      quantity: toDecimalString(item.quantity),
      unit: item.unit || "pcs",
      price: toDecimalString(item.price),
      amount: toDecimalString(item.amount),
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

export function buildInvoiceTemplateData(invoice: InvoiceSource, settings: CompanySource): InvoiceTemplateData {
  const snapshot = getFinalSnapshot(invoice) ?? buildInvoiceSnapshot(invoice, settings);
  const company = snapshot.company;

  return {
    companyName: company?.companyName ?? settings.companyName,
    companySubtitle: company?.companySubtitle ?? settings.companySubtitle,
    companyAddress: company?.address ?? settings.address,
    recipientSignature: company?.recipientSignature ?? settings.recipientSignature,
    authorizedSignature: company?.authorizedSignature ?? settings.authorizedSignature,
    invoiceNumber: snapshot.invoiceNumber ?? null,
    date: formatInvoiceDate(snapshot.date),
    customerName: snapshot.customerName ?? "",
    customerAddress: snapshot.customerAddress ?? null,
    phone: snapshot.phone ?? null,
    items: (snapshot.items ?? []).map((item) => ({
      description: item.description ?? "",
      quantity: item.quantity ?? "0",
      unit: item.unit || "pcs",
      price: item.price ?? "0",
      amount: item.amount ?? "0",
    })),
    totalAmount: snapshot.totalAmount ?? "0",
    advanceAmount: snapshot.advanceAmount ?? "0",
    balanceAmount: snapshot.balanceAmount ?? "0",
  };
}
