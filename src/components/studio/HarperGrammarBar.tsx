"use client";

import { useEffect, useRef, useState } from "react";
import type { Lint, LocalLinter, Suggestion } from "harper.js";
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, SpellCheck, X } from "lucide-react";

const SUGGESTION_KIND_REMOVE = 1;
const SUGGESTION_KIND_INSERT_AFTER = 2;

const KENYAN_ACADEMIC_TERMS = [
  "KNEC",
  "KMTC",
  "TVET",
  "KEBS",
  "NEMA",
  "NHIF",
  "NSSF",
  "SHA",
  "KRA",
  "KES",
  "Ksh",
  "M-Pesa",
  "Nairobi",
  "Kiambu",
  "Thika",
  "Juja",
  "Eldoret",
  "Kisumu",
  "Nakuru",
  "Mombasa",
  "Machakos",
  "Nyeri",
  "Kajiado",
  "Naivasha",
  "Muranga",
  "ugali",
  "chapati",
  "mandazi",
  "posho",
  "githeri",
  "sukuma",
  "matatu",
  "chama",
  "shamba",
];

let sharedLinterPromise: Promise<LocalLinter> | null = null;
const importedWordsSet = new Set<string>();

async function getSharedHarperLinter(extraWords: string[]): Promise<LocalLinter> {
  if (!sharedLinterPromise) {
    sharedLinterPromise = (async () => {
      const { LocalLinter, createBinaryModuleFromUrl, Dialect } = await import("harper.js");
      const binary = createBinaryModuleFromUrl("/wasm/harper_wasm_slim_bg.wasm", "slim");
      const linter = new LocalLinter({ binary, dialect: Dialect.British });
      await linter.setup();
      await linter.importWords(KENYAN_ACADEMIC_TERMS);
      KENYAN_ACADEMIC_TERMS.forEach((w) => importedWordsSet.add(w.toLowerCase()));
      return linter;
    })();
  }

  const linter = await sharedLinterPromise;
  const freshWords = extraWords
    .map((w) => w.replace(/[^A-Za-z0-9'-]/g, ""))
    .filter((w) => w.length >= 3 && !importedWordsSet.has(w.toLowerCase()));
  if (freshWords.length > 0) {
    await linter.importWords(freshWords);
    freshWords.forEach((w) => importedWordsSet.add(w.toLowerCase()));
  }
  return linter;
}

interface ParsedLintItem {
  index: number;
  kind: string;
  problemText: string;
  message: string;
  suggestions: Array<{
    index: number;
    label: string;
    kind: number;
  }>;
}

interface HarperGrammarBarProps {
  text: string;
  workspaceTitle?: string;
  enabled: boolean;
  onApplyText: (nextText: string) => void;
}

export function HarperGrammarBar({
  text,
  workspaceTitle = "",
  enabled,
  onApplyText,
}: HarperGrammarBarProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [items, setItems] = useState<ParsedLintItem[]>([]);
  const [expanded, setExpanded] = useState(false);

  const liveLintsRef = useRef<Lint[]>([]);
  const liveTextRef = useRef<string>("");
  const linterRef = useRef<LocalLinter | null>(null);
  const runIdRef = useRef(0);

  const freeLiveLints = () => {
    for (const lint of liveLintsRef.current) {
      try {
        lint.free();
      } catch {
        // Ignore double-free cleanly
      }
    }
    liveLintsRef.current = [];
  };

  useEffect(() => {
    return () => {
      freeLiveLints();
    };
  }, []);

  useEffect(() => {
    if (!enabled || !text.trim()) {
      freeLiveLints();
      liveTextRef.current = "";
      return;
    }

    const currentRun = ++runIdRef.current;
    const timer = setTimeout(async () => {
      try {
        setStatus((prev) => (prev === "idle" ? "loading" : prev));
        const extraWords = workspaceTitle.split(/\s+/).filter(Boolean);
        const linter = await getSharedHarperLinter(extraWords);
        if (runIdRef.current !== currentRun) return;
        linterRef.current = linter;

        const lints = await linter.lint(text, { language: "plaintext" });
        if (runIdRef.current !== currentRun) {
          for (const l of lints) {
            try { l.free(); } catch {}
          }
          return;
        }

        freeLiveLints();
        liveLintsRef.current = lints;
        liveTextRef.current = text;

        const parsed: ParsedLintItem[] = [];
        for (let i = 0; i < lints.length; i += 1) {
          const lint = lints[i];
          const sugs: Suggestion[] = lint.suggestions();
          const parsedSugs: ParsedLintItem["suggestions"] = [];
          try {
            for (let j = 0; j < Math.min(sugs.length, 3); j += 1) {
              const s = sugs[j];
              const kind = s.kind();
              const replacement = s.get_replacement_text();
              const label =
                kind === SUGGESTION_KIND_REMOVE
                  ? "Remove"
                  : kind === SUGGESTION_KIND_INSERT_AFTER
                    ? `+ "${replacement}"`
                    : replacement || "Fix";
              parsedSugs.push({ index: j, label, kind });
            }
          } finally {
            for (const s of sugs) {
              try { s.free(); } catch {}
            }
          }

          parsed.push({
            index: i,
            kind: lint.lint_kind_pretty(),
            problemText: lint.get_problem_text(),
            message: lint.message(),
            suggestions: parsedSugs,
          });
        }

        setItems(parsed);
        setStatus("ready");
      } catch {
        if (runIdRef.current === currentRun) {
          setStatus("error");
        }
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [text, workspaceTitle, enabled]);

  if (!enabled) return null;

  const hasText = Boolean(text.trim());
  const activeItems = hasText ? items : [];
  const visibleItems = expanded ? activeItems : activeItems.slice(0, 3);

  const handleApplySuggestion = async (lintIndex: number, sugIndex: number) => {
    const linter = linterRef.current;
    const lint = liveLintsRef.current[lintIndex];
    const sourceText = liveTextRef.current;
    if (!linter || !lint || sourceText !== text) return;

    const sugs = lint.suggestions();
    const chosen = sugs[sugIndex];
    try {
      if (!chosen) return;
      const updated = await linter.applySuggestion(sourceText, lint, chosen);
      onApplyText(updated);
    } finally {
      for (const s of sugs) {
        try { s.free(); } catch {}
      }
    }
  };

  const handleIgnore = async (lintIndex: number) => {
    const linter = linterRef.current;
    const lint = liveLintsRef.current[lintIndex];
    const sourceText = liveTextRef.current;
    if (!linter || !lint || sourceText !== text) return;
    await linter.ignoreLint(sourceText, lint);
    setItems((prev) => prev.filter((item) => item.index !== lintIndex));
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <SpellCheck className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
          <span>Grammar &amp; Spelling</span>
          <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Free
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!hasText ? (
            <span className="text-[11px] text-slate-400">Type to check automatically</span>
          ) : status === "loading" ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Checking…</span>
            </span>
          ) : status === "error" ? (
            <span className="text-[11px] text-slate-400">Offline check unavailable</span>
          ) : activeItems.length === 0 ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              <span>No issues</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <span>
                {activeItems.length} {activeItems.length === 1 ? "issue" : "issues"}
              </span>
              {activeItems.length > 3 &&
                (expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />)}
            </button>
          )}
        </div>
      </div>

      {hasText && visibleItems.length > 0 && (
        <div className="space-y-1.5 pt-0.5">
          {visibleItems.map((item) => (
            <div
              key={`${item.index}-${item.problemText}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <span className="mr-1.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  {item.kind}
                </span>
                {item.problemText && (
                  <span className="mr-1.5 font-mono text-[11px] text-rose-700 line-through">
                    {item.problemText}
                  </span>
                )}
                <span className="text-[11.5px] text-slate-600">{item.message}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1 shrink-0">
                {item.suggestions.map((sug) => (
                  <button
                    key={sug.index}
                    type="button"
                    onClick={() => handleApplySuggestion(item.index, sug.index)}
                    className="rounded-md bg-indigo-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                  >
                    {sug.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleIgnore(item.index)}
                  aria-label="Ignore suggestion"
                  title="Ignore"
                  className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}

          {activeItems.length > 3 && !expanded && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="text-[11px] font-medium text-indigo-700 hover:underline cursor-pointer"
            >
              Show {activeItems.length - 3} more suggestions
            </button>
          )}
        </div>
      )}
    </div>
  );
}
