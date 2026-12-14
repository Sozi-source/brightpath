"use client";

import Link from "next/link";
import { login } from "@/app/(auth)/actions";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { ArrowRight, AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";

interface LoginFormProps {
  error?: string;
  message?: string;
  redirectUrl?: string;
}

export function LoginForm({ error, message, redirectUrl }: LoginFormProps) {
  return (
    <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex h-1.5 w-full"><div className="h-full w-3/5 bg-[#092B68]" /><div className="h-full w-2/5 bg-[#F5A000]" /></div>
      <div className="space-y-3.5 p-5 sm:p-6">
        <div className="text-center">
          <div className="mx-auto inline-flex rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-[#092B68]">One account for every learner</div>
          <h1 className="mt-2.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Welcome back</h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">Sign in with your email and password.</p>
        </div>
        {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white p-2.5 text-xs font-semibold text-rose-800 shadow-2xs"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" /><span>{error}</span></div>}
        {message && <div role="status" className="flex items-start gap-2 rounded-lg border border-slate-200 border-l-4 border-l-emerald-700 bg-white p-2.5 text-xs font-semibold text-emerald-800 shadow-2xs"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" /><span>{message}</span></div>}
        <GoogleSignInButton redirectUrl={redirectUrl} />
        <div className="relative flex items-center">
          <div className="grow border-t border-slate-200" />
          <span className="mx-3 shrink text-[11px] font-medium uppercase tracking-wider text-slate-400">or</span>
          <div className="grow border-t border-slate-200" />
        </div>
        <form action={login} className="space-y-3">
          {redirectUrl && <input type="hidden" name="redirect" value={redirectUrl} />}
          <div><label htmlFor="email" className="mb-1 block text-xs font-semibold text-slate-700">Email</label><input id="email" name="email" type="email" autoComplete="email" required className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#092B68] focus:outline-none focus:ring-2 focus:ring-[#092B68]/15" /></div>
          <div><label htmlFor="password" className="mb-1 block text-xs font-semibold text-slate-700">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#092B68] focus:outline-none focus:ring-2 focus:ring-[#092B68]/15" /></div>
          <button type="submit" className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#092B68] py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#07204f]">Sign in <ArrowRight className="h-4 w-4" /></button>
        </form>
        <p className="text-center text-[11px] text-slate-500">
          By continuing, you agree to our{" "}
          <Link href="/terms" className="font-semibold text-slate-700 hover:text-[#087f8c] underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="font-semibold text-slate-700 hover:text-[#087f8c] underline">
            Privacy Policy
          </Link>
          .
        </p>
        <div className="border-t border-slate-100 pt-3 text-center text-xs text-slate-600"><span>New here?</span><div className="mt-1 flex items-center justify-center gap-3 font-semibold"><Link href="/signup" className="text-[#092B68] hover:underline">Create student account</Link><span className="text-slate-300">|</span><Link href="/signup/faculty" className="text-slate-700 hover:text-[#092B68] hover:underline">Apply as trainer</Link></div></div>
      </div>
      <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50 px-6 py-2 text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-[#092B68]" /><span>Secure email sign-in</span></div>
    </div>
  );
}
