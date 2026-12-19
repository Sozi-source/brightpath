import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LEGAL_LAST_UPDATED, type LegalTocItem } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "BrightPath Terms of Service for digital learning resources, Project Studio, institutional workspaces, payments, and publishing.",
  alternates: { canonical: "/terms" },
};

const TOC: LegalTocItem[] = [
  { id: "agreement", label: "Agreement & Definitions" },
  { id: "eligibility-accounts", label: "Eligibility & Accounts" },
  { id: "service-scope", label: "Services & Workspaces" },
  { id: "access-billing", label: "Access Modes & Billing" },
  { id: "orders-payments", label: "Orders & Payments" },
  { id: "digital-licence", label: "Digital Content Licence" },
  { id: "studio-integrity", label: "Studio & Academic Integrity" },
  { id: "instructor-independence", label: "Instructor Independence" },
  { id: "publishing", label: "Publishing & Seller Terms" },
  { id: "acceptable-use", label: "Acceptable Use" },
  { id: "ip-notices", label: "Intellectual Property & Notices" },
  { id: "refunds", label: "Refunds & Consumer Rights" },
  { id: "disclaimers", label: "Disclaimers & Liability" },
  { id: "termination-law", label: "Suspension, Law & Contact" },
];

const linkClass = "font-semibold text-indigo-700 hover:underline";

export default function TermsOfServicePage() {
  return (
    <LegalPageShell title="Terms of Service" badge="Platform terms" lastUpdated={LEGAL_LAST_UPDATED} toc={TOC}>
      <p className="text-base leading-7 text-slate-800">
        These Terms of Service form the agreement between you and <strong>Clarix Innovators</strong>,
        trading as BrightPath, for use of the BrightPath website, Resource Store, Digital Library,
        Project Studio, institutional workspaces, publishing tools, and support services.
      </p>
      <p>
        By creating an account, accessing a workspace, placing an order, uploading content, or using
        a BrightPath feature, you agree to these Terms and the{" "}
        <Link href="/privacy" className={linkClass}>Privacy Policy</Link>. If you use BrightPath for
        an institution, these Terms also apply to your individual use alongside any separate written
        agreement between BrightPath and that institution.
      </p>

      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-sm text-slate-700">
        <p className="font-semibold text-slate-900">Important academic-use notice</p>
        <p className="mt-1">BrightPath resources and AI-assisted features support learning and drafting. They are not a promise of examination results and must not be submitted as another person&apos;s original work.</p>
      </div>

      <section id="agreement" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">1. Agreement and definitions</h2>
        <p><strong>BrightPath</strong> means the services operated by Clarix Innovators. <strong>Content</strong> means documents, text, images, data, prompts, feedback, and other material made available through or submitted to the services. <strong>Digital Product</strong> means a resource or file listed in the Resource Store. <strong>Workspace</strong> means a project, course, institution, or review environment created or administered through BrightPath.</p>
        <p>These Terms, any product-specific terms shown before purchase, and any signed institutional or seller agreement together form the applicable agreement. If there is a conflict, the more specific written agreement controls for that service.</p>
      </section>

      <section id="eligibility-accounts" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">2. Eligibility and accounts</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>You must provide accurate, current information and update it when it changes.</li>
          <li>You are responsible for protecting your password, authentication method, and account activity. Do not share credentials.</li>
          <li>Users under 18 may use BrightPath only with parent, guardian, or institution involvement and consent where required.</li>
          <li>Trainer, supervisor, publisher, and administrator access may require identity, role, institution, or payout verification.</li>
          <li>Tell us promptly through <a href="mailto:codepro.source@gmail.com" className={linkClass}>codepro.source@gmail.com</a> if you suspect unauthorised access.</li>
        </ul>
      </section>

      <section id="service-scope" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">3. Services and workspaces</h2>
        <p>BrightPath may provide digital learning resources, guided project planning, document personalisation, AI-assisted drafting, supervisor review workflows, library access, publishing tools, payment processing, and institutional administration. Features may vary by role, plan, institution, location, or release stage.</p>
        <p>We may modify, suspend, or discontinue a feature for security, maintenance, legal, operational, or product reasons. We will take reasonable steps to preserve saved work and communicate material service changes where practical.</p>
        <p>Institutional administrators may configure workspace access, review permissions, deadlines, and retention settings. If you join an institution-managed workspace, those settings may allow authorised staff to view relevant submissions, progress, feedback, and activity.</p>
      </section>

      <section id="access-billing" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">4. Access modes and billing</h2>
        <p>BrightPath may offer the following access modes:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Basic:</strong> account access, public resources, previews, and limited platform features.</li>
          <li><strong>Sandbox:</strong> a practice environment for learning, prototypes, drafts, and instructor feedback. Sandbox is not a production submission or export entitlement.</li>
          <li><strong>Production:</strong> a paid or institution-sponsored workspace for structured project development, versioning, review, and permitted Word or PDF exports.</li>
          <li><strong>Enterprise:</strong> an institution-managed plan with seats, administration, reporting, role controls, and contract-specific entitlements.</li>
        </ul>
        <p>Production access may be sold as a fixed-term pass, such as a number of days, weeks, or months, or as another clearly described plan. The checkout page will state the duration, start date, expiry, renewal treatment, and included features. A fixed-term pass does not renew automatically unless you separately and clearly choose an auto-renewing subscription.</p>
        <p>For Notes, online reading access and a download licence may be separate entitlements. A read pass permits access through the BrightPath reader for the stated period; it does not include file download unless the listing says so. A download licence permits the stated file access for personal study under these Terms.</p>
      </section>

      <section id="orders-payments" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">5. Orders and payments</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Prices are shown in Kenyan Shillings unless the checkout page states otherwise. Applicable taxes, fees, or delivery conditions will be shown before confirmation where required.</li>
          <li>For a time-based pass or subscription, the access period begins as stated at checkout. Expiry may limit production tools, reader access, or exports, but does not by itself delete saved content unless the applicable plan or retention notice says so.</li>
          <li>We will not enrol you in recurring billing without a clear choice. Where recurring billing is enabled, the renewal amount, frequency, cancellation method, and next billing date will be shown before confirmation.</li>
          <li>An order is accepted when payment is confirmed and BrightPath makes the Digital Product available in your Library or provides the stated delivery method.</li>
          <li>Payments are processed by third-party payment providers. BrightPath does not store full card numbers, CVV values, or M-Pesa PINs.</li>
          <li>You must not use a payment method without authority or attempt to reverse, manipulate, or duplicate a transaction fraudulently.</li>
          <li>We may hold or cancel an order where payment is disputed, fraudulent, duplicated, technically invalid, or subject to a legal restriction.</li>
        </ul>
      </section>

      <section id="digital-licence" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">6. Digital content licence</h2>
        <p>Unless a listing or written agreement says otherwise, a completed purchase grants you a personal, limited, non-exclusive, non-transferable, non-sublicensable licence to access and use the Digital Product for your own study, reference, and lawful internal learning purposes.</p>
        <p>You must not:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>resell, redistribute, publicly post, upload to a file-sharing service, or provide the file to another person;</li>
          <li>remove copyright, attribution, watermark, access-control, or licensing information;</li>
          <li>use a Digital Product to train a competing commercial dataset or automated service without written permission;</li>
          <li>misrepresent a reference resource as your own original work; or</li>
          <li>circumvent access controls, scrape the catalogue, or use automation to copy or overload the service.</li>
        </ul>
        <p>Library access is intended to continue for the life of the service and while your account remains in good standing, subject to legal, security, provider, or operational limitations. We may provide a reasonable alternative where a product must be withdrawn.</p>
      </section>

      <section id="studio-integrity" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">7. Project Studio and academic integrity</h2>
        <p>You retain ownership of original content you submit, subject to rights belonging to others. You grant BrightPath a limited, worldwide, non-exclusive licence to host, reproduce, format, transmit, back up, analyse for safety, and display that content only as needed to provide, secure, support, and improve the requested service.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>You are responsible for the accuracy, legality, originality, citations, permissions, and assessment suitability of your work.</li>
          <li>AI output can be incomplete, inaccurate, biased, or similar to existing wording. Review it, verify sources, and follow your institution&apos;s academic rules.</li>
          <li>Do not upload confidential records, examination papers subject to restrictions, or personal data about another person without lawful authority.</li>
          <li>BrightPath may limit or disable a feature to protect users, content owners, institutions, or the service.</li>
        </ul>
      </section>

      <section id="instructor-independence" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">8. Instructor independence and student choice</h2>
        <p>BrightPath is designed so an instructor can teach, guide, and review without forcing a student to buy BrightPath access. A student may use Basic or Sandbox features where available, and an instructor&apos;s academic guidance must not depend on the student purchasing a Production pass or a paid resource.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Purchases are optional unless an institution separately procures access for its learners under a written institutional agreement.</li>
          <li>An instructor or supervisor must not condition grades, approval, assessment access, or disciplinary treatment on a student purchase.</li>
          <li>Instructor-authored resources, coaching, and marketplace listings must be labelled as optional commercial offerings.</li>
          <li>Any referral fee, revenue share, or marketplace settlement involving an instructor must be disclosed and must not be hidden from the affected student or institution.</li>
          <li>BrightPath may suspend commercial promotions or accounts that create undisclosed conflicts, coercive selling, or misuse of academic authority.</li>
        </ul>
      </section>

      <section id="publishing" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">9. Publishing and seller terms</h2>
        <p>If you submit content for publication, you represent that you own or control the necessary rights and have obtained all required permissions. Your content must be accurate in its description, lawful, non-infringing, non-deceptive, and free from malware or hidden tracking.</p>
        <p>You grant BrightPath a non-exclusive licence to host, reproduce, format, promote, sell, deliver, and administer the published content for the marketplace and related services. You remain responsible for third-party rights, licences, taxes, disclosures, and claims arising from your content.</p>
        <p>We may review, refuse, edit metadata for clarity, suspend, delist, or remove content when it violates these Terms, a seller agreement, law, a rights-holder request, quality standards, or marketplace integrity requirements. Payouts are subject to the applicable seller terms, completed orders, refunds, chargebacks, verification, and payment-provider deductions.</p>
      </section>

      <section id="acceptable-use" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">10. Acceptable use</h2>
        <p>You must not use BrightPath to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>break the law, infringe rights, impersonate a person, or misrepresent an institution;</li>
          <li>harass, threaten, exploit, discriminate against, or expose another person;</li>
          <li>upload malware, credentials, confidential data, unlawful content, or material that violates an assessment restriction;</li>
          <li>probe, scan, reverse engineer, disrupt, overload, or bypass the service or its security controls;</li>
          <li>scrape personal data, catalogue content, prices, or user activity without written authorisation; or</li>
          <li>use the service for unauthorised commercial resale, spam, fraud, or automated account creation.</li>
        </ul>
      </section>

      <section id="ip-notices" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">11. Intellectual property and notices</h2>
        <p>BrightPath software, brand assets, interface design, documentation, and original platform materials belong to Clarix Innovators or their licensors. Except for the limited rights expressly granted in these Terms, no intellectual-property right is transferred to you.</p>
        <p>If you believe content infringes your copyright or another right, email <a href="mailto:codepro.source@gmail.com" className={linkClass}>codepro.source@gmail.com</a> with your identity and contact details, the work or right concerned, the exact listing or URL, a description of the alleged infringement, and evidence of authority. We may remove or restrict access while we investigate and may notify the uploader.</p>
      </section>

      <section id="refunds" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">12. Refunds and consumer rights</h2>
        <p>Digital Products and access passes are normally delivered immediately, so a completed sale is generally final once access has been provided or a pass has started. This does not remove rights that cannot lawfully be excluded under the Kenya Consumer Protection Act, 2012 or other applicable law.</p>
        <p>Contact <a href="mailto:codepro.source@gmail.com" className={linkClass}>codepro.source@gmail.com</a> within 7 days where payment was duplicated, payment succeeded but access was not provided, a file is corrupt or unreadable, or the product is materially different from its listing. Include the account email, order details, and payment reference. We may offer repair, replacement, credit, or a refund after verification. Chargeback abuse, fraud, or unauthorised use may result in account restrictions.</p>
      </section>

      <section id="disclaimers" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">13. Disclaimers and liability</h2>
        <p>BrightPath is provided on an as-available basis. We do not guarantee uninterrupted access, a specific examination grade, employment outcome, institutional approval, AI accuracy, citation completeness, or that every resource is suitable for your course or assessment.</p>
        <p>To the maximum extent permitted by law, BrightPath is not liable for indirect, incidental, special, consequential, or loss-of-profit damages arising from use of the service. For a paid Digital Product, our aggregate liability for a claim is limited to the amount paid for that product. Nothing in these Terms excludes liability or consumer rights that cannot legally be excluded.</p>
        <p>You are responsible for content and actions taken through your account. Where permitted by law, you agree to reimburse reasonable losses and costs caused by your unlawful content, fraud, infringement, or material breach of these Terms.</p>
      </section>

      <section id="termination-law" className="space-y-3 scroll-mt-20">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">14. Suspension, governing law, and contact</h2>
        <p>We may suspend or terminate access where necessary to prevent harm, investigate abuse, protect the service, comply with law, address non-payment, or respond to a material breach. Where reasonable, we will provide notice and an opportunity to resolve the issue. Provisions concerning payment, licences, intellectual property, confidentiality, liability, disputes, and records survive termination.</p>
        <p>These Terms are governed by the laws of the Republic of Kenya. We will first try to resolve a dispute in good faith through written notice and discussion. If it cannot be resolved, the courts of Kenya will have jurisdiction, subject to any mandatory consumer or institutional forum required by law.</p>
        <p><strong>Contact:</strong> Clarix Innovators, trading as BrightPath, Business Registration No. BN-36SMPL5P, Nairobi, Kenya. Email <a href="mailto:codepro.source@gmail.com" className={linkClass}>codepro.source@gmail.com</a>.</p>
        <p>We may update these Terms by posting a revised version with a new last-updated date. Material changes will be communicated through the service or another reasonable channel where required.</p>
      </section>
    </LegalPageShell>
  );
}
