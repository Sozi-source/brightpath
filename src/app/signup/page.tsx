import Link from "next/link";
import { signup } from "@/app/(auth)/actions";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ArrowRight, ShieldCheck, AlertCircle } from "lucide-react";

interface SignupPageProps {
  searchParams: Promise<{ error?: string; redirect?: string }>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const error = params?.error;
  const redirectUrl = params?.redirect;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center overflow-y-auto bg-[#f4f7fb] px-3.5 py-6 sm:px-6 sm:py-10">
      {/* Institutional Brand Header */}
      <div className="mb-4 text-center">
        <Link href="/" className="inline-flex items-center justify-center">
          <BrandLogo size="md" />
        </Link>
      </div>

      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Two-Tone TVETHub Accent Stripe */}
        <div className="h-1.5 w-full flex">
          <div className="h-full w-3/5 bg-[#092B68]" />
          <div className="h-full w-2/5 bg-[#F5A000]" />
        </div>

        <div className="p-7 sm:p-8 space-y-6">
          <div className="text-center space-y-1">
            <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
              Create student account
            </h1>
            <p className="text-xs text-slate-500">
              Start learning with your student account
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-white border border-slate-200 border-l-4 border-l-rose-700 p-3 text-xs font-semibold text-rose-800 flex items-start gap-2 shadow-2xs"
            >
              <AlertCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <GoogleSignInButton />

          <div className="relative flex items-center py-0.5">
            <div className="grow border-t border-slate-200" />
            <span className="mx-3 shrink text-[11px] font-medium uppercase tracking-wider text-slate-400">or</span>
            <div className="grow border-t border-slate-200" />
          </div>

          <form action={signup} className="space-y-4">
            {redirectUrl && <input type="hidden" name="redirect" value={redirectUrl} />}
            <div>
              <label
                htmlFor="fullName"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Full Name
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                placeholder="Official name as per college records"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Student Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Password (minimum 6 characters)
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="classCode"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Class Studio Code <span className="font-normal text-slate-400">(Optional — Taught Students Only)</span>
              </label>
              <input
                id="classCode"
                name="classCode"
                type="text"
                placeholder="Leave blank for ready-made projects"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#092B68] hover:bg-[#07204f] text-white py-2.5 text-xs sm:text-sm font-semibold transition-colors shadow-xs cursor-pointer"
            >
              <span>Register Candidate</span>
              <ArrowRight className="h-4 w-4" />
            </button>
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

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Already have an account?</span>
            <Link href="/login" className="font-semibold text-[#092B68] hover:underline">Sign in</Link>
          </div>
          <div className="text-center text-xs text-slate-600">Are you a trainer? <Link href="/signup/faculty" className="font-semibold text-[#092B68] hover:underline">Apply for trainer access</Link></div>
        </div>

        {/* Security Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-[#092B68]" />
          <span>Encrypted Session • TVET Examination Standards Compliant</span>
        </div>
      </div>
    </main>
  );
}
