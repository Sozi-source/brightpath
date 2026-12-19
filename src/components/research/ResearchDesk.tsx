"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, FileText, Loader2, Search, ShieldCheck, UploadCloud, XCircle } from "lucide-react";
import type { ResearchSource } from "@/types/database";
import { formatResearchSourceStatus, sourceScopeLabel } from "@/lib/researchSources";
import {
  askResearchDeskAction,
  deleteResearchSourceAction,
  reviewResearchSourceAction,
  uploadResearchSourceAction,
  type ResearchActionResult,
  type ResearchCitation,
} from "@/app/research/actions";

interface ResearchDeskProps {
  workspaceId?: string;
  sources: ResearchSource[];
  role: string;
  userId?: string;
  title?: string;
  allowGlobalUpload?: boolean;
}

function statusClass(status: ResearchSource["status"]) {
  return status === "verified"
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : status === "rejected"
    ? "border-rose-200 bg-rose-50 text-rose-700"
    : "border-amber-200 bg-amber-50 text-amber-800";
}

function messageFrom(result: ResearchActionResult) {
  return result.success ? result.message || "Saved." : result.error;
}

export function ResearchDesk({ workspaceId, sources, role, userId, title = "Research Desk", allowGlobalUpload = false }: ResearchDeskProps) {
  const [busy, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [citations, setCitations] = useState<ResearchCitation[]>([]);
  const [question, setQuestion] = useState("");
  const [scope, setScope] = useState<"workspace" | "global">(allowGlobalUpload ? "global" : "workspace");

  function run(action: () => Promise<ResearchActionResult>, onSuccess?: (result: ResearchActionResult) => void) {
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      setMessage(messageFrom(result));
      onSuccess?.(result);
    });
  }

  function submitUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (workspaceId) form.set("workspaceId", workspaceId);
    form.set("scope", scope);
    run(() => uploadResearchSourceAction(form));
    event.currentTarget.reset();
  }

  function askQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData();
    form.set("workspaceId", workspaceId || "");
    form.set("question", question);
    form.set("aiProvider", "gemini");
    run(() => askResearchDeskAction(form), (result) => {
      if (result.success) {
        setAnswer(result.answer || "");
        setCitations(result.citations || []);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex h-1.5 w-full" aria-hidden="true"><div className="w-[60%] bg-blue-600" /><div className="w-[40%] bg-amber-400" /></div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">Evidence workspace</p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-1 text-xs text-slate-500">Ask questions from approved PDF evidence.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-semibold text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Grounded answers
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Ask your sources</h2>
              <p className="text-[11px] text-slate-500">Answers use uploaded, searchable text only.</p>
            </div>
            <Search className="h-4 w-4 text-indigo-700" />
          </div>
          <form onSubmit={askQuestion} className="space-y-2">
            <textarea value={question} onChange={(event) => setQuestion(event.target.value)} required maxLength={1000} rows={4} placeholder="What evidence supports the prevalence, causes, or recommended method?" className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
            <button type="submit" disabled={busy || !workspaceId} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />} Ask Research Desk
            </button>
          </form>

          {answer && (
            <div className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">Supported answer</div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">{answer}</p>
              {citations.some((citation) => citation.status !== "verified") && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                  Some evidence is still awaiting supervisor verification. Confirm it against the original PDF before final submission.
                </div>
              )}
              {citations.length > 0 && (
                <div className="mt-3 space-y-2 border-t border-indigo-100 pt-3">
                  {citations.map((citation, index) => (
                    <div key={`${citation.sourceId}-${index}`} className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] text-slate-700">
                      <div className="font-semibold text-slate-900">[{index + 1}] {citation.title}</div>
                      <div className="mt-0.5 text-slate-500">{citation.fileName}{citation.pageNumber ? ` · page ${citation.pageNumber}` : " · page not available"}</div>
                      <div className="mt-1">{citation.excerpt}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <UploadCloud className="h-4 w-4 text-indigo-700" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Add PDF source</h2>
              <p className="text-[11px] text-slate-500">Student limit 8 MB · Faculty limit 20 MB.</p>
            </div>
          </div>
          <form onSubmit={submitUpload} className="space-y-3">
            {allowGlobalUpload && (
              <label className="block text-xs font-semibold text-slate-700">Library scope
                <select value={scope} onChange={(event) => setScope(event.target.value as "workspace" | "global")} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-normal text-slate-900">
                  <option value="global">Institution library</option>
                  <option value="workspace">Workspace source</option>
                </select>
              </label>
            )}
            <label className="block text-xs font-semibold text-slate-700">Source title
              <input name="title" maxLength={180} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900" placeholder="e.g. KDHS 2022 Key Indicators" />
            </label>
            <input name="file" type="file" accept="application/pdf,.pdf" required className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-700" />
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />} Upload source
            </button>
          </form>
        </section>
      </div>

      {message && <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs">{message}</div>}

      <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Source library</h2>
            <p className="text-[11px] text-slate-500">{sources.length} source{sources.length === 1 ? "" : "s"} available</p>
          </div>
          <FileText className="h-4 w-4 text-slate-400" />
        </div>
        <div className="divide-y divide-slate-100">
          {sources.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500">No sources uploaded yet.</div>
          ) : sources.map((source) => (
            <div key={source.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-xs font-semibold text-slate-900">{source.title}</span>
                  <span className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${statusClass(source.status)}`}>{formatResearchSourceStatus(source.status)}</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{sourceScopeLabel(source.scope)}</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500">{source.file_name} · {Math.ceil(Number(source.size_bytes) / 1024 / 1024 * 10) / 10} MB · {source.extraction_status === "ready" ? "Searchable" : source.extraction_status === "failed" ? "Extraction failed" : "Extracting"}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <a href={`/api/research/sources/${source.id}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50">Open PDF</a>
                {(role === "admin" || role === "supervisor") && source.status === "pending_review" && (
                  <>
                    <button type="button" disabled={busy} onClick={() => { const form = new FormData(); form.set("sourceId", source.id); form.set("decision", "approve"); run(() => reviewResearchSourceAction(form)); }} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Verify</button>
                    <button type="button" disabled={busy} onClick={() => { const form = new FormData(); form.set("sourceId", source.id); form.set("decision", "reject"); run(() => reviewResearchSourceAction(form)); }} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"><XCircle className="h-3.5 w-3.5" /> Reject</button>
                  </>
                )}
                {(role === "admin" || source.uploaded_by === userId) && (
                  <button type="button" disabled={busy} onClick={() => { const form = new FormData(); form.set("sourceId", source.id); run(() => deleteResearchSourceAction(form)); }} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Remove ${source.title}`}><XCircle className="h-3.5 w-3.5" /></button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
