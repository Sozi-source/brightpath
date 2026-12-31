"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import {
  grantBulkStudentCreditsAction,
  grantStudentCreditsAction,
  type AdminCreditActionState,
} from "@/app/admin/actions";

const INITIAL_STATE: AdminCreditActionState = { status: "idle" };

export function AdminStudentCreditForm({
  userId,
  currentWalletKes,
  currentBonusPolishes,
}: {
  userId: string;
  currentWalletKes: number;
  currentBonusPolishes: number;
}) {
  const [state, formAction, isPending] = useActionState(
    grantStudentCreditsAction,
    INITIAL_STATE
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 divide-x divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-slate-50/70">
        <div className="px-3 py-2">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
            Wallet
          </p>
          <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
            KES {currentWalletKes.toLocaleString()}
          </p>
        </div>
        <div className="px-3 py-2">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
            Bonus Polishes
          </p>
          <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
            {currentBonusPolishes}
          </p>
        </div>
      </div>

      <form action={formAction} className="space-y-2.5">
        <input type="hidden" name="userId" value={userId} />
        <div className="grid grid-cols-2 gap-2.5">
          <label className="text-[11px] font-semibold text-slate-700">
            Wallet (+/- KES)
            <input
              name="walletDeltaKes"
              type="number"
              step="1"
              defaultValue={0}
              className="mt-1 h-8 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900"
            />
          </label>
          <label className="text-[11px] font-semibold text-slate-700">
            AI Polishes (+/-)
            <input
              name="polishDelta"
              type="number"
              step="1"
              defaultValue={0}
              className="mt-1 h-8 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900"
            />
          </label>
        </div>
        <label className="block text-[11px] font-semibold text-slate-700">
          Reason
          <input
            name="reason"
            type="text"
            required
            maxLength={180}
            placeholder="e.g. Support compensation / Merit reward"
            className="mt-1 h-8 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 placeholder:text-slate-400"
          />
        </label>
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {isPending ? "Applying..." : "Apply credits"}
          </button>
          {state.status === "done" && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              {state.message}
            </span>
          )}
          {state.status === "error" && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {state.message}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

export function AdminBulkCreditForm({
  institutions,
}: {
  institutions: { id: string; name: string; code: string | null }[];
}) {
  const [scope, setScope] = useState<"institution" | "all_existing">(
    institutions.length > 0 ? "institution" : "all_existing"
  );
  const [state, formAction, isPending] = useActionState(
    grantBulkStudentCreditsAction,
    INITIAL_STATE
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-slate-700">
          Target group
          <select
            name="targetScope"
            value={scope}
            onChange={(e) =>
              setScope(e.target.value === "institution" ? "institution" : "all_existing")
            }
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900"
          >
            {institutions.length > 0 && (
              <option value="institution">Specific class / institution</option>
            )}
            <option value="all_existing">All existing students</option>
          </select>
        </label>

        {scope === "institution" && institutions.length > 0 ? (
          <label className="text-xs font-semibold text-slate-700">
            Class / Institution
            <select
              name="institutionId"
              required
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900"
            >
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                  {inst.code ? ` (${inst.code})` : ""}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="flex items-end">
            <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              Applies only to unarchived existing student accounts.
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-semibold text-slate-700">
          AI Polishes (+ per student)
          <input
            name="polishCredits"
            type="number"
            min={0}
            max={200}
            step={1}
            defaultValue={10}
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 font-mono text-xs font-normal text-slate-900"
          />
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Wallet credit (+ KES)
          <input
            name="walletKes"
            type="number"
            min={0}
            max={500}
            step={1}
            defaultValue={0}
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 font-mono text-xs font-normal text-slate-900"
          />
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Campaign reason
          <input
            name="reason"
            type="text"
            required
            maxLength={180}
            placeholder="e.g. Exam week bonus"
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 placeholder:text-slate-400"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
        >
          {isPending ? "Granting..." : "Grant free credits"}
        </button>
        {state.status === "done" && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {state.message}
          </span>
        )}
        {state.status === "error" && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
