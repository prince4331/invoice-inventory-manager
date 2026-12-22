export default function LedgerLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="h-9 w-52 animate-pulse rounded-lg bg-slate-200" />
          <div className="mt-2 h-4 w-80 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="h-10 w-40 animate-pulse rounded-lg bg-slate-200" />
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
              <div className="h-5 w-5 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="mt-3 h-8 w-24 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>

      {/* Ledger List + Recent Transactions */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Ledger Table */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="h-5 w-44 animate-pulse rounded bg-slate-200" />
              <div className="h-9 w-full max-w-sm animate-pulse rounded-lg bg-slate-200" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  {["Customer Name", "Current Balance", "Last Activity", "Action"].map(
                    (h) => (
                      <th key={h} className="px-4 py-3">
                        <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-slate-50">
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                        <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="ml-auto h-4 w-20 animate-pulse rounded bg-slate-200" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                        <div className="h-5 w-14 animate-pulse rounded-full bg-slate-200" />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="ml-auto h-8 w-28 animate-pulse rounded-lg bg-slate-200" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
          </div>
          <div className="space-y-0 divide-y divide-slate-100">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                    <div className="h-3 w-36 animate-pulse rounded bg-slate-200" />
                  </div>
                  <div className="text-right space-y-1">
                    <div className="ml-auto h-5 w-14 animate-pulse rounded-full bg-slate-200" />
                    <div className="ml-auto h-4 w-16 animate-pulse rounded bg-slate-200" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
