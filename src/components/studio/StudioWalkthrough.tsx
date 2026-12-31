"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleHelp,
  FileDown,
  Pause,
  Play,
  Plus,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";

const WALKTHROUGH_STEPS = [
  {
    key: "setup",
    number: "01",
    label: "Create",
    title: "Pick a template or upload a draft",
    caption: "Start a Business Plan, Research Project, or import Word.",
  },
  {
    key: "write",
    number: "02",
    label: "Write",
    title: "Answer prompts & polish as you write",
    caption: "Build chapter sections with live grammar & AI Polish.",
  },
  {
    key: "export",
    number: "03",
    label: "Export",
    title: "Submit for review & download Word (.docx)",
    caption: "Track chapter progress and export a KNEC-ready file.",
  },
] as const;

const STEP_DURATION_MS = 4800;

function subscribeReducedMotion(onStoreChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function StepVisual({ stepIndex }: { stepIndex: number }) {
  if (stepIndex === 0) {
    return (
      <div
        key="step-0"
        className="bp-walkthrough-stage grid gap-2.5 sm:grid-cols-3"
      >
        <div className="rounded-lg border-2 border-indigo-500 bg-indigo-50/60 p-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              Recommended
            </span>
            <span className="bp-walkthrough-float flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-white">
              <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 text-xs font-semibold text-slate-900">Business Plan</p>
          <p className="mt-0.5 text-[11px] text-slate-600">KNEC Ch. 1–5 + Financials</p>
          <div className="mt-2.5 flex flex-wrap gap-1">
            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 ring-1 ring-indigo-200">
              1-Click Presets
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <span className="inline-block rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-700">
            Guided
          </span>
          <p className="mt-2.5 text-xs font-semibold text-slate-900">Research Project</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Ch. 1–5 + APA Citations</p>
          <div className="mt-2.5 h-1.5 w-16 rounded-full bg-slate-100" />
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
            <UploadCloud className="h-2.5 w-2.5" aria-hidden="true" />
            .docx
          </span>
          <p className="mt-2.5 text-xs font-semibold text-slate-900">Upload Draft</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Import &amp; refine chapters</p>
          <div className="mt-2.5 h-1.5 w-14 rounded-full bg-slate-100" />
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    return (
      <div
        key="step-1"
        className="bp-walkthrough-stage grid gap-2.5 sm:grid-cols-[1.25fr_1fr]"
      >
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <span className="text-[11px] font-semibold text-slate-800">1.3 Form of Ownership</span>
            <span className="bp-walkthrough-float inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-semibold text-slate-950">
              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
              Polish Draft
            </span>
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-slate-700">
            The enterprise operates as a{" "}
            <span className="rounded bg-emerald-50 px-1 font-medium text-emerald-800 underline decoration-emerald-500/70 decoration-wavy underline-offset-2">
              sole proprietorship
            </span>{" "}
            funded by owner equity in Eldoret.
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-700">
            <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Grammar checked locally</span>
          </div>
        </div>

        <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/40 p-3">
          <div className="flex items-center justify-between text-[10px] font-medium text-indigo-700">
            <span>Question 1 of 3</span>
            <span className="font-mono">Guide</span>
          </div>
          <p className="mt-1.5 text-[11px] font-medium text-slate-800">
            Who owns the business and contributes capital?
          </p>
          <div className="mt-2.5 inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[10.5px] font-medium text-white">
            <Plus className="h-3 w-3" aria-hidden="true" />
            Add to Draft
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      key="step-2"
      className="bp-walkthrough-stage flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center"
    >
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Completed
          </span>
          <span className="font-mono text-[11px] font-medium text-emerald-700">100% ready</span>
        </div>
        <p className="text-xs font-semibold text-slate-900">
          Chapters 1–5 + Financial Schedules
        </p>
        <div className="h-1.5 w-44 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-full rounded-full bg-emerald-600" />
        </div>
      </div>

      <div className="flex items-center gap-2 self-start sm:self-center">
        <span className="bp-walkthrough-float inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-2xs">
          <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
          Export .docx
        </span>
      </div>
    </div>
  );
}

interface StudioWalkthroughProps {
  compact?: boolean;
  onStartAction?: () => void;
}

export function StudioWalkthrough({ compact = false, onStartAction }: StudioWalkthroughProps) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [manualPause, setManualPause] = useState<boolean | null>(null);
  const isPaused = manualPause ?? prefersReducedMotion;

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % WALKTHROUGH_STEPS.length);
    }, STEP_DURATION_MS);
    return () => window.clearInterval(id);
  }, [isPaused, stepIndex]);

  const activeStep = WALKTHROUGH_STEPS[stepIndex];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex h-1 w-full" aria-hidden="true">
        <div className="w-[60%] bg-blue-600" />
        <div className="w-[40%] bg-amber-400" />
      </div>

      <div className={compact ? "p-4 sm:p-5" : "p-4 sm:p-6"}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
              How Studio works
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {activeStep.number} / 03
            </span>
          </div>

          <button
            type="button"
            onClick={() => setManualPause(!isPaused)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
          >
            {isPaused ? (
              <>
                <Play className="h-3 w-3" aria-hidden="true" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="h-3 w-3" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>

        {/* Stepper Pills */}
        <div className="mt-3 grid grid-cols-3 gap-1.5" role="tablist" aria-label="Studio workflow steps">
          {WALKTHROUGH_STEPS.map((step, idx) => {
            const active = idx === stepIndex;
            return (
              <button
                key={step.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStepIndex(idx)}
                className={`relative overflow-hidden rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? "border-indigo-300 bg-indigo-50/70 text-slate-900"
                    : "border-slate-200 bg-slate-50/50 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      active ? "text-indigo-600" : "text-slate-400"
                    }`}
                  >
                    {step.number}
                  </span>
                  <span className="truncate text-[11.5px] font-medium">{step.label}</span>
                </div>
                {active && !isPaused && (
                  <span
                    key={`timer-${stepIndex}`}
                    className="bp-walkthrough-timer absolute inset-x-0 bottom-0 h-0.5 bg-indigo-600"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Animated Stage */}
        <div className="mt-3 rounded-xl border border-slate-200/80 bg-[#f4f7fb] p-3 sm:p-4">
          <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xs sm:text-[13px] font-semibold tracking-tight text-slate-900">
              {activeStep.title}
            </p>
            <p className="text-[11px] text-slate-600">{activeStep.caption}</p>
          </div>

          <StepVisual stepIndex={stepIndex} />
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
          <Link
            href="/studio/new"
            onClick={onStartAction}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white shadow-2xs hover:bg-indigo-700 transition-colors"
          >
            <span>Start Business Plan</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function StudioWalkthroughDialogButton() {
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openKey, setOpenKey] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if ("closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const openModal = () => {
    setOpenKey((k) => k + 1);
    dialogRef.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <CircleHelp className="h-3.5 w-3.5 text-indigo-600" strokeWidth={1.75} aria-hidden="true" />
        <span>How it works</span>
      </button>

      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby={headingId}
        className="m-auto w-[min(94vw,680px)] rounded-xl border border-slate-200 bg-white p-0 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
          <h1 id={headingId} className="text-sm font-semibold tracking-tight text-slate-900">
            Studio Walkthrough
          </h1>
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            aria-label="Close walkthrough"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3 sm:p-4">
          <StudioWalkthrough
            key={openKey}
            compact
            onStartAction={() => dialogRef.current?.close()}
          />
        </div>
      </dialog>
    </>
  );
}
