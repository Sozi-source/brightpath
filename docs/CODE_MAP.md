# BrightPath / TVET Hub Code Map

Quick directory guide for manual code review and function search.

- **Jump to any symbol in VS Code:** `Ctrl + T`, then type the function name.
- **Jump to any file:** `Ctrl + P`, then type a partial path.
- **Trace callers:** `Shift + Alt + F12` (`F12` for definition).

## 1. Routes & Server Actions (`src/app/`)

| Area | Key Files |
| --- | --- |
| Auth & Onboarding | `src/app/login/`, `src/app/signup/`, `src/app/signup/faculty/`, `src/app/reset-password/`, `src/app/auth/callback/route.ts`, `src/app/(auth)/actions.ts`, `src/proxy.ts` |
| Marketplace & Reader | `src/app/projects/page.tsx`, `src/app/projects/[id]/page.tsx`, `src/app/library/page.tsx`, `src/app/api/projects/[id]/{cover,preview,read,thumbnail}/route.ts`, `src/app/api/download/route.ts` |
| Learning Hub & Legal | `src/app/page.tsx`, `src/app/learn/page.tsx`, `src/app/privacy/page.tsx`, `src/app/returns/page.tsx`, `src/app/terms/page.tsx` |
| Project Studio | `src/app/studio/page.tsx`, `src/app/studio/actions.ts`, `src/app/studio/new/`, `src/app/studio/research/new/`, `src/app/studio/upload/`, `src/app/studio/[id]/page.tsx`, `src/app/studio/[id]/write/[sectionKey]/`, `src/app/api/studio/[workspaceId]/export/route.ts` |
| Supervisor & Admin | `src/app/supervisor/page.tsx`, `src/app/supervisor/[workspaceId]/`, `src/app/supervisor/actions.ts`, `src/app/admin/`, `src/app/admin/actions.ts` |
| Checkout & Webhooks | `src/app/checkout/success/page.tsx`, `src/app/api/checkout/preview/route.ts`, `src/app/api/paystack/`, `src/app/api/mpesa/` |
| SEO & Crawl Control | `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/opengraph-image.tsx`, `next.config.ts`, `public/_headers` |

## 2. Domain Libraries (`src/lib/`)

| Folder | Purpose & Modules |
| --- | --- |
| `src/lib/billing/` | Payments, passes & referrals (`paystack.ts`, `mpesaTill.ts`, `productionPassPlans.ts`, `studentPass.ts`, `readingPasses.ts`, `referrals.ts`, `adminCredits.ts`) |
| `src/lib/supabase/` | Supabase clients (`admin.ts`, `client.ts`, `server.ts`) |
| `src/lib/studio/business-plan/` | KNEC business plan engine (`businessPlanTypes.ts`, `businessPlanProfiles.ts`, `businessPlanMath.ts`, `businessPlanBuilder.ts`, `businessPlanGeneration.ts`, `businessPlanPreliminaries.ts`, `businessPlanDiagrams.ts`, `businessPlanGlossary.ts`, `businessPlanHtml.ts`, `businessPlanDocx.ts`, `businessPlanBrand.ts`) |
| `src/lib/studio/research/` | Research builder & source retrieval (`researchTypes.ts`, `researchData.ts`, `researchDataSnapshot.json`, `researchTopics.ts`, `secondaryTopics.ts`, `researchBuilder.ts`, `researchReferences.ts`, `researchSimilarity.ts`, `researchLibraryRetrieval.ts`, `researchSources.ts`, `researchPdfClient.ts`) |
| `src/lib/studio/quotas/` | Workspace & AI usage limits (`access.ts`, `buildQuota.ts`, `polishQuota.ts`) |
| `src/lib/studio/drafts/` | AI writing helpers, draft upload & guides (`aiEngine.ts`, `draftParser.ts`, `draftRefiner.ts`, `questionGuides.ts`, `topicPolisher.ts`, `rubrics.ts`, `pageBudget.ts`, `sectionOrigin.ts`, `sectionReviewData.ts`, `projectUniqueness.ts`, `projectUniquenessServer.ts`, `sources.ts`, `notebookLmHelper.ts`, `marketplaceListing.ts`) |
| `src/lib/studio/templates/` | Section definitions (`index.ts`, `business.ts`, `research.ts`, `trade.ts`) |
| `src/lib/studio/catalog/` | Presets & catalog (`nutritionVentures.ts`) |
| `src/lib/` (root) | Shared app helpers (`canvasTheme.ts`, `marketplace.ts`, `seo.ts`, `support.ts`) |

## 3. UI Components (`src/components/`)

| Folder | Ownership |
| --- | --- |
| `auth/` | Auth buttons (`GoogleSignInButton.tsx`, etc.) |
| `business-plan/` | Plan correction chat & business-plan widgets |
| `cart/` & `payments/` | Shopping cart & M-Pesa/Paystack checkout modals (`CheckoutPaymentModal.tsx`, `ReadPassButtons.tsx`, `GlobalReadPassCard.tsx`) |
| `layout/` & `ui/` | Institutional `AppShell`, navigation, stat/cover cards, `NoticeModal.tsx` |
| `legal/` | Legal page shell (`LegalPageShell`) |
| `referrals/` | Invite & wallet card (`ReferralInviteCard.tsx`) |
| `reader/` | Interactive web study reader (`WebStudyReader.tsx`) |
| `reviews/` | Interactive 5-star review form (`ProductReviewForm.tsx`) |
| `research/` | Research workbench (`ResearchDesk.tsx`) |
| `studio/` | `StudioWalkthrough`, `UpgradeAccessModal`, grammar/editor widgets |
| `support/` | Multi-channel support modal (`ContactSupportDialog.tsx`) |
| `admin/` | Admin management dialogs & credit forms (`AdminCreditForms.tsx`) |
