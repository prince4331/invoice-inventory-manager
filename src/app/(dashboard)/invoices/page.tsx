import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, FileText } from "lucide-react";
import { formatCurrency } from "@/lib/utils-invoice";
import { InvoiceFilters } from "@/components/invoices/InvoiceFilters";
import { InvoiceRowActions } from "@/components/invoices/InvoiceRowActions";
import { Prisma } from "@prisma/client";

const statusColors: Record<string, string> = {
  DRAFT: "bg-amber-100 text-amber-800 border-amber-200",
  FINALIZED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  VOIDED: "bg-red-100 text-red-800 border-red-200",
};

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;

  const where: Prisma.InvoiceWhereInput = {};
  
  if (q) {
    where.OR = [
      { customerName: { contains: q, mode: "insensitive" } },
    ];
    // If q is a number, we can also search invoiceNumber
    const num = parseInt(q);
    if (!isNaN(num)) {
      where.OR.push({ invoiceNumber: num });
    }
  }

  if (status === "DRAFT" || status === "FINALIZED" || status === "VOIDED") {
    where.status = status;
  }

  const invoices = await prisma.invoice.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { items: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Invoices</h1>
        <Link href="/invoices/new">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="w-4 h-4 mr-2" />
            Create Invoice
          </Button>
        </Link>
      </div>

      <InvoiceFilters />

      {invoices.length === 0 ? (
        <Card className="shadow-sm border-dashed border-slate-200">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <FileText className="w-6 h-6 text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-900">No invoices found</h3>
            <p className="text-slate-500 mt-1 mb-4 max-w-sm text-center">
              Try adjusting your search or filters.
            </p>
            <Link href="/invoices/new">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="w-4 h-4 mr-2" />
                Create Invoice
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="shadow-sm border-slate-200">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id} className="hover:bg-slate-50/50">
                      <TableCell className="font-medium">
                        <Link href={`/invoices/${invoice.id}/preview`} className="text-blue-600 hover:underline">
                          #{invoice.invoiceNumber ?? "—"}
                        </Link>
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {invoice.date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-slate-900">{invoice.customerName}</div>
                        {invoice.customerAddress && (
                          <div className="text-xs text-slate-400 truncate max-w-[200px]">{invoice.customerAddress}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-600">{invoice._count.items}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(invoice.totalAmount)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(invoice.balanceAmount)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusColors[invoice.status]}>{invoice.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <InvoiceRowActions 
                          invoiceId={invoice.id} 
                          status={invoice.status} 
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
