export type UserRole = "student" | "admin" | "supervisor";
export type TrainerStatus = "pending" | "approved" | "suspended";
export type ContentStatus = "draft" | "pending_review" | "published" | "rejected";
export type MarketplaceMaterialType = "lecture_notes" | "past_paper" | "study_guide" | "reference_book" | "business_plan" | "technical_project" | "research_project" | "other";
export type OrderStatus = "pending" | "paid" | "failed";

export type AiMode = "off" | "feedback_only" | "feedback_and_polish";
export type WorkspaceType = "trade_fabrication" | "research_secondary" | "business_plan";
export type WorkspaceMode = "sandbox" | "production";
export type WorkspaceAccessPlan = "sandbox_free" | "production_export" | "production_pass" | "legacy";
export type WorkspaceLevel = "craft" | "diploma";
export type WorkspaceStatus = "ideation" | "proposal_pending" | "approved" | "submitted" | "closed";
export type FinalProjectStatus = "not_submitted" | "pending_review" | "approved" | "changes_requested";
export type SectionPhase = "proposal" | "project";
export type SectionStatus = "empty" | "draft" | "reviewed" | "final";
export type AiEventKind =
  | "coach_question"
  | "rubric_feedback"
  | "language_suggestion"
  | "example_other_topic"
  | "mock_defence"
  | "reference_check"
  | "topic_suggestions";
export type ReviewStatus = "approved" | "changes_requested" | "comment";

export interface Institution {
  id: string;
  name: string;
  code: string | null;
  ai_mode: AiMode;
  created_at: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  course: string | null;
  level: string | null;
  institution: string | null;
  admission_number: string | null;
  institution_id: string | null;
  referral_code?: string | null;
  referred_by?: string | null;
  wallet_credits_kes?: number;
  bonus_polish_credits?: number;
  archived_at?: string | null;
  created_at: string;
  institutions?: Institution | null;
}

export interface TrainerProfile {
  user_id: string;
  bio: string | null;
  subjects: string[] | null;
  status: TrainerStatus;
  paystack_subaccount_code: string | null;
  approved_at: string | null;
  profiles?: UserProfile | null;
}

export interface Project {
  id: string;
  trainer_id: string;
  title: string;
  description: string | null;
  category: string | null;
  material_type: MarketplaceMaterialType;
  cover_path: string | null;
  thumbnail_path?: string | null;
  page_count?: number | null;
  price_kes: number;
  original_price_kes?: number | null;
  file_path: string;
  preview_path: string | null;
  download_count?: number;
  status: ContentStatus;
  created_at: string;
  profiles?: {
    full_name: string;
  } | null;
  project_reviews?: { rating: number; comment?: string }[];
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  body: string | null;
  video_url: string | null;
  position: number;
  is_free: boolean;
  created_at: string;
}

export interface Module {
  id: string;
  trainer_id: string;
  title: string;
  description: string | null;
  position: number;
  status: ContentStatus;
  created_at: string;
  lessons?: Lesson[];
  profiles?: {
    full_name: string;
  } | null;
}

export interface Order {
  id: string;
  student_id: string | null;
  project_id: string;
  trainer_id: string;
  amount_kes: number;
  commission_kes: number;
  trainer_share_kes: number;
  paystack_reference: string;
  buyer_email?: string | null;
  buyer_phone?: string | null;
  status: OrderStatus;
  paid_at: string | null;
  created_at: string;
}

export interface ContentReport {
  id: string;
  reporter_id: string | null;
  project_id: string | null;
  lesson_id: string | null;
  reason: string;
  created_at: string;
}

export interface PlatformSettings {
  id: number;
  commission_percent: number;
  production_export_kes?: number;
  production_pass_7d_kes?: number;
  production_pass_30d_kes?: number;
  production_pass_90d_kes?: number;
  referral_reward_kes?: number;
  referral_bonus_polishes?: number;
  referral_min_order_kes?: number;
  notebook_research_url?: string | null;
  notebook_fabrication_url?: string | null;
  notebook_business_url?: string | null;
}

export interface LessonProgress {
  user_id: string;
  lesson_id: string;
  completed_at: string;
}

export interface ModuleAccess {
  user_id: string;
  module_id: string;
  granted_by: "purchase" | "institution" | "admin";
  created_at: string;
}

export interface TopicBankItem {
  id: string;
  area: string;
  title: string;
  workspace_type: WorkspaceType;
  suggested_indicators: string | null;
  suggested_sources: string | null;
  course_tags: string[] | null;
  active: boolean;
}

export interface ProjectWorkspace {
  id: string;
  student_id: string;
  supervisor_id: string | null;
  institution_id: string | null;
  workspace_type: WorkspaceType;
  workspace_mode: WorkspaceMode;
  access_plan: WorkspaceAccessPlan;
  access_expires_at: string | null;
  level: WorkspaceLevel;
  course: string;
  title: string | null;
  problem_area: string | null;
  business_plan_specs?: Record<string, unknown> | null;
  student_evidence?: StudentEvidencePacket | null;
  project_fingerprint?: string | null;
  uniqueness_status?: "unreviewed" | "clear" | "review" | "blocked";
  uniqueness_score?: number | null;
  uniqueness_matches?: ProjectUniquenessMatch[] | null;
  status: WorkspaceStatus;
  final_project_status: FinalProjectStatus;
  final_project_submitted_at: string | null;
  final_project_approved_at: string | null;
  marketplace_price_kes: number | null;
  approved_at: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
  student?: UserProfile | null;
  supervisor?: UserProfile | null;
  institution?: Institution | null;
  workspace_sections?: WorkspaceSection[];
}

export interface StudentEvidencePacket {
  researchNotes?: string;
  localContext?: string;
  evidenceGap?: string;
  sources?: string[];
}

export interface ProjectUniquenessMatch {
  workspaceId: string;
  title: string | null;
  score: number;
  band: "review" | "blocked";
}

export interface WorkspaceSection {
  id: string;
  workspace_id: string;
  section_key: string;
  phase: SectionPhase;
  position: number;
  current_text: string;
  status: SectionStatus;
  ai_accepted_chars: number;
  updated_at: string;
}

export interface SectionVersion {
  id: string;
  section_id: string;
  text: string;
  source: "student_typed" | "student_accepted_suggestion" | "ai_generated_draft";
  ai_chars_accepted: number;
  created_at: string;
}

export interface AiEvent {
  id: string;
  workspace_id: string;
  section_id: string | null;
  user_id: string;
  kind: AiEventKind;
  student_input: string | null;
  response: Record<string, unknown>;
  suggestions_accepted: number;
  suggestions_total: number;
  model: string | null;
  tokens_in: number | null;
  tokens_out: number | null;
  created_at: string;
}

export interface DataPoint {
  id: string;
  workspace_id: string;
  indicator: string;
  value: number;
  unit: string;
  survey_year: number;
  source_title: string;
  source_publisher: string;
  source_location: string;
  source_url: string;
  accessed_on: string;
  verified_against_original: boolean;
  created_at: string;
}

export type ResearchSourceScope = "global" | "workspace";
export type ResearchSourceOrigin = "admin" | "supervisor" | "student";
export type ResearchSourceStatus = "pending_review" | "verified" | "rejected";
export type ResearchSourceExtractionStatus = "pending" | "ready" | "failed";

export interface ResearchSource {
  id: string;
  workspace_id: string | null;
  institution_id: string | null;
  uploaded_by: string;
  reviewed_by: string | null;
  scope: ResearchSourceScope;
  origin: ResearchSourceOrigin;
  status: ResearchSourceStatus;
  extraction_status: ResearchSourceExtractionStatus;
  title: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  page_count: number | null;
  extracted_text?: string | null;
  extraction_error?: string | null;
  review_note?: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  uploader?: { full_name?: string | null } | null;
}

export interface ProjectLogEntry {
  id: string;
  workspace_id: string;
  entry_date: string;
  activity: string;
  problems: string | null;
  supervisor_comment: string | null;
  auto_generated: boolean;
  student_signed_at: string | null;
  supervisor_signed_at: string | null;
  created_at: string;
}

export interface SupervisorReview {
  id: string;
  workspace_id: string;
  section_id: string | null;
  supervisor_id: string;
  status: ReviewStatus;
  review_stage: "topic_or_chapters" | "final_project";
  comment: string;
  created_at: string;
}

export type SectionReviewKind = "correction" | "evidence" | "question" | "structure";
export type SectionReviewStatus = "open" | "answered" | "resolved";

export interface SectionReviewReply {
  id: string;
  thread_id: string;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  body: string;
  created_at: string;
}

export interface SectionReviewThread {
  id: string;
  workspace_id: string;
  section_id: string;
  section_key: string;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  quoted_text: string;
  context_before: string;
  context_after: string;
  section_updated_at: string;
  kind: SectionReviewKind;
  body: string;
  suggested_text: string | null;
  status: SectionReviewStatus;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  replies: SectionReviewReply[];
}
