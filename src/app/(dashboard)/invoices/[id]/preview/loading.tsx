export default function InvoicePreviewLoading() {
  return (
    <div>
      {/* Toolbar skeleton */}
      <div className="flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>

      {/* A4 preview area */}
      <div className="w-full bg-slate-200 py-6 px-4">
        <div className="mx-auto shadow-2xl" style={{ width: "210mm", minHeight: "297mm" }}>
          <div className="bg-white p-8 space-y-6">
            {/* Header area */}
            <div className="flex justify-between">
              <div className="space-y-2">
                <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-52 animate-pulse rounded bg-slate-200" />
              </div>
              <div className="space-y-2 text-right">
                <div className="ml-auto h-8 w-32 animate-pulse rounded bg-slate-200" />
                <div className="ml-auto h-4 w-24 animate-pulse rounded bg-slate-200" />
              </div>
            </div>

            {/* Divider */}
            <div className="h-px bg-slate-200" />

            {/* Bill To */}
            <div className="space-y-2">
              <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-52 animate-pulse rounded bg-slate-200" />
            </div>

            {/* Table */}
            <div className="space-y-0">
              <div className="flex gap-4 bg-slate-100 px-4 py-3 rounded-t">
                <div className="h-3 w-6 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-32 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
              </div>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex gap-4 border-b border-slate-100 px-4 py-3">
                  <div className="h-4 w-4 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
                  <div className="ml-auto h-4 w-20 animate-pulse rounded bg-slate-200" />
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-64 space-y-2">
                <div className="flex justify-between">
                  <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                </div>
                <div className="flex justify-between">
                  <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
                </div>
                <div className="h-px bg-slate-200" />
                <div className="flex justify-between">
                  <div className="h-5 w-16 animate-pulse rounded bg-slate-200" />
                  <div className="h-5 w-24 animate-pulse rounded bg-slate-200" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
