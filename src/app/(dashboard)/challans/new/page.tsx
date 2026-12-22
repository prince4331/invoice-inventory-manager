import { ChallanForm } from "@/components/challans/ChallanForm";
import { getNextChallanNumber } from "@/lib/actions/challan-actions";
import { prisma } from "@/lib/prisma";

export default async function NewChallanPage() {
  const [nextNumber, customers] = await Promise.all([
    getNextChallanNumber(),
    prisma.customer.findMany({
      select: { id: true, name: true, address: true, phone: true },
      orderBy: [{ name: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  return <ChallanForm mode="create" defaultChallanNumber={nextNumber} customers={customers} />;
}
