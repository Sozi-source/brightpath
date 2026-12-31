import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ContactSupportButton } from "@/components/support/ContactSupportDialog";
import { ArrowLeft } from "lucide-react";

export const LEGAL_LAST_UPDATED = "December 19, 2026";

export interface LegalTocItem {
  id: string;
  label: string;
}

interface LegalPageShellProps {
  title: string;
  badge: string;
  lastUpdated?: string;
  toc: LegalTocItem[];
  children: React.ReactNode;
}

export function LegalPageShell({
  title,
  badge,
  lastUpdated = LEGAL_LAST_UPDATED,
  toc,
  children,
}: LegalPageShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7fb] text-slate-900">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-slate-200 bg-white shadow-xs">
        <div className="flex h-1.5 w-full" aria-hidden="true">
          <div className="w-[60%] bg-blue-600" />
          <div className="w-[40%] bg-amber-400" />
        </div>
        <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex items-center">
            <BrandLogo size="sm" />
          </Link>
          <nav className="flex items-center gap-4 text-xs font-semibold">
            <Link href="/projects" className="hidden sm:inline text-slate-600 hover:text-indigo-700">
              Resource Store
            </Link>
            <Link href="/privacy" className="text-slate-600 hover:text-indigo-700">
              Privacy
            </Link>
            <Link href="/terms" className="text-slate-600 hover:text-indigo-700">
              Terms
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Sign In
            </Link>
          </nav>
        </div>
      </header>

      <div className="fixed inset-x-0 top-[70px] z-40 h-11 border-b border-slate-200/80 bg-[#f4f7fb]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-[1500px] items-center px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-white hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 pb-6 pt-[126px] sm:px-6 lg:px-8 lg:pb-8">
        <div className="relative">
          {toc.length > 0 && (
            <aside
              aria-label="Legal contents"
              className="fixed left-4 top-[126px] z-20 hidden max-h-[calc(100vh-9.5rem)] w-[260px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:block"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Contents
              </p>
              <ol className="space-y-1.5 text-xs font-medium text-slate-700">
                {toc.map((item, idx) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="block rounded-md px-2 py-1 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                    >
                      {idx + 1}. {item.label}
                    </a>
                  </li>
                ))}
              </ol>
            </aside>
          )}

          {toc.length > 0 && (
            <details className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:hidden">
              <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-slate-700">
                Contents
              </summary>
              <ol className="mt-3 space-y-1.5 text-xs font-medium text-slate-700">
                {toc.map((item, idx) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="block rounded-md px-2 py-1 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                    >
                      {idx + 1}. {item.label}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          )}

          <article className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs ${toc.length > 0 ? "lg:ml-[284px]" : ""}`}>
            <div className="flex h-1.5 w-full" aria-hidden="true">
              <div className="w-[60%] bg-blue-600" />
              <div className="w-[40%] bg-amber-400" />
            </div>
            <div className="p-6 sm:p-8 space-y-8">
              <header className="border-b border-slate-100 pb-5 space-y-2">
                <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  {badge}
                </span>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                  {title}
                </h1>
                <p className="text-xs text-slate-500">
                  Last updated: <time dateTime={lastUpdated}>{lastUpdated}</time> &middot; BrightPath by
                  Clarix Innovators
                </p>
              </header>

              <div className="space-y-6 text-sm leading-6 text-slate-700">{children}</div>
            </div>
          </article>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-[1500px] flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <span>&copy; {new Date().getFullYear()} BrightPath by Clarix Innovators</span>
          <div className="flex items-center gap-4 font-medium text-slate-600">
            <Link href="/privacy" className="hover:text-indigo-700">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-indigo-700">
              Terms of Service
            </Link>
            <ContactSupportButton label="Support" variant="footer" />
            <a href="mailto:codepro.source@gmail.com" className="hover:text-indigo-700">
              codepro.source@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
