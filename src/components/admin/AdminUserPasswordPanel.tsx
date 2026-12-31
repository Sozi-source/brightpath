"use client";

import { useActionState, useId, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  Mail,
  Wand2,
} from "lucide-react";
import {
  adminGeneratePasswordResetLink,
  adminResetUserPassword,
  adminSendPasswordResetEmail,
  type AdminPasswordActionResult,
} from "@/app/admin/actions";

interface AdminUserPasswordPanelProps {
  userId: string;
  userEmail?: string | null;
  autoFocusPassword?: boolean;
  onSuccess?: () => void;
}

const PASSWORD_CHARSETS = {
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  lower: "abcdefghijkmnopqrstuvwxyz",
  digits: "23456789",
  symbols: "!@#$%&*?",
};

function generateTemporaryPassword(length = 12): string {
  const allChars =
    PASSWORD_CHARSETS.upper +
    PASSWORD_CHARSETS.lower +
    PASSWORD_CHARSETS.digits +
    PASSWORD_CHARSETS.symbols;
  const pick = (pool: string) => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return pool[buf[0] % pool.length];
  };
  const chars = [
    pick(PASSWORD_CHARSETS.upper),
    pick(PASSWORD_CHARSETS.lower),
    pick(PASSWORD_CHARSETS.digits),
    pick(PASSWORD_CHARSETS.symbols),
  ];
  while (chars.length < length) {
    chars.push(pick(allChars));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function AdminUserPasswordPanel({
  userId,
  userEmail,
  autoFocusPassword = false,
  onSuccess,
}: AdminUserPasswordPanelProps) {
  const uid = useId();
  const formHeadingId = `${uid}-heading`;
  const passwordId = `${uid}-new-password`;
  const passwordErrorId = `${uid}-new-password-error`;
  const confirmId = `${uid}-confirm-password`;
  const confirmErrorId = `${uid}-confirm-password-error`;

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const confirmInputRef = useRef<HTMLInputElement>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [passwordEdited, setPasswordEdited] = useState(false);
  const [confirmEdited, setConfirmEdited] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<"direct" | "link" | "email" | null>(null);

  const [directState, directFormAction, directPending] = useActionState<
    AdminPasswordActionResult | null,
    FormData
  >(async (prevState, formData) => {
    setLastAction("direct");
    const result = await adminResetUserPassword(prevState, formData);
    if (result.ok) {
      onSuccess?.();
    }
    return result;
  }, null);

  const [linkState, linkFormAction, linkPending] = useActionState<
    AdminPasswordActionResult | null,
    FormData
  >(async (prevState, formData) => {
    setLastAction("link");
    return adminGeneratePasswordResetLink(prevState, formData);
  }, null);

  const [emailState, emailFormAction, emailPending] = useActionState<
    AdminPasswordActionResult | null,
    FormData
  >(async (prevState, formData) => {
    setLastAction("email");
    return adminSendPasswordResetEmail(prevState, formData);
  }, null);

  const validatePasswordValue = (value: string): string | null => {
    if (!value) return "Enter a new password.";
    if (value.length < 6) return "Enter at least 6 characters.";
    if (value.length > 128) return "Password must be 128 characters or fewer.";
    return null;
  };

  const validateConfirmValue = (confirmVal: string, passwordVal: string): string | null => {
    if (!confirmVal) return "Confirm the new password.";
    if (confirmVal !== passwordVal) return "Passwords do not match.";
    return null;
  };

  const handleGenerate = () => {
    const generated = generateTemporaryPassword(12);
    setNewPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    setPasswordEdited(true);
    setConfirmEdited(true);
    setPasswordError(null);
    setConfirmError(null);
    setCopiedPassword(false);
  };

  const handleCopyText = async (value: string, target: "password" | "link") => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      if (target === "password") {
        setCopiedPassword(true);
        setTimeout(() => setCopiedPassword(false), 1800);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
      }
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleDirectSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const pwdErr = validatePasswordValue(newPassword);
    const confErr = validateConfirmValue(confirmPassword, newPassword);
    setPasswordError(pwdErr);
    setConfirmError(confErr);

    if (pwdErr) {
      e.preventDefault();
      passwordInputRef.current?.focus();
      return;
    }
    if (confErr) {
      e.preventDefault();
      confirmInputRef.current?.focus();
    }
  };

  const activeBanner =
    lastAction === "direct"
      ? directState
      : lastAction === "link"
      ? linkState
      : lastAction === "email"
      ? emailState
      : null;

  const hasValidEmail = Boolean(userEmail && userEmail !== "—");
  const isBusy = directPending || linkPending || emailPending;

  return (
    <div className="space-y-3">
      <form
        action={directFormAction}
        onSubmit={handleDirectSubmit}
        noValidate
        aria-labelledby={formHeadingId}
        className="space-y-2.5"
      >
        <input type="hidden" name="userId" value={userId} />
        <div className="flex items-center justify-between gap-2">
          <h4 id={formHeadingId} className="text-xs font-semibold text-slate-900">
            Temporary Password
          </h4>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isBusy}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-[#092B68] hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Wand2 className="h-3 w-3" />
            <span>Generate</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor={passwordId} className="block text-[11px] font-semibold text-slate-700">
              Password <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <div className="relative flex items-center">
              <input
                ref={passwordInputRef}
                id={passwordId}
                name="newPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={6}
                maxLength={128}
                placeholder="Min 6 chars"
                autoFocus={autoFocusPassword}
                value={newPassword}
                aria-invalid={passwordError ? "true" : "false"}
                aria-describedby={passwordError ? passwordErrorId : undefined}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewPassword(val);
                  setPasswordEdited(true);
                  if (passwordError && !validatePasswordValue(val)) {
                    setPasswordError(null);
                  }
                  if (confirmError && val === confirmPassword) {
                    setConfirmError(null);
                  }
                }}
                onBlur={() => {
                  if (passwordEdited) {
                    setPasswordError(validatePasswordValue(newPassword));
                  }
                }}
                className="bp-validated-input h-8 w-full rounded-lg border border-slate-300 bg-white px-2.5 pr-14 text-xs font-mono text-slate-900 placeholder:text-slate-400 transition focus:border-[#092B68] focus:outline-none focus:ring-2 focus:ring-[#092B68]/15"
              />
              <div className="absolute right-1 flex items-center gap-0.5">
                {newPassword && (
                  <button
                    type="button"
                    onClick={() => handleCopyText(newPassword, "password")}
                    aria-label="Copy password"
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                  >
                    {copiedPassword ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-3 w-3" />
                  ) : (
                    <Eye className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>
            {passwordError && (
              <p
                id={passwordErrorId}
                className="flex items-center gap-1 text-[10.5px] font-medium text-rose-700"
              >
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span>{passwordError}</span>
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor={confirmId} className="block text-[11px] font-semibold text-slate-700">
              Confirm <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <input
              ref={confirmInputRef}
              id={confirmId}
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={6}
              maxLength={128}
              placeholder="Repeat"
              value={confirmPassword}
              aria-invalid={confirmError ? "true" : "false"}
              aria-describedby={confirmError ? confirmErrorId : undefined}
              onChange={(e) => {
                const val = e.target.value;
                setConfirmPassword(val);
                setConfirmEdited(true);
                if (confirmError && !validateConfirmValue(val, newPassword)) {
                  setConfirmError(null);
                }
              }}
              onBlur={() => {
                if (confirmEdited) {
                  setConfirmError(validateConfirmValue(confirmPassword, newPassword));
                }
              }}
              className="bp-validated-input h-8 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono text-slate-900 placeholder:text-slate-400 transition focus:border-[#092B68] focus:outline-none focus:ring-2 focus:ring-[#092B68]/15"
            />
            {confirmError && (
              <p
                id={confirmErrorId}
                className="flex items-center gap-1 text-[10.5px] font-medium text-rose-700"
              >
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span>{confirmError}</span>
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={isBusy}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-3 text-xs font-semibold text-white shadow-xs hover:bg-[#07204f] transition-colors cursor-pointer disabled:opacity-60"
        >
          {directPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <KeyRound className="h-3.5 w-3.5" />
          )}
          <span>{directPending ? "Updating..." : "Set Password"}</span>
        </button>
      </form>

      {/* Recovery Link & Email Dispatch */}
      <div className="border-t border-slate-100 pt-2.5 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <form action={linkFormAction}>
            <input type="hidden" name="userId" value={userId} />
            <button
              type="submit"
              disabled={isBusy || (userEmail !== undefined && !hasValidEmail)}
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#092B68] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              {linkPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              <span>{linkPending ? "Generating..." : "Reset Link"}</span>
            </button>
          </form>

          <form action={emailFormAction}>
            <input type="hidden" name="userId" value={userId} />
            <button
              type="submit"
              disabled={isBusy || (userEmail !== undefined && !hasValidEmail)}
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              {emailPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Mail className="h-3.5 w-3.5" />
              )}
              <span>{emailPending ? "Sending..." : "Reset Email"}</span>
            </button>
          </form>
        </div>

        {linkState?.ok && linkState.recoveryLink && (
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2">
            <input
              type="text"
              readOnly
              value={linkState.recoveryLink}
              aria-label="Generated password recovery link"
              className="min-w-0 flex-1 bg-transparent text-[11px] font-mono text-slate-700 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleCopyText(linkState.recoveryLink!, "link")}
              className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-[#092B68] hover:bg-slate-100 cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {activeBanner && (
        <div
          role={activeBanner.ok ? "status" : "alert"}
          aria-live="polite"
          className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs font-medium ${
            activeBanner.ok
              ? "border-slate-200 border-l-4 border-l-emerald-700 bg-white text-emerald-800"
              : "border-slate-200 border-l-4 border-l-rose-700 bg-white text-rose-800"
          }`}
        >
          {activeBanner.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{activeBanner.ok ? activeBanner.message : activeBanner.error}</span>
        </div>
      )}
    </div>
  );
}
