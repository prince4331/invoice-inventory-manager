import { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  ClipboardList,
  FileText,
  LayoutDashboard,
  BookOpen,
  Boxes,
  Settings,
} from "lucide-react";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { MobileNav } from "@/components/layout/MobileNav";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/challans", label: "Challans", icon: ClipboardList },
  { href: "/ledger", label: "Ledger", icon: BookOpen },
  { href: "/stock", label: "Stock", icon: Boxes },
];

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-white border-r border-slate-200/80 shadow-sm shrink-0">
        <div className="h-16 flex items-center px-6 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-3">
            <img src="/branding/logo.png" alt="Logo" className="w-9 h-9 object-contain" />
            <span className="font-bold text-lg tracking-tight text-slate-800">Invoices</span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50/80 transition-all duration-150 group"
            >
              <item.icon className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors" />
              <span className="font-medium text-sm">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-1">
          <Link
            href="/settings"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50/80 transition-all duration-150 group"
          >
            <Settings className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors" />
            <span className="font-medium text-sm">Settings</span>
          </Link>
          <LogoutButton />
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-14 sm:h-16 bg-white/80 backdrop-blur-sm border-b border-slate-200/80 flex items-center justify-between px-3 sm:px-4 md:px-6 shrink-0 sticky top-0 z-10">
          <div className="flex items-center md:hidden">
            <MobileNav />
          </div>
          <div className="hidden md:flex flex-col text-slate-600">
            <div>
              <span className="text-sm">Welcome back,</span>
              <span className="ml-1 text-sm font-semibold text-slate-800">{session.user?.name || "Admin"}</span>
            </div>
            {session.user?.email && (
              <span className="text-xs text-slate-400">{session.user.email}</span>
            )}
          </div>
          <div className="flex items-center gap-3 ml-auto md:ml-0">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-sm font-bold shadow-sm">
              {session.user?.name?.charAt(0) || "A"}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-3 sm:p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
