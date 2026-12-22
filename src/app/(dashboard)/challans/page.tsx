import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChallanRowActions } from "@/components/challans/ChallanRowActions";

const statusColors: Record<string, string> = {
  DRAFT: "bg-amber-100 text-amber-800 border-amber-200",
  FINALIZED: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export default async function ChallansPage() {
  const challans = await prisma.challan.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { items: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Challans</h1>
        <Link href="/challans/new">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="w-4 h-4 mr-2" />
            Create Challan
          </Button>
        </Link>
      </div>

      {challans.length === 0 ? (
        <Card className="shadow-sm border-dashed border-slate-200">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <ClipboardList className="w-6 h-6 text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-900">No challans found</h3>
            <p className="text-slate-500 mt-1 mb-4 max-w-sm text-center">
              Create a delivery note for goods without prices or totals.
            </p>
            <Link href="/challans/new">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="w-4 h-4 mr-2" />
                Create Challan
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
                    <TableHead>Challan #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {challans.map((challan) => (
                    <TableRow key={challan.id} className="hover:bg-slate-50/50">
                      <TableCell className="font-medium">
                        <Link href={`/challans/${challan.id}`} className="text-blue-600 hover:underline">
                          #{challan.challanNumber ?? "—"}
                        </Link>
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {challan.date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-slate-900">{challan.customerName}</div>
                        {challan.customerAddress && (
                          <div className="text-xs text-slate-400 truncate max-w-[220px]">{challan.customerAddress}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-600">{challan.phone || "—"}</TableCell>
                      <TableCell className="text-slate-600">{challan._count.items}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusColors[challan.status]}>
                          {challan.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <ChallanRowActions
                          challanId={challan.id}
                          status={challan.status}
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
