export default function StockItemDetailLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div className="h-9 w-48 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-6 w-20 animate-pulse rounded-full bg-slate-200" />
          </div>
          <div className="mt-2 h-4 w-72 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-36 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-10 w-32 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
              <div className="h-5 w-5 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="mt-3 h-8 w-28 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-3 w-24 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Movement Timeline */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-4">
            <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr>
                  {Array.from({ length: 7 }).map((_, i) => (
                    <th key={i} className="border-b px-4 py-3">
                      <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-slate-50">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Side panels */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="px-5 py-4">
              <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="space-y-3 px-5 pb-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex justify-between">
                  <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                </div>
              ))}
              <div className="h-16 w-full animate-pulse rounded-lg bg-slate-100" />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="px-5 py-4">
              <div className="h-5 w-28 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="px-5 pb-5 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-8 animate-pulse rounded bg-slate-200" />
                </div>
                <div className="h-2 w-full animate-pulse rounded-full bg-slate-100" />
              </div>
              <div className="h-16 w-full animate-pulse rounded-lg bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
