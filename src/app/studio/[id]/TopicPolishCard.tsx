import type { TopicPolishBrief } from "@/lib/studio/drafts/topicPolisher";

interface TopicPolishCardProps {
  brief: TopicPolishBrief;
}

export function TopicPolishCard({ brief }: TopicPolishCardProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="h-1 flex w-full"><div className="w-3/5 bg-blue-700" /><div className="w-2/5 bg-amber-500" /></div>
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">Approved topic brief</p>
            <h2 className="mt-1 text-base font-semibold tracking-tight text-slate-900">{brief.title}</h2>
          </div>
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">Ready for research</span>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Problem focus</p>
              <p className="mt-1 text-xs leading-5 text-slate-700">{brief.problemStatement}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">General objective</p>
              <p className="mt-1 text-xs leading-5 text-slate-700">{brief.generalObjective}</p>
            </div>
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-3 text-xs text-indigo-950">
              <p className="font-semibold">Method</p>
              <p className="mt-1 leading-5">{brief.studyDesign}</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Specific objectives</p>
              <ol className="mt-1 list-decimal space-y-1 pl-4 text-xs leading-5 text-slate-700">
                {brief.specificObjectives.map((objective) => <li key={objective}>{objective}</li>)}
              </ol>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Evidence checklist</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-xs leading-5 text-slate-700">
                {brief.evidencePlan.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>
        </div>
        <p className="border-t border-slate-100 pt-3 text-[11px] text-slate-500">Scope: {brief.scope}</p>
      </div>
    </section>
  );
}
