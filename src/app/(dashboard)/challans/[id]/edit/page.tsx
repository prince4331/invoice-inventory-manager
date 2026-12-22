import { notFound, redirect } from "next/navigation";
import { ChallanForm } from "@/components/challans/ChallanForm";
import { getNextChallanNumber } from "@/lib/actions/challan-actions";
import { prisma } from "@/lib/prisma";

interface EditChallanPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditChallanPage({ params }: EditChallanPageProps) {
  const { id } = await params;

  const challan = await prisma.challan.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!challan) return notFound();

  if (challan.status !== "DRAFT") {
    redirect(`/challans/${id}`);
  }

  const [nextNumber, customers] = await Promise.all([
    getNextChallanNumber(),
    prisma.customer.findMany({
      select: { id: true, name: true, address: true, phone: true },
      orderBy: [{ name: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const initialData = {
    challanNumber: challan.challanNumber ?? nextNumber,
    date: challan.date.toISOString().split("T")[0],
    customerName: challan.customerName,
    customerAddress: challan.customerAddress,
    phone: challan.phone || "",
    customerId: challan.customerId ?? undefined,
    items: challan.items.map((item) => ({
      id: item.id,
      description: item.description,
      quantity: item.quantity.toString(),
      unit: item.unit || "pcs",
    })),
  };

  return (
    <ChallanForm
      mode="edit"
      challanId={id}
      defaultChallanNumber={nextNumber}
      customers={customers}
      initialData={initialData}
    />
  );
}
