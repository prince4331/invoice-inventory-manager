import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Calculator, CreditCard, ReceiptText } from "lucide-react";
import { getLedgerDetailData, normalizeLedgerFilters } from "@/lib/ledger-queries";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LedgerEntryForm } from "@/components/ledger/LedgerEntryForm";
import { LedgerEntryActions } from "@/components/ledger/LedgerEntryActions";
import { LedgerExportPrintActions } from "@/components/ledger/LedgerExportPrintActions";
import { LedgerFilters } from "@/components/ledger/LedgerFilters";
import { formatCurrency } from "@/lib/utils-invoice";

type LedgerPageProps = {
  params: Promise<{ customerId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function formatDate(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function badgeClass(type: string) {
  return type === "DEBIT"
    ? "border-blue-200 bg-blue-50 text-blue-700"
    : "border-emerald-200 bg-emerald-50 text-emerald-700";
}

const ledgerCellClass = "border border-slate-200 px-3 py-2.5 align-top text-sm";
const ledgerHeadClass = "border border-slate-200 bg-blue-700 px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-white";
const ledgerTextClipClass = "block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap";
const ledgerMoneyClass = "block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-right font-semibold tabular-nums";

function pageHref(baseParams: Record<string, string | string[] | undefined>, page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(baseParams)) {
    if (key === "page" || !value) continue;
    if (Array.isArray(value)) value.forEach((item) => params.append(key, item));
    else params.set(key, value);
  }
  params.set("page", String(page));
  return `?${params.toString()}`;
}

export default async function CustomerLedgerPage({ params, searchParams }: LedgerPageProps) {
  const { customerId } = await params;
  const rawSearchParams = await searchParams;
  const filters = normalizeLedgerFilters(rawSearchParams);
  const data = await getLedgerDetailData(customerId, filters);

  if (!data) return notFound();

  const customers = await prisma.customer.findMany({
    where: { id: customerId },
    select: { id: true, name: true, address: true },
  });

  const start = data.totalCount === 0 ? 0 : (filters.page - 1) * 50 + 1;
  const end = Math.min(filters.page * 50, data.totalCount);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <Link href="/ledger" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Ledger
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{data.customer.name}</h1>
            <p className="mt-1 text-slate-500">{data.customer.address || "No customer address saved"}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <LedgerEntryForm customers={customers} fixedCustomerId={customerId} fixedCustomerName={data.customer.name} triggerLabel="Add Entry" />
          <LedgerExportPrintActions customerId={customerId} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Current Balance</CardTitle>
            <Calculator className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-slate-900">{formatCurrency(data.ledger?.currentBalance || "0")}</div></CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Filtered Debit</CardTitle>
            <ReceiptText className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-slate-900">{formatCurrency(data.totalDebit)}</div></CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Filtered Credit</CardTitle>
            <CreditCard className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-slate-900">{formatCurrency(data.totalCredit)}</div></CardContent>
        </Card>
      </div>

      <LedgerFilters />

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 bg-slate-50/60">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <CardTitle className="flex items-center text-lg text-slate-800">
              <BookOpen className="mr-2 h-5 w-5 text-blue-600" />
              Ledger Statement
            </CardTitle>
            <div className="text-sm text-slate-500">Showing {start}-{end} of {data.totalCount} entries</div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Mobile card layout */}
          <div className="md:hidden divide-y divide-slate-200">
            {data.entries.length === 0 ? (
              <div className="py-10 text-center text-slate-500">No ledger entries match the selected filters.</div>
            ) : (
              data.entries.map((entry, index) => (
                <div key={entry.id} className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">#{(filters.page - 1) * 50 + index + 1}</span>
                    <span className="text-xs text-slate-500">{formatDate(entry.date)}</span>
                  </div>
                  <div className="font-medium text-slate-900">{entry.referenceNo || "-"}</div>
                  <div className="text-sm text-slate-700">{entry.description}</div>
                  <div className="flex flex-wrap gap-1">
                    <Badge variant="outline" className={badgeClass(entry.type)}>{entry.type}</Badge>
                    <Badge variant="outline">{entry.sourceType}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex gap-4">
                      {!entry.debitAmount.isZero() && <span className="text-blue-700">Dr: {formatCurrency(entry.debitAmount)}</span>}
                      {!entry.creditAmount.isZero() && <span className="text-emerald-700">Cr: {formatCurrency(entry.creditAmount)}</span>}
                    </div>
                    <span className="font-semibold text-slate-900">Bal: {formatCurrency(entry.runningBalance)}</span>
                  </div>
                  <div className="flex justify-end">
                    <LedgerEntryActions
                      customerId={customerId}
                      customerName={data.customer.name}
                      entry={{
                        id: entry.id,
                        date: entry.date.toISOString().slice(0, 10),
                        type: entry.type,
                        sourceType: entry.sourceType,
                        sourceId: entry.sourceId,
                        referenceNo: entry.referenceNo || "",
                        description: entry.description,
                        amount: entry.type === "DEBIT" ? entry.debitAmount.toString() : entry.creditAmount.toString(),
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop table layout */}
          <div className="hidden md:block overflow-x-auto bg-white">
            <table className="w-full min-w-[900px] table-fixed border-collapse text-sm">
              <colgroup>
                <col className="w-[62px]" />
                <col className="w-[132px]" />
                <col className="w-[170px]" />
                <col className="w-[360px]" />
                <col className="w-[126px]" />
                <col className="w-[150px]" />
                <col className="w-[150px]" />
                <col className="w-[170px]" />
                <col className="w-[100px]" />
              </colgroup>
              <thead className="sticky top-0 z-10">
                <tr>
                  <th colSpan={9} className="border border-slate-200 bg-white px-3 py-3 text-center text-lg font-bold text-slate-900">
                    {data.customer.name}
                  </th>
                </tr>
                <tr>
                  <th className={ledgerHeadClass}>SL No</th>
                  <th className={ledgerHeadClass}>Date</th>
                  <th className={ledgerHeadClass}>Payee / Bill No</th>
                  <th className={ledgerHeadClass}>Description</th>
                  <th className={ledgerHeadClass}>Source</th>
                  <th className={ledgerHeadClass}>Debit</th>
                  <th className={ledgerHeadClass}>Credit</th>
                  <th className={ledgerHeadClass}>Balance</th>
                  <th className={ledgerHeadClass}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.entries.length === 0 ? (
                  <tr><td colSpan={9} className="border border-slate-200 py-10 text-center text-slate-500">No ledger entries match the selected filters.</td></tr>
                ) : (
                  data.entries.map((entry, index) => (
                    <tr key={entry.id} className="hover:bg-blue-50/40">
                      <td className={`${ledgerCellClass} text-center text-slate-700`}>{(filters.page - 1) * 50 + index + 1}</td>
                      <td className={`${ledgerCellClass} text-slate-700`} title={formatDate(entry.date)}>
                        <span className={ledgerTextClipClass}>{formatDate(entry.date)}</span>
                      </td>
                      <td className={`${ledgerCellClass} font-medium text-slate-900`} title={entry.referenceNo || "-"}>
                        <span className={ledgerTextClipClass}>{entry.referenceNo || "-"}</span>
                      </td>
                      <td className={`${ledgerCellClass} text-slate-800`} title={entry.description}>
                        <span className="block min-w-0 break-words leading-5">{entry.description}</span>
                      </td>
                      <td className={ledgerCellClass}>
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="outline" className={badgeClass(entry.type)}>{entry.type}</Badge>
                          <Badge variant="outline">{entry.sourceType}</Badge>
                        </div>
                      </td>
                      <td className={ledgerCellClass} title={entry.debitAmount.isZero() ? "-" : formatCurrency(entry.debitAmount)}>
                        <span className={ledgerMoneyClass}>{entry.debitAmount.isZero() ? "-" : formatCurrency(entry.debitAmount)}</span>
                      </td>
                      <td className={ledgerCellClass} title={entry.creditAmount.isZero() ? "-" : formatCurrency(entry.creditAmount)}>
                        <span className={ledgerMoneyClass}>{entry.creditAmount.isZero() ? "-" : formatCurrency(entry.creditAmount)}</span>
                      </td>
                      <td className={ledgerCellClass} title={formatCurrency(entry.runningBalance)}>
                        <span className={ledgerMoneyClass}>{formatCurrency(entry.runningBalance)}</span>
                      </td>
                      <td className={`${ledgerCellClass} text-right`}>
                        <LedgerEntryActions
                          customerId={customerId}
                          customerName={data.customer.name}
                          entry={{
                            id: entry.id,
                            date: entry.date.toISOString().slice(0, 10),
                            type: entry.type,
                            sourceType: entry.sourceType,
                            sourceId: entry.sourceId,
                            referenceNo: entry.referenceNo || "",
                            description: entry.description,
                            amount: entry.type === "DEBIT" ? entry.debitAmount.toString() : entry.creditAmount.toString(),
                          }}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 border-x border-b border-slate-200 bg-slate-50 p-4 text-sm md:grid-cols-3">
            <div className="rounded-lg border border-slate-300 bg-white p-3">
              <div className="text-slate-500">Total Debit</div>
              <div className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(data.totalDebit)}</div>
            </div>
            <div className="rounded-lg border border-slate-300 bg-white p-3">
              <div className="text-slate-500">Total Credit</div>
              <div className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(data.totalCredit)}</div>
            </div>
            <div className="rounded-lg border border-slate-300 bg-white p-3">
              <div className="text-slate-500">Final Balance</div>
              <div className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(data.finalBalance)}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {data.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Link href={pageHref(rawSearchParams, Math.max(1, filters.page - 1))}>
            <Button variant="outline" disabled={filters.page <= 1}>Previous</Button>
          </Link>
          <span className="text-sm text-slate-500">Page {filters.page} of {data.totalPages}</span>
          <Link href={pageHref(rawSearchParams, Math.min(data.totalPages, filters.page + 1))}>
            <Button variant="outline" disabled={filters.page >= data.totalPages}>Next</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
