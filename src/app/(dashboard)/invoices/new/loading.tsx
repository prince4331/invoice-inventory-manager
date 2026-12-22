export default function NewInvoiceLoading() {
  return <FormSkeleton />;
}

function FormSkeleton() {
  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="h-9 w-48 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-10 w-28 animate-pulse rounded-lg bg-slate-200" />
      </div>

      {/* Form card */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <div className="h-5 w-36 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="space-y-5 p-6">
          {/* Row 1 */}
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100" />
              </div>
            ))}
          </div>

          {/* Row 2 */}
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100" />
              </div>
            ))}
          </div>

          {/* Row 3 */}
          <div className="space-y-2">
            <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100" />
          </div>

          {/* Items table */}
          <div className="space-y-3">
            <div className="h-5 w-20 animate-pulse rounded bg-slate-200" />
            <div className="rounded-lg border border-slate-200">
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                <div className="flex gap-4">
                  <div className="h-3 w-6 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-12 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-12 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                </div>
              </div>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="border-b border-slate-50 px-4 py-3">
                  <div className="flex items-center gap-4">
                    <div className="h-4 w-4 animate-pulse rounded bg-slate-200" />
                    <div className="h-8 flex-1 animate-pulse rounded bg-slate-100" />
                    <div className="h-8 w-20 animate-pulse rounded bg-slate-100" />
                    <div className="h-8 w-20 animate-pulse rounded bg-slate-100" />
                    <div className="h-8 w-20 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
            <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-200" />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <div className="h-4 w-12 animate-pulse rounded bg-slate-200" />
            <div className="h-20 w-full animate-pulse rounded-lg bg-slate-100" />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <div className="h-10 w-20 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-10 w-32 animate-pulse rounded-lg bg-slate-200" />
          </div>
        </div>
      </div>
    </div>
  );
}
