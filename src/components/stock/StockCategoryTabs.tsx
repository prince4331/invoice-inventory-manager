"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { createStockCategory, deleteStockCategory, updateStockCategory } from "@/lib/actions/stock-actions";
import { toast } from "@/components/ui/use-toast";

export type StockCategoryTab = { id: string; name: string; slug: string };

export function StockCategoryTabs({ categories, activeSlug }: { categories: StockCategoryTab[]; activeSlug?: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState<StockCategoryTab | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const active = activeSlug || categories[0]?.slug;

  const updateScrollState = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  };

  const scrollTabs = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = Math.max(140, Math.round(el.clientWidth * 0.6));
    el.scrollBy({ left: direction === "left" ? -amount : amount, behavior: "smooth" });
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleScroll = () => updateScrollState();
    const handleResize = () => updateScrollState();
    const rafId = requestAnimationFrame(updateScrollState);
    const ro = new ResizeObserver(handleResize);
    ro.observe(el);
    el.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      el.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, [categories.length]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setCreating(true);
  };

  const submit = async () => {
    if (!name.trim()) return;
    setBusy(true);
    setFormError(null);
    try {
      const result = editing ? await updateStockCategory(editing.id, { name }) : await createStockCategory({ name });
      setBusy(false);
      if (result.success) {
        setName("");
        setEditing(null);
        setCreating(false);
        router.refresh();
      } else {
        const errMsg = typeof result.error === "string" ? result.error : "Failed to save category";
        setFormError(errMsg);
        toast("error", errMsg);
      }
    } catch (err) {
      setBusy(false);
      toast("error", err instanceof Error ? err.message : "An unexpected error occurred. Please try again.");
    }
  };

  const remove = async (category: StockCategoryTab) => {
    setDeleteError(null);
    const result = await deleteStockCategory(category.id);
    if (result.success) router.push("/stock");
    else setDeleteError(typeof result.error === "string" ? result.error : "Failed to delete category");
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="relative">
        <div
          ref={scrollRef}
          className="flex items-center gap-0 overflow-x-auto border-b border-slate-200 bg-slate-50/80 pt-1 px-7 sm:px-1 scrollbar-thin scroll-smooth"
        >
          {categories.map((category) => (
            <div key={category.id} className="group flex shrink-0 items-center border-r border-slate-200 last:border-r-0">
              <Link
                href={`/stock?category=${category.slug}`}
                className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${active === category.slug ? "border-b-2 border-emerald-600 bg-white text-emerald-700" : "text-slate-600 hover:bg-white/70 hover:text-slate-800"}`}
              >
                {category.name}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setEditing(category);
                  setCreating(false);
                  setName(category.name);
                }}
                aria-label={`Edit ${category.name} category`}
                className="px-1 text-slate-400 hover:text-slate-900 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <AlertDialog>
                <AlertDialogTrigger
                  className="px-1 text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                  aria-label={`Delete ${category.name} category`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete category {category.name}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. Stock items in this category will not be deleted.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => remove(category)} className="bg-red-600 hover:bg-red-700 text-white">
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))}
          <button type="button" onClick={openCreate} aria-label="Add new category" className="flex shrink-0 items-center px-3 py-2 text-slate-500 hover:bg-white hover:text-slate-900">
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => scrollTabs("left")}
          disabled={!canScrollLeft}
          className="absolute left-1 top-1/2 z-10 -translate-y-1/2 rounded-full border border-slate-200 bg-white/95 p-1 text-slate-600 shadow-sm transition disabled:opacity-40 sm:hidden"
          aria-label="Scroll categories left"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => scrollTabs("right")}
          disabled={!canScrollRight}
          className="absolute right-1 top-1/2 z-10 -translate-y-1/2 rounded-full border border-slate-200 bg-white/95 p-1 text-slate-600 shadow-sm transition disabled:opacity-40 sm:hidden"
          aria-label="Scroll categories right"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {(creating || editing || name || categories.length === 0) && (
        <div className="flex flex-col gap-2 border-b border-slate-100 p-3 sm:flex-row sm:items-center">
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Category name" className="max-w-sm bg-white" autoFocus />
          <Button type="button" onClick={submit} disabled={busy || !name.trim()} className="bg-blue-600 text-white hover:bg-blue-700">
            <Save className="mr-2 h-4 w-4" /> {editing ? "Update Category" : "Add Category"}
          </Button>
          <Button type="button" variant="outline" onClick={() => { setEditing(null); setCreating(false); setName(""); setFormError(null); }}>
            <X className="mr-2 h-4 w-4" /> Cancel
          </Button>
        </div>
      )}
      {formError && (
        <div className="border-b border-slate-100 px-3 py-2 text-sm text-red-700 bg-red-50">{formError}</div>
      )}
      {deleteError && (
        <div className="border-b border-slate-100 px-3 py-2 text-sm text-red-700 bg-red-50">{deleteError}</div>
      )}
    </div>
  );
}
