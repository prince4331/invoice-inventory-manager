import Link from "next/link";
import { FileText, FilePlus, BookOpen, Package, Settings } from "lucide-react";

const actions = [
  { label: "Create Invoice", href: "/invoices/new", icon: FilePlus, color: "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm hover:from-blue-700 hover:to-indigo-700" },
  { label: "Create Challan", href: "/challans/new", icon: FileText, color: "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm hover:from-emerald-700 hover:to-teal-700" },
  { label: "Ledger", href: "/ledger", icon: BookOpen, color: "bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/80 hover:bg-slate-50 hover:text-slate-900" },
  { label: "Stock", href: "/stock", icon: Package, color: "bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/80 hover:bg-slate-50 hover:text-slate-900" },
  { label: "Settings", href: "/settings", icon: Settings, color: "bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/80 hover:bg-slate-50 hover:text-slate-900" },
];

export function QuickActions() {
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <Link
          key={action.href}
          href={action.href}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-150 ${action.color}`}
        >
          <action.icon className="h-4 w-4" />
          {action.label}
        </Link>
      ))}
    </div>
  );
}
