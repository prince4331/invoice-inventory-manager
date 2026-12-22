import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLedgerDetailData, normalizeLedgerFilters } from "@/lib/ledger-queries";
import { formatCurrency } from "@/lib/utils-invoice";
import { LedgerPrintToolbar } from "@/components/ledger/LedgerPrintToolbar";

type PrintLedgerPageProps = {
  params: Promise<{ customerId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function formatDate(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }).replace(/\//g, ".");
}

export default async function PrintLedgerPage({ params, searchParams }: PrintLedgerPageProps) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const { customerId } = await params;
  const filters = normalizeLedgerFilters(await searchParams);
  const data = await getLedgerDetailData(customerId, filters, { paginate: false });
  if (!data) return notFound();

  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });
  const blankRows = Array.from({ length: Math.max(0, 15 - data.entries.length) });

  return (
    <div className="ledger-print-root" style={{ minHeight: "100vh", background: "#fff", color: "#111", fontFamily: "Arial, sans-serif" }}>
      <style>{`
        .ledger-print-root { padding: 20px; }
        .ledger-toolbar { display: flex; justify-content: center; gap: 12px; padding: 10px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; margin: -24px -24px 20px; }
        .ledger-toolbar button { border: 1px solid #cbd5e1; background: white; border-radius: 6px; padding: 8px 16px; cursor: pointer; }
        .ledger-sheet { max-width: 1120px; margin: 0 auto; }
        .ledger-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; font-size: 11px; margin-bottom: 8px; }
        .ledger-table { width: 100%; border-collapse: collapse; table-layout: fixed; border: 2px solid #111; font-size: 10.5px; line-height: 1.15; }
        .ledger-table th, .ledger-table td { border: 2px solid #111; padding: 3px 4px; vertical-align: top; overflow: hidden; }
        .ledger-table .title-row th { background: #fff; color: #000; font-size: 18px; font-weight: 800; text-align: center; padding: 4px; }
        .ledger-table .header-row th { background: #1f5b92; color: #fff; text-align: center; font-size: 12px; font-weight: 800; }
        .ledger-table .sl { text-align: center; }
        .ledger-table .text-cell { overflow-wrap: anywhere; word-break: break-word; }
        .ledger-table .clip-cell { white-space: nowrap; text-overflow: ellipsis; }
        .ledger-table .money { text-align: right; white-space: nowrap; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
        .ledger-table .blank-row td { height: 19px; }
        .ledger-table tfoot td { font-weight: 700; background: #fff; }
        @media print {
          @page { size: A4 landscape; margin: 8mm; }
          html, body { width: auto !important; height: auto !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; }
          .ledger-toolbar { display: none !important; }
          .ledger-print-root { padding: 0 !important; }
          .ledger-sheet { max-width: none; }
          .ledger-table { page-break-inside: auto; }
          .ledger-table tr { page-break-inside: avoid; page-break-after: auto; }
          .ledger-table thead { display: table-header-group; }
          .ledger-table tfoot { display: table-footer-group; }
        }
      `}</style>
      <LedgerPrintToolbar />
      <div className="ledger-sheet">
        <div className="ledger-meta">
          <div><strong>Company:</strong> {settings?.companyName || "Demo Trading Co."}</div>
          <div><strong>Generated:</strong> {formatDate(new Date())}</div>
          <div><strong>Address:</strong> {data.customer.address || "N/A"}</div>
          <div><strong>Current Balance:</strong> {formatCurrency(data.ledger?.currentBalance || "0")}</div>
        </div>
        <table className="ledger-table">
          <colgroup>
            <col style={{ width: "6%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "16%" }} />
            <col style={{ width: "35%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "10%" }} />
            <col style={{ width: "11%" }} />
          </colgroup>
          <thead>
            <tr className="title-row">
              <th colSpan={7}>{data.customer.name}</th>
            </tr>
            <tr className="header-row">
              <th>Sl No</th>
              <th>Date</th>
              <th>Payee / Bill No.</th>
              <th>Description</th>
              <th>Debit</th>
              <th>Credit</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {data.entries.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: "center", padding: "24px" }}>No ledger entries found.</td></tr>
            ) : (
              data.entries.map((entry, index) => (
                <tr key={entry.id}>
                  <td className="sl">{index + 1}</td>
                  <td className="clip-cell">{formatDate(entry.date)}</td>
                  <td className="clip-cell">{entry.referenceNo || "-"}</td>
                  <td className="text-cell">{entry.description}</td>
                  <td className="money">{entry.debitAmount.isZero() ? "-" : formatCurrency(entry.debitAmount)}</td>
                  <td className="money">{entry.creditAmount.isZero() ? "-" : formatCurrency(entry.creditAmount)}</td>
                  <td className="money">{formatCurrency(entry.runningBalance)}</td>
                </tr>
              ))
            )}
            {blankRows.map((_, index) => (
              <tr key={`blank-${index}`} className="blank-row">
                <td className="sl">{data.entries.length + index + 1}</td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} style={{ textAlign: "center" }}>Total Amount</td>
              <td className="money">{formatCurrency(data.totalDebit)}</td>
              <td className="money">{formatCurrency(data.totalCredit)}</td>
              <td className="money">{formatCurrency(data.finalBalance)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
