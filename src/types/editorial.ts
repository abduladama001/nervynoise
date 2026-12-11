export type UserRole = 'super_admin' | 'editor' | 'contributor' | 'reader';

export type ArticleStatus =
  | 'draft'
  | 'in_editing'
  | 'ready_for_review'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'archived';

export type IssueStatus = 'draft' | 'published' | 'archived';

export type ReviewSubjectType =
  | 'Album'
  | 'Film'
  | 'Book'
  | 'Exhibition'
  | 'Restaurant'
  | 'Tech'
  | 'Series';

export type SubmissionType =
  | 'dilemma'
  | 'mailroom'
  | 'pitch'
  | 'contributor_application'
  | 'ranking_nomination';

export type SubmissionStatus = 'pending' | 'in_review' | 'accepted' | 'declined';

export type EditorReviewStatus = 'new' | 'in_review' | 'accepted' | 'declined';

export type MembershipTier = 'free' | 'fiction_member' | 'patron';
export type MembershipStatus = 'active' | 'grace' | 'cancelled' | 'expired';
export type MembershipSource = 'editorial_pass' | 'paystack' | 'stripe';
export type NewsletterCadence = 'sunday_dispatch' | 'issue_alerts' | 'fiction_drops';

export interface ReaderMembership {
  uid: string;
  email: string;
  tier: MembershipTier;
  status: MembershipStatus;
  source: MembershipSource;
  planLabel?: string;
  providerCustomerId?: string;
  providerReference?: string;
  expiresAt?: string;
  grantedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReadingProgressMapEntry {
  percent: number;
  updatedAt: string;
}

export interface ReaderLibrary {
  uid: string;
  savedSlugs: string[];
  readingProgress?: Record<string, ReadingProgressMapEntry>;
  newsletterCadence: NewsletterCadence;
  newsletterOptIn: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ArticleBodyRecord {
  articleId: string;
  slug: string;
  fullBody: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentPlanSpec {
  id: 'fiction_monthly' | 'fiction_annual' | 'patron_annual';
  tier: 'fiction_member' | 'patron';
  label: string;
  description: string;
  ngnDisplay: string;
  usdDisplay: string;
  ngnKobo: number;
  usdCents: number;
  durationDays: number;
}

export interface UserAccount {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  contributorSlug?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Department {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  franchise?: string;
  accentColor: string;
  order: number;
  coverImage?: string;
  updatedAt?: unknown;
}

export interface Contributor {
  slug: string;
  name: string;
  roleTitle: string;
  bio: string;
  location?: string;
  avatarUrl?: string;
  socialHandle?: string;
  isSpotlight: boolean;
  isDemo: boolean;
  uid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const EDITORIAL_MOODS = [
  'Late-Night Lagos',
  'Quiet Sunday Read',
  'Sharp Argument',
  '5-Minute Quick Hit',
  'Scene Notebook',
] as const;

export type EditorialMood = (typeof EDITORIAL_MOODS)[number];

export interface ArticleVoiceNote {
  speaker: string;
  durationSec: number;
  summary: string;
  transcript: string;
  audioUrl?: string;
}

export interface ArticleFieldNote {
  id: string;
  label: string;
  note: string;
}

export interface ArticleListeningTrack {
  title: string;
  artist: string;
  duration: string;
  note?: string;
}

export interface ArticleListeningPairing {
  title: string;
  curatorNote: string;
  tracks: ArticleListeningTrack[];
}

export interface ArticleEditorChecklist {
  factChecked?: boolean;
  copyEdited?: boolean;
  rightsCleared?: boolean;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  deck: string;
  departmentSlug: string;
  franchise?: string;
  authorSlug: string;
  authorName: string;
  authorUid: string;
  issueNumber?: number | null;
  status: ArticleStatus;
  featured: boolean;
  heroImage?: string;
  imageCredit?: string;
  imageAlt?: string;
  body: string;
  pullQuotes?: string[];
  references?: string[];
  correctionNote?: string;
  tags?: string[];
  moods?: string[];
  city?: string;
  voiceNote?: ArticleVoiceNote;
  fieldNotes?: ArticleFieldNote[];
  listeningPairing?: ArticleListeningPairing;
  editorChecklist?: ArticleEditorChecklist;
  readingTimeMinutes: number;
  accessTier?: 'free' | 'members';
  isFiction?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  isDemo: boolean;
  publishedAt?: string;
  scheduledFor?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ArticleReactionKey = 'convinced' | 'other_side' | 'hit_close';

export interface ArticleReactionCounts {
  slug: string;
  convinced: number;
  other_side: number;
  hit_close: number;
  updatedAt?: unknown;
}

export interface EditorialActivityEvent {
  id: string;
  actorEmail: string;
  actorUid: string;
  action: string;
  targetType:
    | 'article'
    | 'issue'
    | 'submission'
    | 'task'
    | 'settings'
    | 'role'
    | 'dilemma'
    | 'review'
    | 'membership';
  targetId: string;
  targetTitle: string;
  details?: string;
  createdAt?: unknown;
}

export type ProductionStage =
  | 'pitched'
  | 'assigned'
  | 'drafting'
  | 'editing'
  | 'fact_check'
  | 'ready'
  | 'published';

export interface EditorialTask {
  id: string;
  title: string;
  departmentSlug: string;
  assigneeName: string;
  stage: ProductionStage;
  priority: 'standard' | 'urgent';
  targetDate?: string;
  issueNumber?: number | null;
  notes?: string;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Issue {
  id: string;
  number: number;
  title: string;
  theme: string;
  subtitle?: string;
  description: string;
  editorsNote?: string;
  coverImage: string;
  pdfUrl?: string;
  pdfFileName?: string;
  tableOfContents?: string[];
  status: IssueStatus;
  isInaugural: boolean;
  isDemo: boolean;
  publishedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  slug: string;
  title: string;
  subjectType: ReviewSubjectType;
  creator: string;
  verdictSummary: string;
  standoutLine?: string;
  score: number;
  body: string;
  heroImage?: string;
  authorSlug: string;
  authorName: string;
  status: 'draft' | 'published' | 'archived';
  isDemo: boolean;
  publishedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RankingEntry {
  rank: number;
  title: string;
  subtitle: string;
  note: string;
  movement?: 'up' | 'down' | 'new' | 'steady';
}

export interface Ranking {
  id: string;
  slug: string;
  title: string;
  deck: string;
  departmentSlug?: string;
  entries: RankingEntry[];
  status: 'draft' | 'published' | 'archived';
  isDemo: boolean;
  publishedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Dilemma {
  id: string;
  title: string;
  question: string;
  submittedByLabel: string;
  editorialReply?: string;
  status: 'pending' | 'published' | 'archived';
  allowReplies: boolean;
  isDemo: boolean;
  publishedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DilemmaReply {
  id: string;
  dilemmaId: string;
  authorLabel: string;
  body: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface Poll {
  id: string;
  question: string;
  departmentSlug?: string;
  options: PollOption[];
  status: 'active' | 'closed';
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Submission {
  id: string;
  type: SubmissionType;
  name: string;
  email?: string;
  anonymous: boolean;
  location?: string;
  subject: string;
  body: string;
  portfolioUrl?: string;
  consentAccepted: boolean;
  status: SubmissionStatus;
  editorialNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MailroomLetter {
  id: string;
  authorLabel: string;
  location?: string;
  anonymous: boolean;
  category: 'Essay Response' | 'Correction / Context' | 'City Dispatch';
  referencedStorySlug?: string;
  referencedStoryTitle?: string;
  subject: string;
  body: string;
  editorialReply?: string;
  publishedAt: string;
  isDemo: boolean;
  storedLocally?: boolean;
  reviewStatus?: EditorReviewStatus;
  reviewNote?: string;
  reviewedAt?: string;
}

export interface LocalDemoSubmission {
  id: string;
  type: SubmissionType;
  name: string;
  location?: string;
  anonymous: boolean;
  departmentSlug?: string;
  format?: string;
  subject: string;
  body: string;
  portfolioUrl?: string;
  createdAt: string;
  status: 'demo_queued';
  reviewStatus?: EditorReviewStatus;
  reviewNote?: string;
  reviewedAt?: string;
  isDemo: true;
}

export interface LocalNewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  cadence: NewsletterCadence;
  provider: 'editorial-desk' | 'webhook' | 'mock-local';
  firestoreSaved?: boolean;
  createdAt: string;
  isDemo?: boolean;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  uid?: string;
  cadence?: NewsletterCadence;
  consentAccepted: boolean;
  status: 'active' | 'unsubscribed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaAsset {
  id: string;
  title: string;
  url: string;
  mimeType: string;
  kind: 'image' | 'pdf';
  credit?: string;
  altText?: string;
  sizeBytes?: number;
  uploadedByUid: string;
  createdAt?: unknown;
}

export interface PublicationSettings {
  announcementText?: string;
  announcementLink?: string;
  announcementActive: boolean;
  whatsappChannelUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  xUrl?: string;
  contactEmail?: string;
  newsletterProvider?: string;
  updatedAt?: unknown;
}

// Blueprint-synchronized volumetric limits
export const FIELD_LIMITS = {
  idMax: 128,
  slugMax: 140,
  titleMax: 220,
  deckMax: 450,
  bodyMax: 60000,
  shortTextMax: 200,
  urlMax: 600,
  emailMax: 200,
  submissionBodyMax: 8000,
  replyBodyMax: 1500,
  tagsMax: 8,
  pullQuotesMax: 6,
  referencesMax: 20,
} as const;

export const SLUG_PATTERN = /^[a-z0-9-]+$/;

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, FIELD_LIMITS.slugMax);
}

export function sanitizeUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed.slice(0, FIELD_LIMITS.urlMax);
  }
  return '';
}

export function clampString(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export function estimateReadingTime(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.min(120, Math.ceil(words / 220)));
}
