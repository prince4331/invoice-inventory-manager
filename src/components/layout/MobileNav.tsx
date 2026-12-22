"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Menu, X, LayoutDashboard, FileText, Settings, LogOut, ClipboardList, BookOpen, Boxes } from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/challans", label: "Challans", icon: ClipboardList },
  { href: "/ledger", label: "Ledger", icon: BookOpen },
  { href: "/stock", label: "Stock", icon: Boxes },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close drawer on route change
  useEffect(() => {
    if (prevPathnameRef.current !== pathname && open) {
      setOpen(false);
    }
    prevPathnameRef.current = pathname;
  }, [pathname, open]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {mounted &&
        open &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex md:hidden" role="dialog" aria-modal="true">
            {/* Overlay */}
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in-0 duration-200"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />

            {/* Drawer */}
            <div className="relative w-64 sm:w-72 bg-white flex flex-col h-[100svh] shadow-2xl animate-in slide-in-from-left duration-300 border-r border-slate-200">
              {/* Header */}
              <div className="h-12 sm:h-14 flex items-center justify-between px-3 sm:px-4 border-b border-slate-200 bg-white shrink-0">
                <Link href="/" className="flex items-center gap-2 min-w-0">
                  <img src="/branding/logo.png" alt="Logo" className="w-7 sm:w-8 h-7 sm:h-8 object-contain flex-shrink-0" />
                  <span className="font-bold text-xs sm:text-sm text-slate-800 tracking-tight truncate">Invoices</span>
                </Link>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0 ml-2"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation */}
              <nav className="flex-1 overflow-y-auto px-3 sm:px-4 py-3 sm:py-4 space-y-2 bg-white">
                {navItems.map((item) => {
                  const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 sm:py-3.5 rounded-lg transition-all duration-150 min-w-0 ${
                        isActive
                          ? "bg-blue-50 text-blue-700 shadow-sm"
                          : "text-slate-700 hover:text-blue-700 hover:bg-blue-50/80"
                      }`}
                    >
                      <item.icon className={`w-5 sm:w-6 h-5 sm:h-6 flex-shrink-0 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                      <span className="font-medium text-sm sm:text-base truncate">{item.label}</span>
                    </Link>
                  );
                })}

                {/* Footer Items - Now Part of Scrollable Nav */}
                <div className="pt-3 sm:pt-4 mt-3 sm:mt-4 border-t border-slate-200 space-y-2">
                  <Link
                    href="/settings"
                    aria-current={pathname === "/settings" ? "page" : undefined}
                    className={`flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 sm:py-3.5 rounded-lg transition-all duration-150 min-w-0 ${
                      pathname === "/settings"
                        ? "bg-blue-50 text-blue-700 shadow-sm"
                        : "text-slate-700 hover:text-blue-700 hover:bg-blue-50/80"
                    }`}
                  >
                    <Settings className={`w-5 sm:w-6 h-5 sm:h-6 flex-shrink-0 ${pathname === "/settings" ? "text-blue-600" : "text-slate-400"}`} />
                    <span className="font-medium text-sm sm:text-base truncate">Settings</span>
                  </Link>
                  <button
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="flex w-full items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 sm:py-3.5 rounded-lg text-red-600 hover:bg-red-50 transition-all duration-150 min-w-0"
                  >
                    <LogOut className="w-5 sm:w-6 h-5 sm:h-6 flex-shrink-0" />
                    <span className="font-medium text-sm sm:text-base truncate">Sign Out</span>
                  </button>
                </div>
              </nav>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
