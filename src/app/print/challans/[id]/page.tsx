import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ChallanA4Template } from "@/components/challans/ChallanA4Template";
import { PrintPageHeader } from "@/components/invoices/PrintPageHeader";
import { authOptions } from "@/lib/auth";
import { buildChallanTemplateData } from "@/lib/challan-render-data";
import { prisma } from "@/lib/prisma";

interface PrintChallanPageProps {
  params: Promise<{ id: string }>;
}

export default async function PrintChallanPage({ params }: PrintChallanPageProps) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const { id } = await params;

  const challan = await prisma.challan.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!challan) return notFound();

  const settings = await prisma.companySettings.findUnique({ where: { id: 1 } });
  if (!settings) return notFound();

  const templateData = buildChallanTemplateData(challan, settings);

  return (
    <div style={{ background: "white", minHeight: "100vh" }}>
      <PrintPageHeader />
      <ChallanA4Template {...templateData} />
    </div>
  );
}
