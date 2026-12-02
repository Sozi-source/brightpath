import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ResetPasswordForm } from "./ResetPasswordForm";

export default async function ResetPasswordPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center overflow-y-auto bg-[#f4f7fb] px-3.5 py-4 sm:px-6">
      <div className="mb-3 text-center">
        <Link href="/" className="inline-flex items-center justify-center">
          <BrandLogo size="sm" />
        </Link>
      </div>

      <ResetPasswordForm
        initialHasSession={Boolean(user)}
        initialEmail={user?.email || null}
      />
    </main>
  );
}
