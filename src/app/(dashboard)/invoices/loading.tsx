export default function InvoicesLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="h-9 w-36 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-10 w-40 animate-pulse rounded-lg bg-slate-200" />
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="h-10 w-full max-w-sm animate-pulse rounded-lg bg-slate-200" />
        <div className="h-10 w-32 animate-pulse rounded-lg bg-slate-200" />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                {["Invoice #", "Date", "Customer", "Items", "Total", "Balance", "Status"].map(
                  (h) => (
                    <th key={h} className="px-4 py-3">
                      <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                    </th>
                  )
                )}
                <th className="w-12 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-slate-50">
                  <td className="px-4 py-3">
                    <div className="h-4 w-14 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="space-y-1">
                      <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                      <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-6 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="ml-auto h-4 w-16 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="ml-auto h-4 w-16 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-5 w-16 animate-pulse rounded-full bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-6 w-6 animate-pulse rounded bg-slate-200" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
