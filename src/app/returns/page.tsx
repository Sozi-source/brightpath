import type { Metadata } from "next";
import { LegalPageShell, LEGAL_LAST_UPDATED, type LegalTocItem } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Refund & Return Policy",
  description:
    "TVET Hub refund and return policy for digital learning resources: eligibility, 7-day window, and how to request a refund.",
  alternates: { canonical: "/returns" },
};

const TOC: LegalTocItem[] = [
  { id: "overview", label: "Overview" },
  { id: "eligible", label: "Eligible Cases" },
  { id: "process", label: "How to Request" },
  { id: "outcomes", label: "Outcomes & Timing" },
  { id: "rights", label: "Your Rights" },
];

const linkClass = "font-semibold text-indigo-700 hover:underline";

export default function ReturnsPolicyPage() {
  return (
    <LegalPageShell title="Refund & Return Policy" badge="Customer care" lastUpdated={LEGAL_LAST_UPDATED} toc={TOC}>
      <section id="overview" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">1. Overview</h2>
        <p>
          TVET Hub sells digital products only, such as study notes, business plans and research projects. Nothing is
          shipped, and access is delivered immediately after payment. Because of this, a completed sale is generally final
          once access has been provided. The cases below are the exceptions.
        </p>
        <dl className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <div><dt className="font-semibold text-slate-500">Product type</dt><dd>Digital download</dd></div>
          <div><dt className="font-semibold text-slate-500">Request window</dt><dd>7 days from purchase</dd></div>
          <div><dt className="font-semibold text-slate-500">Return fees</dt><dd>None</dd></div>
          <div><dt className="font-semibold text-slate-500">Contact</dt><dd className="space-x-2"><a className={linkClass} href="mailto:codepro.source@gmail.com">codepro.source@gmail.com</a><span>·</span><a className={linkClass} href="tel:+254780574583">+254 780 574 583</a></dd></div>
        </dl>
      </section>

      <section id="eligible" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">2. Eligible cases</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Payment was duplicated.</li>
          <li>Payment succeeded but access was not provided.</li>
          <li>The file is corrupt or unreadable.</li>
          <li>The product is materially different from its listing.</li>
        </ul>
      </section>

      <section id="process" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">3. How to request</h2>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Email <a className={linkClass} href="mailto:codepro.source@gmail.com">codepro.source@gmail.com</a> within 7 days of purchase.
          </li>
          <li>Include your account email, the product name, and the payment reference (M-Pesa or card).</li>
          <li>We verify the order and reply with the outcome.</li>
        </ol>
      </section>

      <section id="outcomes" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">4. Outcomes and timing</h2>
        <p>
          After verification we may repair or replace the file, issue store credit, or refund the payment to the original
          method. There is no charge for any of these. Fraud, chargeback abuse or unauthorised use may lead to account
          restrictions.
        </p>
      </section>

      <section id="rights" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">5. Your rights</h2>
        <p>
          This policy does not remove any right that cannot lawfully be excluded under the Kenya Consumer Protection Act,
          2012. See also our <a className={linkClass} href="/terms#refunds">Terms of Service</a>.
        </p>
      </section>
    </LegalPageShell>
  );
}
