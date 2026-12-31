"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { UserRole } from "@/types/database";
import { captureReferralOnSignup, ensureUserReferralCode } from "@/lib/billing/referrals";

async function getAuthCallbackUrl(): Promise<string> {
  const hdrs = await headers();
  const forwardedHost = hdrs.get("x-forwarded-host");
  const host = forwardedHost || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || (host?.includes("localhost") ? "http" : "https");
  const baseUrl = host
    ? `${proto}://${host}`
    : process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.tvethub.co.ke";
  return `${baseUrl.replace(/\/$/, "")}/auth/callback`;
}

function fail(path: string, message: string): never {
  const [pathname, query = ""] = path.split("?", 2);
  const params = new URLSearchParams(query);
  params.set("error", message);
  redirect(`${pathname}?${params.toString()}`);
}

const ROLE_HOME: Record<UserRole, string> = {
  student: "/learn",
  supervisor: "/supervisor",
  admin: "/admin",
};

const ROLE_REDIRECT_PREFIXES: Record<UserRole, string[]> = {
  student: ["/studio", "/learn", "/library", "/projects", "/checkout"],
  supervisor: ["/supervisor", "/projects", "/library", "/checkout"],
  admin: ["/admin", "/supervisor", "/studio", "/learn", "/library", "/projects", "/checkout"],
};

function isAllowedRoleRedirect(role: UserRole, redirectUrl: string | undefined): boolean {
  if (!redirectUrl || !redirectUrl.startsWith("/") || redirectUrl.startsWith("//") || redirectUrl.includes("\\")) {
    return false;
  }
  const path = redirectUrl.split(/[?#]/, 1)[0];
  return ROLE_REDIRECT_PREFIXES[role].some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export async function login(formData: FormData) {
  const email = formData.get("email")?.toString().trim();
  const password = formData.get("password")?.toString();
  const redirectUrl = formData.get("redirect")?.toString();
  const failPath = "/login";

  if (!email || !password) {
    fail(failPath, "Please enter both email and password.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    fail(
      failPath,
      error.message.toLowerCase().includes("confirm")
        ? "Confirm your email first."
        : "Wrong email or password."
    );
  }

  // Redirect based on role and redirect parameter
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, institution_id")
    .eq("id", data.user.id)
    .single();

  const role = profile?.role as UserRole | undefined;
  if (profileError || !role || !(role in ROLE_HOME)) {
    await supabase.auth.signOut();
    fail(failPath, "Your account profile is not ready. Contact your college administrator.");
  }

  const hasStudentStudioAccess = role !== "student" || Boolean(profile?.institution_id);

  if (role === "supervisor") {
    const { data: trainerProfile } = await supabase
      .from("trainer_profiles")
      .select("status")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (trainerProfile && trainerProfile.status !== "approved") {
      await supabase.auth.signOut();
      fail(failPath, trainerProfile?.status === "suspended"
        ? "This trainer account is suspended. Contact an administrator."
        : "Your trainer account is awaiting administrator approval.");
    }
  }

  if (role === "student" && formData.get("portal")?.toString() === "faculty") {
    await supabase.auth.signOut();
    fail(failPath, "This account has student access. Use the student workspace.");
  }

  if (redirectUrl && isAllowedRoleRedirect(role, redirectUrl)) {
    if (!hasStudentStudioAccess && redirectUrl.startsWith("/studio")) {
      redirect("/projects");
    }
    redirect(redirectUrl);
  }

  if (role === "student" && !hasStudentStudioAccess) {
    redirect("/projects");
  }

  redirect(ROLE_HOME[role]);
}

export async function signup(formData: FormData) {
  const fullName = formData.get("fullName")?.toString().trim() || "";
  const email = formData.get("email")?.toString().trim();
  const password = formData.get("password")?.toString();
  const classCode = formData.get("classCode")?.toString().trim() || "";
  const cookieStore = await cookies();
  const referralCode =
    formData.get("referralCode")?.toString().trim() ||
    cookieStore.get("bp_ref")?.value?.trim() ||
    "";
  const redirectUrl = formData.get("redirect")?.toString();
  const safeRedirect = redirectUrl && isAllowedRoleRedirect("student", redirectUrl) ? redirectUrl : undefined;

  if (!email || !password) {
    fail("/signup", "Email and password are required.");
  }

  if (password.length < 6) {
    fail("/signup", "Password must be at least 6 characters.");
  }

  const adminDb = createAdminClient();
  let matchedInstitution: { id: string; name: string } | null = null;
  if (classCode) {
    const { data: inst } = await adminDb
      .from("institutions")
      .select("id, name, code")
      .ilike("code", classCode)
      .limit(1)
      .maybeSingle();
    if (!inst) {
      fail(
        "/signup",
        "Invalid Class Access Code. Check with your trainer, or leave blank to browse ready-made projects."
      );
    }
    matchedInstitution = { id: inst.id, name: inst.name };
  }

  const supabase = await createClient();
  const emailRedirectTo = await getAuthCallbackUrl();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) {
    fail("/signup", error.message);
  }

  if (data?.user) {
    await adminDb
      .from("profiles")
      .update({
        institution_id: matchedInstitution ? matchedInstitution.id : null,
        institution: matchedInstitution ? matchedInstitution.name : null,
      })
      .eq("id", data.user.id);

    await Promise.all([
      ensureUserReferralCode(data.user.id, fullName),
      captureReferralOnSignup(data.user.id, referralCode),
    ]);
    cookieStore.delete("bp_ref");
  }

  // If email confirmation is enabled and user is not confirmed yet
  if (data?.user && !data.session) {
    const loginParams = new URLSearchParams({
      message: "Signup successful! Please check your email to confirm your account.",
    });
    if (safeRedirect) loginParams.set("redirect", safeRedirect);
    redirect(`/login?${loginParams.toString()}`);
  }

  // If email confirmation is disabled and session is active
  redirect(safeRedirect || (matchedInstitution ? "/studio" : "/projects"));
}

export async function signupFaculty(formData: FormData) {
  const fullName = formData.get("fullName")?.toString().trim() || "";
  const email = formData.get("email")?.toString().trim();
  const password = formData.get("password")?.toString();

  if (!email || !password) {
    fail("/signup/faculty", "Email and password are required.");
  }

  if (password.length < 6) {
    fail("/signup/faculty", "Password must be at least 6 characters.");
  }

  const supabase = await createClient();
  const emailRedirectTo = await getAuthCallbackUrl();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: {
        full_name: fullName,
        requested_role: "supervisor",
      },
    },
  });

  if (error) {
    fail("/signup/faculty", error.message);
  }

  if (data?.user && !data.session) {
    redirect(`/login?message=${encodeURIComponent("Application received. Confirm your email, then wait for administrator approval.")}`);
  }

  await supabase.auth.signOut();
  redirect(`/login?message=${encodeURIComponent("Application received. An administrator must approve your trainer account before access is enabled.")}`);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
