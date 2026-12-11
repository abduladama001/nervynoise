import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ChevronDown, Trash2 } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  clearLocalDemoSubmissions,
  getLocalDemoSubmissions,
  submitReaderForm,
} from '../services/editorialService';
import type { LocalDemoSubmission, SubmissionType } from '../types/editorial';
import { EditorialEmptyState } from '../components/EditorialPrimitives';
import { EchoItem, EchoReveal, EchoStagger, TabPanelTransition } from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';

const TAB_CONFIG: Array<{
  type: SubmissionType;
  param: string;
  label: string;
  heading: string;
  prompt: string;
  subjectLabel: string;
  subjectPlaceholder: string;
  bodyLabel: string;
  bodyPlaceholder: string;
}> = [
  {
    type: 'pitch',
    param: 'pitch',
    label: 'Pitch an Article',
    heading: 'Send an Editorial Pitch',
    prompt:
      'Pitch reported features, cultural criticism, essays, or Local Files dispatches. Tell us your core thesis, why it matters now, and what reporting or access you bring.',
    subjectLabel: 'Working Headline *',
    subjectPlaceholder: 'e.g. Why Lagos Night Buses Are Becoming Informal Audio Studios',
    bodyLabel: 'Pitch Outline & Reporting Plan *',
    bodyPlaceholder:
      'Summarize your argument in 2–4 paragraphs, list voices or places you plan to report from, and share any prior clips...',
  },
  {
    type: 'dilemma',
    param: 'dilemma',
    label: 'Reader Dilemma',
    heading: 'Ask The Reflection Desk',
    prompt:
      'Navigating an impossible friendship, family tension, work boundary, or romantic knot? Share the full context. You may publish anonymously.',
    subjectLabel: 'Dilemma Headline *',
    subjectPlaceholder: 'Short headline summarizing your dilemma',
    bodyLabel: 'Full Context *',
    bodyPlaceholder: 'Tell us what happened and the decision you are wrestling with...',
  },
  {
    type: 'mailroom',
    param: 'mailroom',
    label: 'The Mailroom',
    heading: 'Write a Letter to the Editor',
    prompt:
      'Disagree with an essay, add local reporting context, or respond to an issue? Letters enter moderation and may be edited for clarity and length.',
    subjectLabel: 'Subject / Referenced Essay *',
    subjectPlaceholder: 'Which story or issue are you responding to?',
    bodyLabel: 'Your Letter *',
    bodyPlaceholder: 'Write your letter to Nervy Noise...',
  },
  {
    type: 'contributor_application',
    param: 'contributor',
    label: 'Contributor Application',
    heading: 'Join the Contributor Roster',
    prompt:
      'Writers, photographers, illustrators, and editors across Nigeria and the diaspora are welcome to apply.',
    subjectLabel: 'Primary Beat or Discipline *',
    subjectPlaceholder: 'Your primary desk or discipline (e.g. Sports, Tech, Criticism, Photography)',
    bodyLabel: 'Background & Writing Clips *',
    bodyPlaceholder: 'Tell us about your background, cities you cover, and include 2–3 clips...',
  },
  {
    type: 'ranking_nomination',
    param: 'ranking',
    label: 'Ranking Nomination',
    heading: 'Nominate for The Rankings',
    prompt:
      'Think a person, venue, record, book, or cultural moment belongs on our next curated ranking? Make the case.',
    subjectLabel: 'Nominee & Category *',
    subjectPlaceholder: 'Nominee and category',
    bodyLabel: 'Why It Belongs *',
    bodyPlaceholder: 'Why does this deserve a place in The Rankings?',
  },
];

const PITCH_FORMATS = [
  'Reported Feature (1,500–2,500 words)',
  'Essay / Counter-Argument (1,000–1,600 words)',
  'Local Files / Scene Notebook (700–1,200 words)',
  'Critical Review — The Verdict (700–1,100 words)',
] as const;

type SubmitField = 'name' | 'email' | 'subject' | 'body' | 'consent';

interface TabDraft {
  departmentSlug: string;
  pitchFormat: string;
  subject: string;
  body: string;
}

const createInitialDrafts = (): Record<SubmissionType, TabDraft> => ({
  pitch: {
    departmentSlug: 'opinion-desk',
    pitchFormat: PITCH_FORMATS[0],
    subject: '',
    body: '',
  },
  dilemma: {
    departmentSlug: 'the-reflection',
    pitchFormat: PITCH_FORMATS[0],
    subject: '',
    body: '',
  },
  mailroom: {
    departmentSlug: 'opinion-desk',
    pitchFormat: PITCH_FORMATS[0],
    subject: '',
    body: '',
  },
  contributor_application: {
    departmentSlug: 'opinion-desk',
    pitchFormat: PITCH_FORMATS[0],
    subject: '',
    body: '',
  },
  ranking_nomination: {
    departmentSlug: 'the-verdict',
    pitchFormat: PITCH_FORMATS[0],
    subject: '',
    body: '',
  },
});

const SUBMIT_DRAFT_STORAGE_KEY = 'nn-submit-drafts-v1';

interface SavedSubmitSession {
  name: string;
  email: string;
  location: string;
  anonymous: boolean;
  portfolioUrl: string;
  draftsByTab: Record<SubmissionType, TabDraft>;
}

function loadSavedSubmitSession(): SavedSubmitSession {
  const defaults: SavedSubmitSession = {
    name: '',
    email: '',
    location: '',
    anonymous: false,
    portfolioUrl: '',
    draftsByTab: createInitialDrafts(),
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.sessionStorage.getItem(SUBMIT_DRAFT_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedSubmitSession>;
    const baseDrafts = createInitialDrafts();
    const mergedDrafts = { ...baseDrafts };
    if (parsed.draftsByTab && typeof parsed.draftsByTab === 'object') {
      (Object.keys(baseDrafts) as SubmissionType[]).forEach((key) => {
        const entry = parsed.draftsByTab?.[key];
        if (entry && typeof entry === 'object') {
          mergedDrafts[key] = {
            departmentSlug:
              typeof entry.departmentSlug === 'string'
                ? entry.departmentSlug
                : baseDrafts[key].departmentSlug,
            pitchFormat:
              typeof entry.pitchFormat === 'string'
                ? entry.pitchFormat
                : baseDrafts[key].pitchFormat,
            subject: typeof entry.subject === 'string' ? entry.subject : '',
            body: typeof entry.body === 'string' ? entry.body : '',
          };
        }
      });
    }
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      location: typeof parsed.location === 'string' ? parsed.location : '',
      anonymous: Boolean(parsed.anonymous),
      portfolioUrl: typeof parsed.portfolioUrl === 'string' ? parsed.portfolioUrl : '',
      draftsByTab: mergedDrafts,
    };
  } catch {
    return defaults;
  }
}

export function SubmitPage() {
  const { departments } = usePublicationData();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramTab = searchParams.get('tab') || 'pitch';
  const resolvedTab = TAB_CONFIG.find((t) => t.param === paramTab)?.type || 'pitch';

  const [initialSession] = useState<SavedSubmitSession>(() => loadSavedSubmitSession());
  const [activeType, setActiveType] = useState<SubmissionType>(resolvedTab);
  const [name, setName] = useState(initialSession.name);
  const [email, setEmail] = useState(initialSession.email);
  const [location, setLocation] = useState(initialSession.location);
  const [anonymous, setAnonymous] = useState(
    resolvedTab === 'pitch' || resolvedTab === 'contributor_application'
      ? false
      : initialSession.anonymous
  );
  const [draftsByTab, setDraftsByTab] = useState<Record<SubmissionType, TabDraft>>(
    initialSession.draftsByTab
  );
  const [portfolioUrl, setPortfolioUrl] = useState(initialSession.portfolioUrl);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<SubmitField, string>>>({});
  const [localSubmissions, setLocalSubmissions] = useState<LocalDemoSubmission[]>(() =>
    getLocalDemoSubmissions()
  );
  const [localQueueOpen, setLocalQueueOpen] = useState(false);

  useEffect(() => {
    try {
      const payload: SavedSubmitSession = {
        name,
        email,
        location,
        anonymous,
        portfolioUrl,
        draftsByTab,
      };
      window.sessionStorage.setItem(SUBMIT_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [name, email, location, anonymous, portfolioUrl, draftsByTab]);

  const currentDraft = draftsByTab[activeType];
  const { departmentSlug, pitchFormat, subject, body } = currentDraft;

  const updateCurrentDraft = (patch: Partial<TabDraft>) => {
    setDraftsByTab((prev) => ({
      ...prev,
      [activeType]: { ...prev[activeType], ...patch },
    }));
  };

  const clearFieldError = (field: SubmitField) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  useEffect(() => {
    setActiveType(resolvedTab);
  }, [resolvedTab]);

  const currentTab = TAB_CONFIG.find((t) => t.type === activeType) || TAB_CONFIG[0];

  const tabOptions = useMemo(
    () =>
      TAB_CONFIG.map((tab) => ({
        value: tab.type,
        label: tab.label,
      })),
    []
  );

  const handleTabChange = (nextType: SubmissionType) => {
    const tab = TAB_CONFIG.find((t) => t.type === nextType) || TAB_CONFIG[0];
    setActiveType(tab.type);
    setSearchParams({ tab: tab.param });
    setState('idle');
    setFeedback('');
    setFieldErrors({});
    if (tab.type === 'pitch' || tab.type === 'contributor_application') {
      setAnonymous(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');

    const errors: Partial<Record<SubmitField, string>> = {};
    if (!anonymous && !name.trim()) {
      errors.name = 'Please enter your name or select anonymous submission.';
    }
    if (
      (activeType === 'pitch' || activeType === 'contributor_application') &&
      (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    ) {
      errors.email = 'Please enter a valid contact email so our editors can reply.';
    }
    if (subject.trim().length < 3) {
      errors.subject = 'Please provide a subject or headline of at least 3 characters.';
    }
    if (body.trim().length < 15) {
      errors.body = 'Please write at least 15 characters in your message.';
    }
    if (!consent) {
      errors.consent = 'Please confirm editorial review consent before submitting.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setState('error');
      setFeedback('Please check the highlighted fields below before submitting.');
      return;
    }

    setFieldErrors({});
    setState('submitting');
    try {
      const saved = await submitReaderForm({
        type: activeType,
        name: anonymous ? 'Anonymous Reader' : name.trim(),
        email: email.trim(),
        anonymous,
        location: location.trim(),
        departmentSlug:
          activeType === 'pitch' || activeType === 'contributor_application'
            ? departmentSlug
            : undefined,
        format: activeType === 'pitch' ? pitchFormat : undefined,
        subject: subject.trim(),
        body: body.trim(),
        portfolioUrl: portfolioUrl.trim(),
        consentAccepted: consent,
        honeypot,
      });

      setLocalSubmissions((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
      setState('success');
      setFeedback(
        'Received. Your submission has been routed to the editorial moderation queue and saved to your browser receipt tray below. Nothing is published automatically without human review.'
      );
      setName('');
      setEmail('');
      setLocation('');
      updateCurrentDraft({ subject: '', body: '' });
      setPortfolioUrl('');
      setConsent(false);
    } catch (err) {
      setState('error');
      setFeedback(err instanceof Error ? err.message : 'Unable to send submission.');
    }
  };

  const handleClearLocal = () => {
    clearLocalDemoSubmissions();
    setLocalSubmissions([]);
  };

  const allowsAnonymous =
    activeType === 'dilemma' || activeType === 'mailroom' || activeType === 'ranking_nomination';

  useHead({
    title: 'Pitch & Submit — Nervy Noise',
    description:
      'Send article pitches, contributor applications, reader dilemmas, Mailroom letters, and ranking nominations to Nervy Noise.',
    path: '/submit',
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <EchoReveal immediate>
        <header className="pb-5 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Editorial Commissioning &amp; Reader Participation
            </p>
            <span className="hidden sm:inline font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Submissions Desk · Open for Pitches
            </span>
          </div>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl text-[#0C1F1E] dark:text-[#E6EFEC]">
            Pitch &amp; Submit to the Desk
          </h1>
          <p className="mt-2 sm:mt-3 font-serif-body text-base sm:text-lg text-[#4E605D] dark:text-[#8FA6A2]">
            Pitch a reported feature, apply to join the contributor roster, or send a dilemma or
            letter. Every submission enters a private moderation queue for human editorial review.
          </p>
          <div className="mt-3 sm:mt-4 flex flex-wrap gap-4 text-xs font-display font-bold uppercase tracking-wider">
            <Link to="/mailroom" className="editorial-link">
              Visit The Mailroom &amp; Weekly Poll →
            </Link>
            <Link
              to="/policies"
              className="text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B]"
            >
              Read Pitch &amp; Editorial Guidelines →
            </Link>
          </div>
        </header>
      </EchoReveal>

      {/* Clean Submission Type Selector */}
      <div className="mt-4 sm:mt-6 p-3.5 sm:p-5 nn-glass rounded-xl flex flex-col sm:flex-row sm:items-end justify-between gap-3 overflow-hidden min-w-0">
        <div className="flex-1 max-w-md min-w-0">
          <label
            htmlFor="submit-type-select"
            className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
          >
            Submission Type
          </label>
          <select
            id="submit-type-select"
            value={activeType}
            onChange={(e) => handleTabChange(e.target.value as SubmissionType)}
            className="nn-input w-full rounded-xl px-3.5 py-2.5 font-display text-xs sm:text-sm font-semibold min-h-[44px]"
          >
            {tabOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <p className="font-display text-[11px] font-semibold text-[#4E605D] dark:text-[#8FA6A2]">
          Drafts stay saved for this browser session while you browse.
        </p>
      </div>

      {/* Form Panel */}
      <TabPanelTransition tabKey={activeType}>
        <div className="mt-4 sm:mt-6 nn-glass rounded-xl p-4 sm:p-8 overflow-hidden min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              {currentTab.heading}
            </h2>
            <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Editorial Desk Queue
            </span>
          </div>
          <p className="mt-1.5 sm:mt-2 font-serif-body text-sm sm:text-base text-[#4E605D] dark:text-[#8FA6A2] break-words">
            {currentTab.prompt}
          </p>

          {state === 'success' && (
            <div
              role="status"
              className="mt-6 p-5 rounded-xl nn-card-solid border border-[#07524C]/45 dark:border-[#C9A24B]/45 flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-[#07524C] dark:text-[#C9A24B] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-display font-bold text-sm text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Submission Logged · Moderation Queue
                </p>
                <p className="mt-1 font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                  {feedback}
                </p>
              </div>
            </div>
          )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {/* Hidden honeypot */}
          <input
            type="text"
            name="company_website"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          {allowsAnonymous && (
            <div className="flex items-center gap-2.5">
              <input
                id="sub-anonymous"
                type="checkbox"
                checked={anonymous}
                onChange={(e) => {
                  setAnonymous(e.target.checked);
                  if (e.target.checked) clearFieldError('name');
                }}
                className="w-4 h-4 rounded accent-[#07524C] dark:accent-[#C9A24B]"
              />
              <label
                htmlFor="sub-anonymous"
                className="font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] cursor-pointer"
              >
                Publish anonymously (if selected for publication)
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sub-name"
                className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
              >
                Name {anonymous ? '(Optional)' : '*'}
              </label>
              <input
                id="sub-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError('name');
                }}
                disabled={anonymous}
                placeholder={anonymous ? 'Anonymous Reader' : 'Your full name or byline'}
                maxLength={120}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'sub-name-error' : undefined}
                className={`nn-input rounded-xl w-full px-4 py-3 font-display text-sm disabled:opacity-50 ${
                  fieldErrors.name ? '!border-[#DC3322]' : ''
                }`}
              />
              {fieldErrors.name && (
                <p
                  id="sub-name-error"
                  role="alert"
                  className="mt-1 inline-block rounded-md px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] text-xs font-display font-semibold"
                >
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="sub-email"
                className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
              >
                Email{' '}
                {activeType === 'pitch' || activeType === 'contributor_application'
                  ? '* (Private)'
                  : '(Private — Optional)'}
              </label>
              <input
                id="sub-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="you@domain.com"
                maxLength={200}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'sub-email-error' : undefined}
                className={`nn-input rounded-xl w-full px-4 py-3 font-display text-sm ${
                  fieldErrors.email ? '!border-[#DC3322]' : ''
                }`}
              />
              {fieldErrors.email && (
                <p
                  id="sub-email-error"
                  role="alert"
                  className="mt-1 inline-block rounded-md px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] text-xs font-display font-semibold"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>
          </div>

          {(activeType === 'pitch' || activeType === 'contributor_application') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="sub-dept"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
                >
                  Target Department
                </label>
                <select
                  id="sub-dept"
                  value={departmentSlug}
                  onChange={(e) => updateCurrentDraft({ departmentSlug: e.target.value })}
                  className="nn-input rounded-xl w-full px-4 py-3 font-display text-sm"
                >
                  {departments.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name}
                    </option>
                  ))}
                  <option value="open">Open / Editorial Suggestion</option>
                </select>
              </div>

              {activeType === 'pitch' && (
                <div>
                  <label
                    htmlFor="sub-format"
                    className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
                  >
                    Proposed Format & Word Count
                  </label>
                  <select
                    id="sub-format"
                    value={pitchFormat}
                    onChange={(e) => updateCurrentDraft({ pitchFormat: e.target.value })}
                    className="nn-input rounded-xl w-full px-4 py-3 font-display text-sm"
                  >
                    {PITCH_FORMATS.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sub-location"
                className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
              >
                City / Neighborhood (Optional)
              </label>
              <input
                id="sub-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Yaba, Lagos"
                maxLength={120}
                className="nn-input rounded-xl w-full px-4 py-3 font-display text-sm"
              />
            </div>

            {(activeType === 'pitch' || activeType === 'contributor_application') && (
              <div>
                <label
                  htmlFor="sub-portfolio"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
                >
                  Portfolio / Clips URL (Optional)
                </label>
                <input
                  id="sub-portfolio"
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://..."
                  maxLength={400}
                  className="nn-input rounded-xl w-full px-4 py-3 font-display text-sm"
                />
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="sub-subject"
              className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
            >
              {currentTab.subjectLabel}
            </label>
            <input
              id="sub-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => {
                updateCurrentDraft({ subject: e.target.value });
                clearFieldError('subject');
              }}
              placeholder={currentTab.subjectPlaceholder}
              maxLength={220}
              aria-invalid={Boolean(fieldErrors.subject)}
              aria-describedby={fieldErrors.subject ? 'sub-subject-error' : undefined}
              className={`nn-input rounded-xl w-full px-4 py-3 font-display text-sm ${
                fieldErrors.subject ? '!border-[#DC3322]' : ''
              }`}
            />
            {fieldErrors.subject && (
              <p
                id="sub-subject-error"
                role="alert"
                className="mt-1 inline-block rounded-md px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] text-xs font-display font-semibold"
              >
                {fieldErrors.subject}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="sub-body"
                className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]"
              >
                {currentTab.bodyLabel}
              </label>
              <span className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2]">
                {body.length} / 8,000
              </span>
            </div>
            <textarea
              id="sub-body"
              rows={6}
              required
              value={body}
              onChange={(e) => {
                updateCurrentDraft({ body: e.target.value });
                clearFieldError('body');
              }}
              placeholder={currentTab.bodyPlaceholder}
              maxLength={8000}
              aria-invalid={Boolean(fieldErrors.body)}
              aria-describedby={fieldErrors.body ? 'sub-body-error' : undefined}
              className={`nn-input rounded-xl w-full px-4 py-3 font-serif-body text-base ${
                fieldErrors.body ? '!border-[#DC3322]' : ''
              }`}
            />
            {fieldErrors.body && (
              <p
                id="sub-body-error"
                role="alert"
                className="mt-1 inline-block rounded-md px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] text-xs font-display font-semibold"
              >
                {fieldErrors.body}
              </p>
            )}
          </div>

          <div>
            <label className="flex items-start gap-2.5 cursor-pointer text-xs font-serif-body text-[#4E605D] dark:text-[#8FA6A2]">
              <input
                id="sub-consent"
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  clearFieldError('consent');
                }}
                aria-invalid={Boolean(fieldErrors.consent)}
                aria-describedby={fieldErrors.consent ? 'sub-consent-error' : undefined}
                className="mt-0.5 w-4 h-4 rounded accent-[#07524C] dark:accent-[#C9A24B] shrink-0"
              />
              <span>
                I grant Nervy Noise permission to review and, if selected, edit this submission for
                publication under our Editorial Policies.
              </span>
            </label>
            {fieldErrors.consent && (
              <p
                id="sub-consent-error"
                role="alert"
                className="mt-1 inline-block rounded-md px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] text-xs font-display font-semibold"
              >
                {fieldErrors.consent}
              </p>
            )}
          </div>

          {state === 'error' && feedback && (
            <p role="alert" className="rounded-xl px-3 py-2 bg-[#DC3322] text-[#FFFFFF] text-xs font-display font-bold">
              {feedback}
            </p>
          )}

          <button
            type="submit"
            disabled={state === 'submitting'}
            className="px-6 py-3.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] shadow-sm disabled:opacity-50 min-h-[44px]"
          >
            {state === 'submitting' ? 'Submitting...' : `Submit ${currentTab.label}`}
          </button>
        </form>
        </div>
      </TabPanelTransition>

      {/* Locally Stored Demo Submissions Preview (Collapsible on mobile) */}
      <section className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-5">
          <button
            type="button"
            aria-expanded={localQueueOpen}
            onClick={() => setLocalQueueOpen((v) => !v)}
            className="md:hidden w-full flex items-center justify-between gap-3 nn-glass rounded-xl px-4 py-3 text-left min-h-[48px]"
          >
            <div>
              <span className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                Saved on This Device · Draft Receipts
              </span>
              <span className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC]">
                Your Submission Receipts ({localSubmissions.length})
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#07524C] dark:text-[#C9A24B] transition-transform duration-200 ${
                localQueueOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <div className="hidden md:block">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Saved on This Device · Draft Receipts
            </p>
            <h2 className="mt-1 font-display font-bold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]">
              Your Submission Receipts ({localSubmissions.length})
            </h2>
          </div>

          {localSubmissions.length > 0 && (
            <button
              type="button"
              onClick={handleClearLocal}
              className={`${
                localQueueOpen ? 'inline-flex' : 'hidden md:inline-flex'
              } nn-glass nn-card-interactive rounded-xl items-center gap-1.5 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#DC3322] hover:text-[#07524C] dark:hover:border-[#FF5A45] dark:hover:text-[#FF5A45] min-h-[40px]`}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear Receipt History
            </button>
          )}
        </div>

        <div className={localQueueOpen ? 'block' : 'hidden md:block'}>
          {localSubmissions.length === 0 ? (
            <EditorialEmptyState
              compact
              mark="n"
              eyebrow="Submission Tray Empty"
              title="No submission receipts saved in this browser yet."
              description="When you send a pitch, dilemma, or letter above, a copy is saved here on your device so you can keep a personal record."
            />
          ) : (
            <EchoStagger className="space-y-4">
              {localSubmissions.map((item) => (
                <EchoItem key={item.id}>
                  <article className="nn-glass rounded-xl p-4 sm:p-5 space-y-2 overflow-hidden min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em]">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E]">
                        {item.type.replace('_', ' ')}
                        {item.departmentSlug ? ` · ${item.departmentSlug}` : ''}
                      </span>
                      <span className="text-[#07524C] dark:text-[#C9A24B]">
                        Queued · Copy Saved on Device
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                      {item.subject}
                    </h3>
                    <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                      {item.body}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-display text-[#4E605D] dark:text-[#8FA6A2]">
                      <span className="break-words">From: {item.name}</span>
                      {item.location && <span className="break-words">· {item.location}</span>}
                      {item.format && <span className="break-words">· {item.format}</span>}
                      <span className="font-mono-tabular">
                        · {item.createdAt.slice(0, 10)}
                      </span>
                    </div>
                  </article>
                </EchoItem>
              ))}
            </EchoStagger>
          )}
        </div>
      </section>
    </div>
  );
}
