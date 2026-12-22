export default function InvoiceDetailLoading() {
  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-9 w-40 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-6 w-20 animate-pulse rounded-full bg-slate-200" />
          </div>
          <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="h-10 w-36 animate-pulse rounded-lg bg-slate-200" />
      </div>

      {/* Two info cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 px-5 py-4">
              <div className="h-5 w-28 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, j) => (
                <div key={j} className="flex justify-between">
                  <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Items Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="h-5 w-16 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                {["Sl.", "Description", "Qty", "Price", "Amount"].map((h) => (
                  <th key={h} className="px-4 py-3">
                    <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="border-b border-slate-50">
                  <td className="px-4 py-3">
                    <div className="mx-auto h-4 w-4 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="ml-auto h-4 w-16 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="ml-auto h-4 w-16 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="ml-auto h-4 w-20 animate-pulse rounded bg-slate-200" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <div className="h-5 w-36 animate-pulse rounded bg-slate-200" />
          </div>
          <div className="p-5">
            <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
            <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-slate-200" />
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
          </div>
          <div className="space-y-3 p-5">
            <div className="flex justify-between">
              <div className="h-5 w-12 animate-pulse rounded bg-slate-200" />
              <div className="h-5 w-20 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="h-px bg-slate-100" />
            <div className="flex justify-between">
              <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="h-px bg-slate-100" />
            <div className="flex justify-between">
              <div className="h-5 w-16 animate-pulse rounded bg-slate-200" />
              <div className="h-5 w-20 animate-pulse rounded bg-slate-200" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
