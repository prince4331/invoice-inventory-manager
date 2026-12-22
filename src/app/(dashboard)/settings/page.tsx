import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { StockSettingsForm } from "@/components/settings/StockSettingsForm";
import { AccountSettingsForm } from "@/components/settings/AccountSettingsForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Building2, Boxes, Users, Shield } from "lucide-react";
import { format } from "date-fns";
import SearchBox from "@/components/ui/SearchBox";

function serializeStockSettings(stockSettings: Awaited<ReturnType<typeof prisma.stockSettings.findUnique>>) {
  if (!stockSettings) return null;

  return {
    defaultLowStockThreshold: stockSettings.defaultLowStockThreshold.toString(),
    autoDeductionEnabled: stockSettings.autoDeductionEnabled,
    decimalPrecision: stockSettings.decimalPrecision,
    defaultUnit: stockSettings.defaultUnit,
  };
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const session = await getServerSession(authOptions);

  let settings = await prisma.companySettings.findUnique({ where: { id: 1 } });

  if (!settings) {
    settings = await prisma.companySettings.create({
      data: {
        companyName: "Demo Trading Co.",
        companySubtitle: "International Recruiting Agency",
        address: "123 Business Avenue, City",
      }
    });
  }
  const stockSettings = await prisma.stockSettings.upsert({ where: { id: 1 }, update: {}, create: {} });
  const serializedStockSettings = serializeStockSettings(stockSettings);

  const customerWhere = q
    ? { name: { contains: q, mode: "insensitive" as const } }
    : {};

  const customers = await prisma.customer.findMany({
    where: customerWhere,
    include: {
      _count: { select: { invoices: true } },
      invoices: {
        take: 1,
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-2">Manage your account, company profile, stock settings, and customer directory.</p>
      </div>

      <Card className="shadow-sm border-slate-200">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
          <CardTitle className="text-lg font-medium text-slate-800 flex items-center">
            <Shield className="w-5 h-5 mr-2 text-amber-600" />
            Account Settings
          </CardTitle>
          <CardDescription>
            Manage your profile and change your password.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <AccountSettingsForm user={{ name: session?.user?.name || "", email: session?.user?.email || "" }} />
        </CardContent>
      </Card>

      <Card className="shadow-sm border-slate-200">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
          <CardTitle className="text-lg font-medium text-slate-800 flex items-center">
            <Building2 className="w-5 h-5 mr-2 text-blue-600" />
            Company Profile & Defaults
          </CardTitle>
          <CardDescription>
            These details will appear on all future invoices. Existing finalized invoices will not be affected.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <SettingsForm initialData={settings} />
        </CardContent>
      </Card>

      <Card className="shadow-sm border-slate-200">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
          <CardTitle className="text-lg font-medium text-slate-800 flex items-center">
            <Boxes className="w-5 h-5 mr-2 text-emerald-600" />
            Stock Settings
          </CardTitle>
          <CardDescription>
            Configure inventory thresholds, automatic invoice/challan deductions, precision, and default units.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {serializedStockSettings && <StockSettingsForm initialData={serializedStockSettings} />}
        </CardContent>
      </Card>

      <Card className="shadow-sm border-slate-200">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 flex flex-row items-center justify-between pb-4">
          <div>
            <CardTitle className="text-lg font-medium text-slate-800 flex items-center">
              <Users className="w-5 h-5 mr-2 text-violet-600" />
              Customer Directory
            </CardTitle>
            <CardDescription>
              All customers are automatically added when invoices are finalized.
            </CardDescription>
          </div>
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
