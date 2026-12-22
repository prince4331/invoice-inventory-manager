import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatQuantity, numberToWords, toDecimal } from "@/lib/utils-invoice";
import { InvoiceActions } from "@/components/invoices/InvoiceActions";

interface InvoiceDetailPageProps {
  params: Promise<{ id: string }>;
}

const statusColors: Record<string, string> = {
  DRAFT: "bg-amber-100 text-amber-800 border-amber-200",
  FINALIZED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  VOIDED: "bg-red-100 text-red-800 border-red-200",
};

export default async function InvoiceDetailPage({ params }: InvoiceDetailPageProps) {
  const { id } = await params;

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!invoice) return notFound();

  const totalAmount = invoice.totalAmount;
  const advanceAmount = invoice.advanceAmount;
  const balanceAmount = invoice.balanceAmount;

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Invoice #{invoice.invoiceNumber ?? "—"}
            </h1>
            <Badge variant="outline" className={statusColors[invoice.status]}>
              {invoice.status}
            </Badge>
          </div>
          <p className="text-slate-500">
            Created on {invoice.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <InvoiceActions invoice={{ id: invoice.id, status: invoice.status, pdfPath: invoice.pdfPath }} />
      </div>

      {/* Invoice Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm border-slate-200">
          <CardHeader><CardTitle className="text-base">Invoice Details</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Invoice No.</span>
              <span className="font-medium">{invoice.invoiceNumber ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date</span>
              <span className="font-medium">{invoice.date.toLocaleDateString("en-GB")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Status</span>
              <Badge variant="outline" className={statusColors[invoice.status]}>{invoice.status}</Badge>
            </div>
            {invoice.finalizedAt && (
              <div className="flex justify-between">
                <span className="text-slate-500">Finalized</span>
                <span className="font-medium">{invoice.finalizedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span>
              </div>
            )}
            {invoice.pdfPath && (
              <div className="flex justify-between">
                <span className="text-slate-500">PDF</span>
                <span className="font-medium text-emerald-600">âœ“ Generated</span>
              </div>
            )}
            {invoice.voidedAt && (
              <div className="flex justify-between">
                <span className="text-slate-500">Voided</span>
                <span className="font-medium text-red-600">{invoice.voidedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span>
              </div>
            )}
            {invoice.voidReason && (
              <div className="flex justify-between">
                <span className="text-slate-500">Void Reason</span>
                <span className="font-medium text-red-600 text-right max-w-[60%]">{invoice.voidReason}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200">
          <CardHeader><CardTitle className="text-base">Customer</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Name</span>
              <span className="font-medium">{invoice.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Address</span>
              <span className="font-medium text-right max-w-[60%]">{invoice.customerAddress || "—"}</span>
            </div>            <div className="flex justify-between">
              <span className="text-slate-500">Phone</span>
              <span className="font-medium text-right max-w-[60%]">{invoice.phone || "—"}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Items Table */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader><CardTitle className="text-base">Items</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">Sl.</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.items.map((item, idx) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium text-slate-500">{idx + 1}</TableCell>
                  <TableCell>{item.description}</TableCell>
                  <TableCell className="text-right">{`${formatQuantity(item.quantity)} ${item.unit || "pcs"}`}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.price)}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(item.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm border-slate-200">
          <CardHeader><CardTitle className="text-base">Amount in Words</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm italic text-slate-600">{numberToWords(totalAmount)}</p>
            {invoice.notes && (
              <>
                <Separator className="my-3" />
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Notes</p>
                  <p className="text-sm text-slate-600">{invoice.notes}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200">
          <CardHeader><CardTitle className="text-base">Payment Summary</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-lg">
              <span className="text-slate-600">Total</span>
              <span className="font-bold">{formatCurrency(totalAmount)}</span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-slate-600">Advance</span>
              <span className="font-medium">{formatCurrency(advanceAmount)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-lg">
              <span className="text-slate-600">Balance</span>
              <span className={`font-bold ${toDecimal(balanceAmount).isNegative() ? "text-red-600" : "text-emerald-600"}`}>
                {formatCurrency(balanceAmount)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
