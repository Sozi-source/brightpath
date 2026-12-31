"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lint, LocalLinter, Suggestion } from "harper.js";
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";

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

/** Build code-point index -> UTF-16 offset table so spans never drift on Unicode text. */
function buildCodePointToUtf16Map(text: string): number[] {
  const map: number[] = [0];
  let utf16 = 0;
  for (const ch of text) {
    utf16 += ch.length;
    map.push(utf16);
  }
  return map;
}

function resolveUtf16Span(
  text: string,
  cpMap: number[],
  rawStart: number,
  rawEnd: number,
  problemText: string
): { start: number; end: number } | null {
  if (rawStart < 0 || rawEnd <= rawStart) return null;

  if (rawEnd < cpMap.length) {
    const cpStart = cpMap[rawStart];
    const cpEnd = cpMap[rawEnd];
    if (!problemText || text.slice(cpStart, cpEnd) === problemText) {
      return { start: cpStart, end: cpEnd };
    }
  }

  if (rawEnd <= text.length && (!problemText || text.slice(rawStart, rawEnd) === problemText)) {
    return { start: rawStart, end: rawEnd };
  }

  return null;
}

interface ParsedLintItem {
  index: number;
  start: number;
  end: number;
  kind: string;
  severity: "spelling" | "grammar" | "style";
  problemText: string;
  message: string;
  suggestions: Array<{
    index: number;
    label: string;
  }>;
}

function classifySeverity(kind: string): ParsedLintItem["severity"] {
  const lower = kind.toLowerCase();
  if (lower.includes("spelling") || lower.includes("typo")) return "spelling";
  if (lower.includes("style") || lower.includes("readability") || lower.includes("redundancy") || lower.includes("enhancement")) {
    return "style";
  }
  return "grammar";
}

interface HarperWritingSurfaceProps {
  id?: string;
  text: string;
  placeholder: string;
  ariaLabel: string;
  workspaceTitle?: string;
  enabled: boolean;
  noSelect?: boolean;
  onChangeText: (nextText: string) => void;
}

export function HarperWritingSurface({
  id = "editorTextarea",
  text,
  placeholder,
  ariaLabel,
  workspaceTitle = "",
  enabled,
  noSelect = false,
  onChangeText,
}: HarperWritingSurfaceProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [lintResult, setLintResult] = useState<{ text: string; items: ParsedLintItem[] }>({
    text: "",
    items: [],
  });
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [popoverCoords, setPopoverCoords] = useState<{ top: number; left: number; placeAbove: boolean } | null>(null);

  const frameRef = useRef<HTMLDivElement>(null);
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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

        const cpMap = buildCodePointToUtf16Map(text);
        const parsed: ParsedLintItem[] = [];
        let lastEnd = 0;

        for (let i = 0; i < lints.length; i += 1) {
          const lint = lints[i];
          const span = lint.span();
          const problemText = lint.get_problem_text();
          let resolved: { start: number; end: number } | null = null;
          try {
            resolved = resolveUtf16Span(text, cpMap, span.start, span.end, problemText);
          } finally {
            try { span.free(); } catch {}
          }
          if (!resolved || resolved.start < lastEnd) continue;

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
              parsedSugs.push({ index: j, label });
            }
          } finally {
            for (const s of sugs) {
              try { s.free(); } catch {}
            }
          }

          const kindPretty = lint.lint_kind_pretty();
          parsed.push({
            index: i,
            start: resolved.start,
            end: resolved.end,
            kind: kindPretty,
            severity: classifySeverity(kindPretty),
            problemText,
            message: lint.message(),
            suggestions: parsedSugs,
          });
          lastEnd = resolved.end;
        }

        setLintResult({ text, items: parsed });
        setStatus("ready");
      } catch {
        if (runIdRef.current === currentRun) {
          setStatus("error");
        }
      }
    }, 420);

    return () => clearTimeout(timer);
  }, [text, workspaceTitle, enabled]);

  const hasText = Boolean(text.trim());
  const isCurrentLint = lintResult.text === text;
  const activeItems = hasText && enabled && isCurrentLint ? lintResult.items : [];
  const activeLint = activeIndex !== null ? activeItems.find((i) => i.index === activeIndex) ?? null : null;

  const positionPopoverForLint = useCallback((lintIndex: number) => {
    const frame = frameRef.current;
    const mirror = mirrorRef.current;
    if (!frame || !mirror) return;

    const markEl = mirror.querySelector<HTMLElement>(`[data-lint-index="${lintIndex}"]`);
    if (!markEl) {
      setPopoverCoords(null);
      return;
    }

    const frameRect = frame.getBoundingClientRect();
    const markRect = markEl.getBoundingClientRect();
    const cardWidth = 272;

    const rawLeft = markRect.left - frameRect.left;
    const left = Math.max(8, Math.min(rawLeft, Math.max(8, frameRect.width - cardWidth - 8)));

    const spaceBelow = frameRect.bottom - markRect.bottom;
    const placeAbove = spaceBelow < 145 && markRect.top - frameRect.top > 110;
    const top = placeAbove
      ? markRect.top - frameRect.top - 8
      : markRect.bottom - frameRect.top + 6;

    setPopoverCoords({ top, left, placeAbove });
  }, []);

  useEffect(() => {
    if (activeLint) {
      positionPopoverForLint(activeLint.index);
    }
  }, [activeLint, text, positionPopoverForLint]);

  // Dismiss popover cleanly on Escape or click outside editor frame
  useEffect(() => {
    if (!activeLint) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIndex(null);
        setPopoverCoords(null);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (frameRef.current && !frameRef.current.contains(e.target as Node)) {
        setActiveIndex(null);
        setPopoverCoords(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [activeLint]);

  const handleTextareaInteraction = () => {
    const ta = textareaRef.current;
    if (!ta || activeItems.length === 0) {
      if (activeIndex !== null) {
        setActiveIndex(null);
        setPopoverCoords(null);
      }
      return;
    }

    const caret = ta.selectionStart ?? -1;
    const hit = activeItems.find((item) => caret >= item.start && caret <= item.end);
    if (hit) {
      setActiveIndex(hit.index);
      requestAnimationFrame(() => positionPopoverForLint(hit.index));
    } else if (activeIndex !== null) {
      setActiveIndex(null);
      setPopoverCoords(null);
    }
  };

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
      setActiveIndex(null);
      setPopoverCoords(null);
      onChangeText(updated);
      requestAnimationFrame(() => textareaRef.current?.focus());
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
    const remaining = lintResult.items.filter((item) => item.index !== lintIndex);
    setLintResult({ text: sourceText, items: remaining });
    if (remaining.length > 0) {
      setActiveIndex(remaining[0].index);
      requestAnimationFrame(() => positionPopoverForLint(remaining[0].index));
    } else {
      setActiveIndex(null);
      setPopoverCoords(null);
    }
  };

  const openOrCycleIssue = (direction: 1 | -1 = 1) => {
    if (activeItems.length === 0) return;
    if (activeLint === null) {
      const first = activeItems[0];
      setActiveIndex(first.index);
      requestAnimationFrame(() => positionPopoverForLint(first.index));
      return;
    }
    const pos = activeItems.findIndex((i) => i.index === activeLint.index);
    const nextPos = (pos + direction + activeItems.length) % activeItems.length;
    const nextItem = activeItems[nextPos];
    setActiveIndex(nextItem.index);
    requestAnimationFrame(() => positionPopoverForLint(nextItem.index));
  };

  // Build mirrored highlight segments aligned character-for-character with textarea
  const renderedMirrorNodes: React.ReactNode[] = [];
  if (activeItems.length === 0) {
    renderedMirrorNodes.push(text);
  } else {
    let cursor = 0;
    for (const item of activeItems) {
      if (item.start > cursor) {
        renderedMirrorNodes.push(text.slice(cursor, item.start));
      }
      const isSelected = activeLint?.index === item.index;
      const decoClass =
        item.severity === "spelling"
          ? `underline decoration-wavy decoration-rose-500 decoration-[1.75px] underline-offset-[3px] ${isSelected ? "bg-rose-200/70" : "bg-rose-100/45"}`
          : item.severity === "grammar"
            ? `underline decoration-wavy decoration-amber-500 decoration-[1.75px] underline-offset-[3px] ${isSelected ? "bg-amber-200/70" : "bg-amber-100/45"}`
            : `underline decoration-wavy decoration-indigo-500 decoration-[1.75px] underline-offset-[3px] ${isSelected ? "bg-indigo-200/65" : "bg-indigo-100/40"}`;
      renderedMirrorNodes.push(
        <mark
          key={`${item.index}-${item.start}`}
          data-lint-index={item.index}
          className={`rounded-[2px] text-transparent ${decoClass}`}
        >
          {text.slice(item.start, item.end)}
        </mark>
      );
      cursor = item.end;
    }
    if (cursor < text.length) {
      renderedMirrorNodes.push(text.slice(cursor));
    }
  }

  const activeIssuePos = activeLint
    ? activeItems.findIndex((i) => i.index === activeLint.index)
    : -1;

  return (
    <div
      ref={frameRef}
      className={`relative rounded-lg border border-slate-200 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 transition-shadow ${
        noSelect ? "select-none" : ""
      }`}
    >
      {/* Adaptive Scrollable Writing Canvas */}
      <div
        ref={scrollBoxRef}
        onScroll={() => {
          if (activeLint) positionPopoverForLint(activeLint.index);
        }}
        className="relative min-h-[160px] max-h-[62vh] overflow-y-auto rounded-lg"
      >
        <div className="grid min-h-[160px]">
          {/* Layer 1: Pixel-identical highlight backdrop */}
          <div
            ref={mirrorRef}
            aria-hidden="true"
            className="col-start-1 row-start-1 pointer-events-none px-4 pt-3.5 pb-11 text-sm leading-relaxed font-sans whitespace-pre-wrap break-words text-transparent"
          >
            {renderedMirrorNodes}
            {/* Zero-width joiner keeps trailing newlines matching textarea height */}
            {"\u200b"}
          </div>

          {/* Layer 2: Native adaptive textarea */}
          <label htmlFor={id} className="sr-only">
            {ariaLabel}
          </label>
          <textarea
            ref={textareaRef}
            id={id}
            value={text}
            spellCheck={!enabled}
            onChange={(e) => {
              setActiveIndex(null);
              setPopoverCoords(null);
              onChangeText(e.target.value);
            }}
            onClick={handleTextareaInteraction}
            onKeyUp={handleTextareaInteraction}
            placeholder={placeholder}
            className="col-start-1 row-start-1 w-full h-full bg-transparent px-4 pt-3.5 pb-11 text-sm leading-relaxed font-sans whitespace-pre-wrap break-words text-slate-900 caret-slate-900 placeholder:text-slate-400 resize-none overflow-hidden focus:outline-none"
          />
        </div>
      </div>

      {/* Inside-Editor Bottom-Right Grammarly Badge */}
      {enabled && (
        <div className="pointer-events-none absolute right-2.5 bottom-2.5 z-20 flex items-center gap-1.5">
          {!hasText ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-medium text-slate-400 shadow-xs">
              Grammar ready
            </span>
          ) : status === "loading" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-medium text-slate-500 shadow-xs">
              <Loader2 className="h-3 w-3 animate-spin text-indigo-600" />
              <span>Checking</span>
            </span>
          ) : status === "error" ? null : activeItems.length === 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-[11px] font-medium text-emerald-700 shadow-xs">
              <CheckCircle2 className="h-3 w-3" />
              <span>Clean</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => openOrCycleIssue(1)}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-rose-700 shadow-sm hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white">
                {activeItems.length}
              </span>
              <span>{activeItems.length === 1 ? "issue" : "issues"}</span>
            </button>
          )}
        </div>
      )}

      {/* Floating Fix Card Anchored Over Underlined Word */}
      {activeLint && popoverCoords && (
        <div
          role="dialog"
          aria-label="Grammar suggestion"
          style={{
            top: `${popoverCoords.top}px`,
            left: `${popoverCoords.left}px`,
            transform: popoverCoords.placeAbove ? "translateY(-100%)" : undefined,
          }}
          className="absolute z-30 w-[min(272px,calc(100%-16px))] rounded-lg border border-slate-200 bg-white p-3 shadow-lg space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
              <span
                className={`h-2 w-2 rounded-full ${
                  activeLint.severity === "spelling"
                    ? "bg-rose-500"
                    : activeLint.severity === "grammar"
                      ? "bg-amber-500"
                      : "bg-indigo-500"
                }`}
              />
              <span>{activeLint.kind}</span>
            </span>

            <div className="flex items-center gap-1">
              {activeItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => openOrCycleIssue(-1)}
                    aria-label="Previous issue"
                    className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono text-[10px] text-slate-500">
                    {activeIssuePos + 1}/{activeItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => openOrCycleIssue(1)}
                    aria-label="Next issue"
                    className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(null);
                  setPopoverCoords(null);
                }}
                aria-label="Close suggestion"
                className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-snug">{activeLint.message}</p>

          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {activeLint.suggestions.map((sug) => (
                <button
                  key={sug.index}
                  type="button"
                  onClick={() => handleApplySuggestion(activeLint.index, sug.index)}
                  className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  {sug.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleIgnore(activeLint.index)}
              className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              Ignore
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
