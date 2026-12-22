import Link from "next/link";
import { Prisma } from "@prisma/client";
import { ArrowUpRight, BookOpen, CreditCard, FileSpreadsheet, ReceiptText, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import SearchBox from "@/components/ui/SearchBox";
import { LedgerEntryForm } from "@/components/ledger/LedgerEntryForm";
import { formatCurrency } from "@/lib/utils-invoice";

export default async function LedgerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const customerWhere = q ? { customer: { name: { contains: q, mode: "insensitive" as const } } } : {};

  const [receivable, customersWithBalance, debitTotals, creditTotals, recentTransactions, ledgers, customers] = await Promise.all([
    prisma.ledger.aggregate({ where: { currentBalance: { gt: 0 } }, _sum: { currentBalance: true } }),
    prisma.ledger.count({ where: { currentBalance: { not: new Prisma.Decimal("0") } } }),
    prisma.ledgerEntry.aggregate({ _sum: { debitAmount: true } }),
    prisma.ledgerEntry.aggregate({ _sum: { creditAmount: true } }),
    prisma.ledgerEntry.findMany({
      take: 8,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { ledger: { include: { customer: true } } },
    }),
    prisma.ledger.findMany({
      where: customerWhere,
      orderBy: [{ currentBalance: "desc" }, { updatedAt: "desc" }],
      include: {
        customer: true,
        entries: {
          take: 1,
          orderBy: [{ date: "desc" }, { createdAt: "desc" }],
          select: { date: true, sourceType: true },
        },
      },
    }),
    prisma.customer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, address: true } }),
  ]);

  const totalDebit = debitTotals._sum.debitAmount ?? new Prisma.Decimal("0");
  const totalCredit = creditTotals._sum.creditAmount ?? new Prisma.Decimal("0");
  const totalReceivable = receivable._sum.currentBalance ?? new Prisma.Decimal("0");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Customer Ledger</h1>
          <p className="mt-2 text-slate-500">Accounting ledger overview for customer receivables, payments, and adjustments.</p>
        </div>
        <LedgerEntryForm customers={customers} triggerLabel="Add Ledger Entry" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Receivable</CardTitle>
            <ReceiptText className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-slate-900">{formatCurrency(totalReceivable)}</div></CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Customers with Balance</CardTitle>
            <Users className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-slate-900">{customersWithBalance}</div></CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Debit</CardTitle>
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-slate-900">{formatCurrency(totalDebit)}</div></CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Credit</CardTitle>
            <CreditCard className="h-4 w-4 text-slate-600" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-slate-900">{formatCurrency(totalCredit)}</div></CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-slate-50/60">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <CardTitle className="flex items-center text-lg text-slate-800">
                <BookOpen className="mr-2 h-5 w-5 text-blue-600" />
                Customer Ledger List
              </CardTitle>
              <div className="w-full max-w-sm"><SearchBox initialQuery={q || ""} placeholder="Search customer ledger..." /></div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-slate-50">
                  <TableRow>
                    <TableHead>Customer Name</TableHead>
                    <TableHead className="text-right">Current Balance</TableHead>
                    <TableHead>Last Activity</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ledgers.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="py-10 text-center text-slate-500">No customer ledgers found.</TableCell></TableRow>
                  ) : (
                    ledgers.map((ledger) => (
                      <TableRow key={ledger.id} className="hover:bg-slate-50/60">
                        <TableCell>
                          <div className="font-medium text-slate-900">{ledger.customer.name}</div>
                          {ledger.customer.address && <div className="max-w-[280px] truncate text-xs text-slate-400">{ledger.customer.address}</div>}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-slate-900">{formatCurrency(ledger.currentBalance)}</TableCell>
                        <TableCell className="text-slate-600">
                          {ledger.entries[0] ? (
                            <div className="flex items-center gap-2">
                              <span>{ledger.entries[0].date.toLocaleDateString("en-GB")}</span>
                              <Badge variant="outline">{ledger.entries[0].sourceType}</Badge>
                            </div>
                          ) : "No entries"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Link href={`/ledger/${ledger.customerId}`}>
                            <Button variant="outline" size="sm">View Ledger <ArrowUpRight className="ml-1 h-3.5 w-3.5" /></Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-slate-50/60">
            <CardTitle className="text-lg text-slate-800">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {recentTransactions.length === 0 ? (
                <div className="p-6 text-center text-slate-500">No ledger transactions yet.</div>
              ) : (
                recentTransactions.map((entry) => (
                  <Link key={entry.id} href={`/ledger/${entry.ledger.customerId}`} className="block p-4 hover:bg-slate-50">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900">{entry.ledger.customer.name}</div>
                        <div className="truncate text-sm text-slate-500">{entry.description}</div>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className={entry.type === "DEBIT" ? "border-blue-200 bg-blue-50 text-blue-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}>{entry.type}</Badge>
                        <div className="mt-1 text-sm font-semibold text-slate-900">{formatCurrency(entry.type === "DEBIT" ? entry.debitAmount : entry.creditAmount)}</div>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
