import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users } from "lucide-react";
import { format } from "date-fns";
import SearchBox from "@/components/ui/SearchBox";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const where = q
    ? {
        name: { contains: q, mode: "insensitive" as const },
      }
    : {};

  const customers = await prisma.customer.findMany({
    where,
    include: {
      _count: {
        select: { invoices: true },
      },
      invoices: {
        take: 1,
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Customers</h1>
          <p className="text-slate-500 mt-2">Manage your client address book.</p>
        </div>
      </div>

      <Card className="shadow-sm border-slate-200">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 flex flex-row items-center justify-between pb-4">
          <CardTitle className="text-lg font-medium text-slate-800 flex items-center">
            <Users className="w-5 h-5 mr-2 text-blue-600" />
            Customer Directory
          </CardTitle>
          <div className="ml-auto w-full max-w-sm">
            <SearchBox initialQuery={q || ""} placeholder="Search customers by name..." />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {customers.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No customers found. Customers are automatically added when you create invoices.
            </div>
          ) : (
            <>
              {/* Mobile card layout */}
              <div className="grid gap-4 md:hidden p-4">
                {customers.map((customer) => (
                  <div key={customer.id} className="p-4 bg-white rounded-md shadow-sm border border-slate-100">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-medium text-slate-900">{customer.name}</div>
                        <div className="text-sm text-slate-500 mt-1">{customer.address || "No address"}</div>
                        {customer.phone && <div className="text-sm text-slate-500">{customer.phone}</div>}
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-blue-600">{customer._count.invoices}</div>
                        <div className="text-xs text-slate-400">invoices</div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="text-xs text-slate-400">Added {format(new Date(customer.createdAt), "MMM d, yyyy")}</div>
                      <a href={`/invoices?q=${encodeURIComponent(customer.name)}`} className="text-xs text-blue-600">View invoices</a>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table layout */}
              <div className="overflow-x-auto hidden md:block">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead className="text-right">Total Invoices</TableHead>
                      <TableHead className="text-right">Recent Invoice</TableHead>
                      <TableHead className="text-right">Date Added</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map((customer) => (
                      <TableRow key={customer.id} className="hover:bg-slate-50/50 transition-colors">
                        <TableCell className="font-medium text-slate-900">{customer.name}</TableCell>
                        <TableCell className="text-slate-600 max-w-xs truncate">{customer.address || <span className="text-slate-400 italic">No address</span>}</TableCell>
                        <TableCell className="text-slate-600">{customer.phone || <span className="text-slate-400 italic">No phone</span>}</TableCell>
                        <TableCell className="text-right font-medium text-blue-600">{customer._count.invoices}</TableCell>
                        <TableCell className="text-right text-slate-600">{customer.invoices?.[0]?.createdAt ? format(new Date(customer.invoices[0].createdAt), "MMM d, yyyy") : "—"}</TableCell>
                        <TableCell className="text-right text-slate-500">{format(new Date(customer.createdAt), "MMM d, yyyy")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
