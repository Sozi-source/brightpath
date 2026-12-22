export default function ProjectsLoading() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] p-2.5 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-3 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-5 w-36 rounded-md bg-slate-200" />
          <div className="h-5 w-16 rounded-md bg-slate-200" />
        </div>
        <div className="h-6 w-40 rounded-lg bg-slate-200" />
        <div className="flex gap-2">
          <div className="h-10 flex-1 rounded-lg border border-slate-200 bg-white" />
          <div className="h-10 w-24 rounded-lg border border-slate-200 bg-white sm:w-44" />
        </div>
        <div className="flex gap-1.5 overflow-hidden">
          <div className="h-7 w-16 rounded-lg bg-slate-200" />
          <div className="h-7 w-28 rounded-lg bg-slate-200/80" />
          <div className="h-7 w-32 rounded-lg bg-slate-200/80" />
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="h-[76px] w-full bg-slate-200/80 sm:h-[104px]" />
              <div className="space-y-2 p-2.5 sm:p-3">
                <div className="h-4 w-20 rounded bg-slate-200" />
                <div className="h-8 w-full rounded-lg bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
