import type { Metadata } from "next";
import { LegalPageShell, LEGAL_LAST_UPDATED, type LegalTocItem } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "BrightPath Privacy Policy for accounts, digital learning resources, Project Studio, payments, and institutional services.",
  alternates: { canonical: "/privacy" },
};

const TOC: LegalTocItem[] = [
  { id: "scope-controller", label: "Scope & Controller" },
  { id: "data-collected", label: "Information We Collect" },
  { id: "purposes-bases", label: "Purposes & Lawful Bases" },
  { id: "accounts-institutions", label: "Accounts & Institutions" },
  { id: "access-billing", label: "Access Plans & Billing" },
  { id: "studio-ai", label: "Project Studio & AI Features" },
  { id: "instructor-independence", label: "Instructor Independence" },
  { id: "sharing-processors", label: "Sharing & Service Providers" },
  { id: "payments-publishing", label: "Payments & Publishing" },
  { id: "retention-security", label: "Retention & Security" },
  { id: "rights-requests", label: "Your Rights & Requests" },
  { id: "children-cookies", label: "Children & Cookies" },
  { id: "changes-complaints", label: "Changes & Complaints" },
];

const linkClass = "font-semibold text-indigo-700 hover:underline";

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell title="Privacy Policy" badge="Data protection" lastUpdated={LEGAL_LAST_UPDATED} toc={TOC}>
      <p className="text-base leading-7 text-slate-800">
        BrightPath is operated by <strong>Clarix Innovators</strong> in Kenya. This policy explains how we collect,
        use, disclose, retain, and protect personal data when you use the BrightPath website, Resource Store,
        Digital Library, Project Studio, institutional workspaces, and related support services.
      </p>

      <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-4 text-sm text-slate-700">
        <p className="font-semibold text-slate-900">Policy summary</p>
        <p className="mt-1">We collect the information needed to run secure learning services, deliver digital purchases, support project work, process payments, and meet legal obligations. We do not sell personal data.</p>
      </div>

      <section id="scope-controller" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">1. Scope and controller</h2>
        <p>For personal data collected directly through BrightPath, Clarix Innovators is the data controller responsible for determining why and how the data is processed. The platform is intended for post-secondary, TVET, and institutional learning use.</p>
        <dl className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <div><dt className="font-semibold text-slate-500">Controller</dt><dd>Clarix Innovators, trading as BrightPath</dd></div>
          <div><dt className="font-semibold text-slate-500">Registration</dt><dd>Business Registration No. BN-36SMPL5P</dd></div>
          <div><dt className="font-semibold text-slate-500">Location</dt><dd>Nairobi, Kenya</dd></div>
          <div><dt className="font-semibold text-slate-500">Privacy contact</dt><dd><a className={linkClass} href="mailto:codepro.source@gmail.com">codepro.source@gmail.com</a></dd></div>
        </dl>
        <p>This policy is intended to operate with the Kenya Data Protection Act, 2019 and the Data Protection (General) Regulations, 2021. Where an institution uses BrightPath for learners, the institution may also be a data controller for information it directs us to process.</p>
      </section>

      <section id="data-collected" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">2. Information we collect</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Identity and contact:</strong> name, email address, phone number where provided, profile image, and account identifiers.</li>
          <li><strong>Academic and institutional:</strong> admission number, course, level, institution, role, supervisor relationship, and workspace membership.</li>
          <li><strong>Account and security:</strong> authentication records, sign-in method, session information, security events, and support correspondence.</li>
          <li><strong>Learning and workspace:</strong> drafts, section responses, uploads, prompts, comments, feedback, saved resources, downloads, reviews, and export history.</li>
          <li><strong>Transactions and entitlements:</strong> products ordered, access passes, subscription status where enabled, amount, currency, payment status, transaction reference, refunds, reading and download events, and seller settlement information. Payment card details and M-Pesa PINs are handled by payment providers, not stored by BrightPath.</li>
          <li><strong>Technical and usage:</strong> IP address, browser and device information, approximate location derived from technical data, pages visited, performance logs, and cookie identifiers.</li>
          <li><strong>Support and communications:</strong> messages, attachments, preferences, and records needed to resolve an issue or communicate a service update.</li>
        </ul>
        <p>Please do not upload health records, national identity documents, passwords, payment PINs, or personal information about another person unless you have a lawful reason and authority to do so.</p>
      </section>

      <section id="purposes-bases" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">3. Purposes and lawful bases</h2>
        <p>We use personal data for the following purposes:</p>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-600"><tr><th className="px-3 py-2 font-semibold">Purpose</th><th className="px-3 py-2 font-semibold">Typical data</th><th className="px-3 py-2 font-semibold">Basis</th></tr></thead>
            <tbody className="divide-y divide-slate-200">
              <tr><td className="px-3 py-2">Create and secure accounts</td><td className="px-3 py-2">Identity, contact, authentication</td><td className="px-3 py-2">Contract and legitimate interests</td></tr>
              <tr><td className="px-3 py-2">Deliver resources and exports</td><td className="px-3 py-2">Orders, library, workspace data</td><td className="px-3 py-2">Contract performance</td></tr>
              <tr><td className="px-3 py-2">Operate institutional workflows</td><td className="px-3 py-2">Academic and membership data</td><td className="px-3 py-2">Contract, consent, or institution instructions</td></tr>
              <tr><td className="px-3 py-2">Prevent abuse and protect the service</td><td className="px-3 py-2">Security and usage logs</td><td className="px-3 py-2">Legitimate interests and legal obligations</td></tr>
              <tr><td className="px-3 py-2">Send optional marketing</td><td className="px-3 py-2">Contact details and preferences</td><td className="px-3 py-2">Consent, with opt-out</td></tr>
            </tbody>
          </table>
        </div>
        <p>We apply purpose limitation, data minimisation, accuracy, retention, and confidentiality principles. We do not use personal data for unrelated advertising or sell it to data brokers.</p>
      </section>

      <section id="accounts-institutions" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">4. Accounts and institutional use</h2>
        <p>You may create an account with email authentication or an enabled third-party sign-in option. If you choose Google Sign-In, we receive the basic profile information authorised by Google, such as your name, email address, and profile image. We use it to authenticate you and associate your BrightPath account; we do not sell Google user data.</p>
        <p>An institution may provision, sponsor, or manage a workspace. In that case, authorised institutional administrators may see workspace membership, progress, submissions, and feedback according to the institution&apos;s configuration. The institution is responsible for providing its own notices and lawful instructions to learners where it acts as controller.</p>
      </section>

      <section id="access-billing" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">5. Access plans and billing data</h2>
        <p>BrightPath may record the access mode selected for your account or workspace, including Basic, Sandbox, Production, or an institution-sponsored Enterprise plan. For time-based access, we record the pass type, start and expiry dates, renewal choice where available, and the features or resources unlocked.</p>
        <p>For Notes, we may distinguish online reading access from a separate download licence. We use these records to enforce the entitlement you purchased, prevent account sharing and abuse, show your Library history, process refunds, and provide support. We do not use a teacher&apos;s role to decide whether a student must purchase an access plan.</p>
      </section>

      <section id="studio-ai" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">6. Project Studio and AI-assisted features</h2>
        <p>Project Studio processes the content you submit so it can save drafts, generate structured guidance, support review, and produce requested exports. Optional AI features may send the relevant text and instructions to configured AI service providers to return a response.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Use AI assistance as a drafting and review aid, not as a substitute for your own judgement, research, or supervisor review.</li>
          <li>Review generated text and citations before relying on it. BrightPath does not guarantee that AI output is accurate, complete, original, or suitable for submission.</li>
          <li>Do not submit confidential, sensitive, or third-party personal data into an AI prompt unless you are authorised and the relevant processing has been approved.</li>
          <li>We may retain prompts, outputs, and quality or safety logs for the period needed to provide, secure, and improve the feature, subject to this policy and applicable provider terms.</li>
        </ul>
      </section>

      <section id="instructor-independence" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">7. Instructor independence</h2>
        <p>BrightPath separates instructional support from commercial access decisions. An instructor, supervisor, or trainer may guide, review, or provide feedback without seeing a student&apos;s payment method or controlling whether the student purchases a plan.</p>
        <p>Where an instructor publishes optional resources or receives a disclosed marketplace settlement, that commercial relationship is recorded separately from grading, assessment, approval, or disciplinary decisions. Institutional administrators may configure or disable commercial promotions for their learners.</p>
      </section>

      <section id="sharing-processors" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">8. Sharing and service providers</h2>
        <p>We share personal data only where needed to operate BrightPath, fulfil your request, comply with law, protect rights, or support an institutionally managed service. Current categories of providers may include:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Hosting and database:</strong> Supabase, Vercel, Cloudflare, or equivalent infrastructure providers.</li>
          <li><strong>Payments:</strong> Paystack and payment networks used to authorise and reconcile purchases.</li>
          <li><strong>Authentication:</strong> Google or another enabled identity provider when you choose that sign-in method.</li>
          <li><strong>Messaging:</strong> transactional email and notification providers used to send account, purchase, and service messages.</li>
          <li><strong>AI assistance:</strong> configured model providers used only when an AI-assisted feature is requested or enabled.</li>
          <li><strong>Professional and legal:</strong> advisers, auditors, regulators, law enforcement, or a buyer of the business where disclosure is lawful and necessary.</li>
        </ul>
        <p>Providers may process data outside Kenya. We assess the transfer, use contractual or other safeguards where required, and limit access to the information needed for the provider&apos;s role.</p>
      </section>

      <section id="payments-publishing" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">9. Payments, publishing, and seller data</h2>
        <p>For purchases, we receive payment confirmation and transaction references from the payment provider. We do not store full card numbers, CVV values, or M-Pesa PINs. We retain order, refund, tax, and settlement records as needed for fulfilment, accounting, fraud prevention, and legal compliance.</p>
        <p>Trainers, authors, and publishers may provide profile, payout, tax, and verification data. We use that information to review listings, administer seller access, calculate settlements, prevent fraud, and meet financial or regulatory obligations.</p>
      </section>

      <section id="retention-security" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">10. Retention and security</h2>
        <p>We retain data only for as long as needed for the purpose collected, the duration of an active account or workspace, a reasonable period for support and dispute handling, and any longer period required for tax, accounting, fraud prevention, or legal obligations. Deleted content may remain in encrypted backups for a limited backup cycle.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>HTTPS encryption is used for data in transit.</li>
          <li>Authentication and role-based access controls restrict account and workspace access.</li>
          <li>Database policies and operational logs are used to limit and monitor access.</li>
          <li>We maintain incident response procedures and will make notifications required by applicable law.</li>
        </ul>
        <p>No internet service is completely secure. Keep your credentials confidential and notify us promptly if you suspect unauthorised access.</p>
      </section>

      <section id="rights-requests" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">11. Your rights and requests</h2>
        <p>Subject to applicable law and reasonable verification, you may request information about our processing and exercise rights including access, correction, objection, restriction, deletion of inaccurate or unlawfully held data, portability, and withdrawal of consent where consent is the basis. Some records may need to be retained for legal, security, or transaction reasons.</p>
        <p>Send a request to <a className={linkClass} href="mailto:codepro.source@gmail.com">codepro.source@gmail.com</a> with the account email, the right you wish to exercise, and enough detail for us to locate the record. We may verify identity before responding. If your institution controls the relevant processing, we may refer the request to that institution and assist it as required.</p>
        <p>You may also complain to the <strong>Office of the Data Protection Commissioner (ODPC)</strong>. See the ODPC&apos;s <a className={linkClass} href="https://www.odpc.go.ke/" target="_blank" rel="noreferrer">official website</a> for current complaint and contact channels.</p>
      </section>

      <section id="children-cookies" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">12. Children and cookies</h2>
        <p>BrightPath is designed for post-secondary and institutional learning. A person under 18 should use the service only with the involvement and consent of a parent, guardian, or institution authorised to support that use. We do not knowingly collect children&apos;s data for advertising.</p>
        <p>We use essential cookies and similar technologies for authentication, security, preferences, and service operation. Optional analytics or marketing technologies, if introduced, will be disclosed and controlled in accordance with applicable requirements.</p>
      </section>

      <section id="changes-complaints" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">13. Changes and complaints</h2>
        <p>We may update this policy when our services, providers, or legal obligations change. We will post the revised version with a new last-updated date and provide additional notice for material changes where required.</p>
        <p>Questions, concerns, or requests should first be sent to <a className={linkClass} href="mailto:codepro.source@gmail.com">codepro.source@gmail.com</a>. We will review and respond through the channel associated with your request.</p>
      </section>
    </LegalPageShell>
  );
}
