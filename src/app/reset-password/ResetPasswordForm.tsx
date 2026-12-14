"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";

interface ResetPasswordFormProps {
  initialHasSession: boolean;
  initialEmail: string | null;
}

export function ResetPasswordForm({
  initialHasSession,
  initialEmail,
}: ResetPasswordFormProps) {
  const uid = useId();
  const passwordId = `${uid}-password`;
  const passwordHintId = `${uid}-password-hint`;
  const passwordErrorId = `${uid}-password-error`;
  const confirmId = `${uid}-confirm`;
  const confirmErrorId = `${uid}-confirm-error`;

  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const [hasSession, setHasSession] = useState(initialHasSession);
  const [userEmail, setUserEmail] = useState<string | null>(initialEmail);
  const [checkingLink, setCheckingLink] = useState(!initialHasSession);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordEdited, setPasswordEdited] = useState(false);
  const [confirmEdited, setConfirmEdited] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session?.user)) {
        setHasSession(true);
        setUserEmail(session?.user?.email || null);
        setCheckingLink(false);
        setLinkError(null);
      }
    });

    async function hydrateRecoverySession() {
      const search = new URLSearchParams(window.location.search);
      const code = search.get("code");
      const tokenHash = search.get("token_hash");
      const otpType = search.get("type");

      if (code) {
        window.location.replace(
          `/auth/callback?code=${encodeURIComponent(code)}&next=${encodeURIComponent("/reset-password")}`
        );
        return;
      }

      if (tokenHash && otpType) {
        window.location.replace(
          `/auth/callback?token_hash=${encodeURIComponent(tokenHash)}&type=${encodeURIComponent(otpType)}&next=${encodeURIComponent("/reset-password")}`
        );
        return;
      }

      const rawHash = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(rawHash);
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const hashError = hashParams.get("error_description") || hashParams.get("error");

      if (hashError) {
        setLinkError(hashError);
        setCheckingLink(false);
        return;
      }

      if (accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        window.history.replaceState(null, "", window.location.pathname);
        if (error || !data.user) {
          setLinkError(error?.message || "Recovery link is invalid or expired.");
          setCheckingLink(false);
          return;
        }
        setHasSession(true);
        setUserEmail(data.user.email || null);
        setCheckingLink(false);
        return;
      }

      if (initialHasSession) {
        setCheckingLink(false);
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setHasSession(true);
        setUserEmail(user.email || null);
      }
      setCheckingLink(false);
    }

    hydrateRecoverySession();

    return () => {
      subscription.unsubscribe();
    };
  }, [initialHasSession]);

  const validatePassword = (val: string) => {
    if (!val) return "Enter a new password.";
    if (val.length < 6) return "Enter at least 6 characters.";
    if (val.length > 128) return "Password must be 128 characters or fewer.";
    return null;
  };

  const validateConfirm = (conf: string, pwd: string) => {
    if (!conf) return "Confirm your new password.";
    if (conf !== pwd) return "Passwords do not match.";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const pwdErr = validatePassword(newPassword);
    const confErr = validateConfirm(confirmPassword, newPassword);
    setPasswordError(pwdErr);
    setConfirmError(confErr);

    if (pwdErr) {
      passwordRef.current?.focus();
      return;
    }
    if (confErr) {
      confirmRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setSubmitError(error.message || "Could not update password.");
        return;
      }
      setCompleted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not update password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex h-1.5 w-full">
        <div className="h-full w-3/5 bg-[#092B68]" />
        <div className="h-full w-2/5 bg-[#F5A000]" />
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        <div className="text-center">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-[#092B68]">
            <KeyRound className="h-3.5 w-3.5" />
            <span>Account Recovery</span>
          </div>
          <h1 className="mt-2.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Reset password
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            {userEmail ? `Updating credentials for ${userEmail}` : "Choose a new password for your account."}
          </p>
        </div>

        {checkingLink ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs font-medium text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin text-[#092B68]" />
            <span>Verifying recovery link...</span>
          </div>
        ) : completed ? (
          <div className="space-y-4">
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-slate-200 border-l-4 border-l-emerald-700 bg-white p-3 text-xs font-semibold text-emerald-800 shadow-2xs"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Password updated. Sign in with your new password.</span>
            </div>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#092B68] py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#07204f]"
            >
              <span>Continue to sign in</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : !hasSession ? (
          <div className="space-y-4">
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white p-3 text-xs font-semibold text-rose-800 shadow-2xs"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>
                {linkError || "Recovery link is missing, invalid, or expired. Ask an administrator for a new link."}
              </span>
            </div>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white py-2 text-sm font-semibold text-[#092B68] transition hover:bg-slate-50"
            >
              <span>Back to sign in</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white p-2.5 text-xs font-semibold text-rose-800 shadow-2xs"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor={passwordId} className="block text-xs font-semibold text-slate-700">
                New Password <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
              <p id={passwordHintId} className="text-[11px] text-slate-500">
                Minimum 6 characters
              </p>
              <div className="relative flex items-center">
                <input
                  ref={passwordRef}
                  id={passwordId}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  maxLength={128}
                  value={newPassword}
                  aria-invalid={passwordError ? "true" : "false"}
                  aria-describedby={
                    passwordError ? `${passwordHintId} ${passwordErrorId}` : passwordHintId
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewPassword(val);
                    setPasswordEdited(true);
                    if (passwordError && !validatePassword(val)) {
                      setPasswordError(null);
                    }
                    if (confirmError && val === confirmPassword) {
                      setConfirmError(null);
                    }
                  }}
                  onBlur={() => {
                    if (passwordEdited) {
                      setPasswordError(validatePassword(newPassword));
                    }
                  }}
                  className="bp-validated-input w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#092B68] focus:outline-none focus:ring-2 focus:ring-[#092B68]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passwordError && (
                <p id={passwordErrorId} className="flex items-center gap-1 text-[11px] font-medium text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Error: {passwordError}</span>
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor={confirmId} className="block text-xs font-semibold text-slate-700">
                Confirm Password <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
              <input
                ref={confirmRef}
                id={confirmId}
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={6}
                maxLength={128}
                value={confirmPassword}
                aria-invalid={confirmError ? "true" : "false"}
                aria-describedby={confirmError ? confirmErrorId : undefined}
                onChange={(e) => {
                  const val = e.target.value;
                  setConfirmPassword(val);
                  setConfirmEdited(true);
                  if (confirmError && !validateConfirm(val, newPassword)) {
                    setConfirmError(null);
                  }
                }}
                onBlur={() => {
                  if (confirmEdited) {
                    setConfirmError(validateConfirm(confirmPassword, newPassword));
                  }
                }}
                className="bp-validated-input w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#092B68] focus:outline-none focus:ring-2 focus:ring-[#092B68]/15"
              />
              {confirmError && (
                <p id={confirmErrorId} className="flex items-center gap-1 text-[11px] font-medium text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Error: {confirmError}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#092B68] py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#07204f] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Password...</span>
                </>
              ) : (
                <>
                  <span>Save New Password</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>

      <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50 px-6 py-2 text-[11px] text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 text-[#092B68]" />
        <span>Secure password recovery</span>
      </div>
    </div>
  );
}
