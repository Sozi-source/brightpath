export default function ProjectReadLoading() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#f4f7fb]">
      <div className="flex h-1 w-full shrink-0" aria-hidden="true">
        <div className="w-[60%] bg-blue-600" />
        <div className="w-[40%] bg-amber-400" />
      </div>

      <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200/80" />
          <div className="h-5 w-48 sm:w-72 animate-pulse rounded bg-slate-200/80" />
        </div>
        <div className="h-7 w-24 animate-pulse rounded-lg bg-slate-200/80" />
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside className="hidden w-52 shrink-0 border-r border-slate-200 bg-[#eef2f6] shadow-[2px_0_10px_-4px_rgba(15,23,42,0.08)] p-2.5 md:block space-y-1.5">
          <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-8 w-full animate-pulse rounded-lg bg-slate-200/75" />
          ))}
        </aside>

        <main className="flex-1 overflow-hidden bg-white p-5 sm:p-10">
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-200/80" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-slate-200/90" />
            <div className="h-28 w-full animate-pulse rounded-xl bg-slate-100" />
            <div className="space-y-2.5 pt-2">
              <div className="h-4 w-full animate-pulse rounded bg-slate-200/70" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-slate-200/70" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200/70" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
