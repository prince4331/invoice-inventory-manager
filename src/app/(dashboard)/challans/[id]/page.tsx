import { notFound } from "next/navigation";
import { ChallanA4Template } from "@/components/challans/ChallanA4Template";
import { ChallanPreviewToolbar } from "@/components/challans/ChallanPreviewToolbar";
import { buildChallanTemplateData } from "@/lib/challan-render-data";
import { prisma } from "@/lib/prisma";
import "@/styles/a4-print.css";

interface ChallanPreviewPageProps {
  params: Promise<{ id: string }>;
}

export default async function ChallanPreviewPage({ params }: ChallanPreviewPageProps) {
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
    <div>
      <ChallanPreviewToolbar challanId={id} status={challan.status} />

      <div className="preview-outer-wrapper w-full max-w-full overflow-x-auto overflow-y-visible bg-slate-200 py-4 px-2 sm:py-6 sm:px-4 print:p-0 print:bg-white">
        <div className="min-w-[210mm] w-[210mm] mx-auto shadow-2xl print:shadow-none">
          <ChallanA4Template {...templateData} />
        </div>
      </div>
    </div>
  );
}
