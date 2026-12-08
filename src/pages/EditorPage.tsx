import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  getLocalDemoSubmissions,
  getLocalMailroomLetters,
  seedDemoReviewQueueSamples,
  updateLocalMailroomLetterStatus,
  updateLocalSubmissionStatus,
} from '../services/editorialService';
import type {
  EditorReviewStatus,
  LocalDemoSubmission,
  MailroomLetter,
} from '../types/editorial';
import {
  AccessibleFilterBar,
  ClearableSearchInput,
  EditorialEmptyState,
} from '../components/EditorialPrimitives';
import { EchoItem, EchoReveal, EchoStagger } from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';

// SWAP: Gate /editor behind real Firebase Auth + staff role claims or move into AdminPage before production launch.
// This standalone /editor route is intentionally unauthenticated DEMO ONLY software using local browser storage.

type QueueKindFilter = 'all' | 'submissions' | 'letters';
type QueueStatusFilter = 'all' | EditorReviewStatus;

const STATUS_LABELS: Record<EditorReviewStatus, string> = {
  new: 'New',
  in_review: 'In Review',
  accepted: 'Accepted',
  declined: 'Declined',
};

const ALL_REVIEW_STATUSES: EditorReviewStatus[] = [
  'new',
  'in_review',
  'accepted',
  'declined',
];

export function EditorPage() {
  const [submissions, setSubmissions] = useState<LocalDemoSubmission[]>(() =>
    getLocalDemoSubmissions()
  );
  const [letters, setLetters] = useState<MailroomLetter[]>(() => getLocalMailroomLetters());
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [kindFilter, setKindFilter] = useState<QueueKindFilter>('all');
  const [statusFilter, setStatusFilter] = useState<QueueStatusFilter>('all');
  const [queryText, setQueryText] = useState('');
  const [feedback, setFeedback] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useHead({
    title: 'Demo Review Queue — Nervy Noise',
    description:
      'Demonstration-only local triage queue for contributor submissions and Mailroom letters.',
    path: '/editor',
    noIndex: true,
  });

  const reloadLocal = () => {
    setSubmissions(getLocalDemoSubmissions());
    setLetters(getLocalMailroomLetters());
  };

  // SWAP: Replace localStorage mutation with authenticated CMS backend API calls (e.g. Firestore /submissions & /mailroom).
  const handleSubmissionStatus = (id: string, nextStatus: EditorReviewStatus) => {
    const updated = updateLocalSubmissionStatus(id, nextStatus, notesDraft[id]);
    setSubmissions(updated);
    setFeedback(`Submission status changed to "${STATUS_LABELS[nextStatus]}" (Demo Only · local browser storage).`);
  };

  // SWAP: Replace localStorage Mailroom letter triage with authenticated Firestore/CMS workflow updates.
  const handleLetterStatus = (id: string, nextStatus: EditorReviewStatus) => {
    const updated = updateLocalMailroomLetterStatus(id, nextStatus, notesDraft[id]);
    setLetters(updated);
    setFeedback(`Mailroom letter marked "${STATUS_LABELS[nextStatus]}" (Demo Only · local browser storage).`);
  };

  const handleSeedSamples = () => {
    seedDemoReviewQueueSamples();
    reloadLocal();
    setFeedback('Loaded sample submissions and Mailroom correspondence into your local queue.');
  };

  type UnifiedItem =
    | {
        kind: 'submission';
        id: string;
        title: string;
        body: string;
        badge: string;
        author: string;
        location?: string;
        date: string;
        status: EditorReviewStatus;
        reviewNote?: string;
        raw: LocalDemoSubmission;
      }
    | {
        kind: 'letter';
        id: string;
        title: string;
        body: string;
        badge: string;
        author: string;
        location?: string;
        date: string;
        status: EditorReviewStatus;
        reviewNote?: string;
        raw: MailroomLetter;
      };

  const unifiedItems: UnifiedItem[] = useMemo(() => {
    const subItems: UnifiedItem[] = submissions.map((s) => ({
      kind: 'submission',
      id: s.id,
      title: s.subject,
      body: s.body,
      badge: s.type.replace(/_/g, ' '),
      author: s.name,
      location: s.location,
      date: s.createdAt.slice(0, 10),
      status: s.reviewStatus || 'new',
      reviewNote: s.reviewNote,
      raw: s,
    }));

    const letterItems: UnifiedItem[] = letters.map((l) => ({
      kind: 'letter',
      id: l.id,
      title: l.subject,
      body: l.body,
      badge: `Mailroom · ${l.category}`,
      author: l.authorLabel,
      location: l.location,
      date: l.publishedAt,
      status: l.reviewStatus || 'new',
      reviewNote: l.reviewNote,
      raw: l,
    }));

    return [...subItems, ...letterItems].sort((a, b) => b.date.localeCompare(a.date));
  }, [submissions, letters]);

  const filteredItems = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return unifiedItems.filter((item) => {
      if (kindFilter === 'submissions' && item.kind !== 'submission') return false;
      if (kindFilter === 'letters' && item.kind !== 'letter') return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay = [item.title, item.body, item.author, item.badge, item.location || '']
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [unifiedItems, kindFilter, statusFilter, queryText]);

  const kindOptions = useMemo(
    () => [
      { value: 'all' as const, label: 'All Queue', count: unifiedItems.length },
      { value: 'submissions' as const, label: 'Submissions', count: submissions.length },
      { value: 'letters' as const, label: 'Mailroom Letters', count: letters.length },
    ],
    [unifiedItems.length, submissions.length, letters.length]
  );

  const statusOptions = useMemo(
    () => [
      { value: 'all' as const, label: 'All Statuses', count: unifiedItems.length },
      ...ALL_REVIEW_STATUSES.map((st) => ({
        value: st,
        label: STATUS_LABELS[st],
        count: unifiedItems.filter((i) => i.status === st).length,
      })),
    ],
    [unifiedItems]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-8">
      {/* Prominent Demo Only · No Security Notice */}
      <EchoReveal immediate>
        <div
          role="note"
          aria-label="Demo mode notice"
          className="nn-glass rounded-xl border-2 border-[#DC3322]/70 dark:border-[#FF5A45]/70 p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 overflow-hidden min-w-0"
        >
          <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
            <ShieldAlert
              className="w-5 h-5 text-[#DC3322] dark:text-[#FF5A45] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <p className="inline-block px-2.5 py-0.5 rounded-md bg-[#DC3322] text-[#FFFFFF] font-display text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em]">
                Demo Only · Local Browser Storage Only
              </p>
              <p className="hidden sm:block font-serif-body text-sm text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                This triage workspace reads and updates locally stored contributor submissions and
                Mailroom letters in your browser. It has no login gate and does not modify Firestore.
              </p>
              <p className="sm:hidden font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC] break-words">
                Updates stay local in this browser without affecting Firestore.
              </p>
            </div>
          </div>
          <Link
            to="/admin"
            className="w-full md:w-auto text-center px-4 py-2.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all min-h-[44px] inline-flex items-center justify-center"
          >
            Open Protected CMS (/admin) →
          </Link>
        </div>
      </EchoReveal>

      <EchoReveal immediate delay={0.05}>
        <header className="pb-5 sm:pb-6 border-b border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
              Editorial Triage Prototype (Demo Only)
            </p>
            <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              Demo Review Queue
            </h1>
            <p className="mt-1.5 sm:mt-2 font-serif-body text-sm sm:text-base text-[#465653] dark:text-[#9CB2AC] max-w-2xl">
              Review pitches, dilemmas, contributor applications, and Mailroom letters saved via
              <Link to="/submit" className="editorial-link mx-1">
                /submit
              </Link>
              or
              <Link to="/mailroom" className="editorial-link ml-1">
                /mailroom
              </Link>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={handleSeedSamples}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl nn-glass font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] active:scale-[0.98] transition-all min-h-[44px] shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Load Sample Queue Items
          </button>
        </header>
      </EchoReveal>

      {/* Filters */}
      <section aria-label="Filter demo review queue" className="nn-glass rounded-xl p-4 sm:p-5 space-y-3 sm:space-y-4 overflow-hidden min-w-0">
        <div className="flex items-center gap-2.5 md:hidden">
          <ClearableSearchInput
            id="editor-queue-search-mobile"
            label="Search review queue items"
            value={queryText}
            onChange={setQueryText}
            placeholder="Search subject, writer, city..."
            compact
            className="flex-1"
          />
          <button
            type="button"
            aria-expanded={mobileFiltersOpen}
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-display text-xs font-bold uppercase tracking-wider min-h-[44px] whitespace-nowrap shrink-0 transition-colors ${
              mobileFiltersOpen || kindFilter !== 'all' || statusFilter !== 'all'
                ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E]'
                : 'bg-[#F6F2EA]/80 dark:bg-[#102826]/80 text-[#0C1F1E] dark:text-[#E6EFEC]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Filter
          </button>
        </div>

        <div className={`${mobileFiltersOpen ? 'block' : 'hidden md:block'} space-y-3 sm:space-y-4`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <AccessibleFilterBar
              label="Filter queue by entry source"
              options={kindOptions}
              value={kindFilter}
              onChange={setKindFilter}
              accent="petrol"
            />

            <ClearableSearchInput
              id="editor-queue-search"
              label="Search review queue items"
              value={queryText}
              onChange={setQueryText}
              placeholder="Search subject, writer, city..."
              compact
              className="hidden md:block w-full sm:w-72"
            />
          </div>

          <AccessibleFilterBar
            label="Filter queue by editorial triage status"
            options={statusOptions}
            value={statusFilter}
            onChange={setStatusFilter}
            compact
          />
        </div>
      </section>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className="p-3.5 rounded-xl nn-glass font-display text-xs font-bold text-[#07524C] dark:text-[#FFC45B] break-words"
        >
          {feedback}
        </p>
      )}

      {/* Queue List */}
      {unifiedItems.length === 0 ? (
        <EditorialEmptyState
          mark="nn"
          eyebrow="Demo Queue Empty"
          title="No local submissions or Mailroom letters saved yet."
          description="Submit an entry on /submit or /mailroom, or load sample queue items to test status transitions."
          onReset={handleSeedSamples}
          resetLabel="Load Sample Queue Items"
          actionTo="/submit"
          actionLabel="Open /submit"
        />
      ) : filteredItems.length === 0 ? (
        <EditorialEmptyState
          mark="n"
          eyebrow="Filter Empty"
          title="No queue items match these filters."
          description="Clear the source, status, or keyword filter to see all saved submissions and Mailroom letters."
          onReset={() => {
            setKindFilter('all');
            setStatusFilter('all');
            setQueryText('');
          }}
          resetLabel="Reset Queue Filters"
        />
      ) : (
        <EchoStagger className="space-y-4 sm:space-y-5">
          {filteredItems.map((item) => (
            <EchoItem key={`${item.kind}-${item.id}`}>
              <article className="nn-glass rounded-xl p-4 sm:p-6 space-y-3 sm:space-y-4 overflow-hidden min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em]">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-[#07524C] dark:text-[#FFC45B] break-words">{item.badge}</span>
                    <span className="text-[#465653] dark:text-[#9CB2AC]" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={
                        item.status === 'accepted'
                          ? 'text-[#07524C] dark:text-[#FFC45B]'
                          : item.status === 'declined'
                            ? 'px-2 py-0.5 rounded-md bg-[#DC3322] text-[#FFFFFF]'
                            : 'text-[#465653] dark:text-[#9CB2AC]'
                      }
                    >
                      Status: {STATUS_LABELS[item.status]}
                    </span>
                  </div>
                  <span className="font-mono-tabular text-[#465653] dark:text-[#9CB2AC] break-words">
                    {item.author}
                    {item.location ? ` · ${item.location}` : ''} · {item.date}
                  </span>
                </div>

                <h2 className="font-display font-extrabold text-lg sm:text-2xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  {item.title}
                </h2>

                <p className="font-serif-body text-sm sm:text-base text-[#0C1F1E]/90 dark:text-[#E6EFEC]/90 leading-relaxed whitespace-pre-line break-words">
                  {item.body}
                </p>

                <div className="pt-3 sm:pt-4 border-t border-[#0C1F1E]/18 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
                  <div className="flex-1 min-w-0">
                    <label htmlFor={`note-${item.id}`} className="sr-only">
                      Editorial note for {item.title}
                    </label>
                    <input
                      id={`note-${item.id}`}
                      type="text"
                      value={notesDraft[item.id] ?? item.reviewNote ?? ''}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Add local editorial triage note (optional)..."
                      className="w-full nn-input rounded-xl px-3.5 py-2.5 font-display text-xs min-h-[44px]"
                    />
                  </div>

                  <div
                    role="group"
                    aria-label={`Change status for ${item.title}`}
                    className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0"
                  >
                    {ALL_REVIEW_STATUSES.map((st) => {
                      const active = item.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            item.kind === 'submission'
                              ? handleSubmissionStatus(item.id, st)
                              : handleLetterStatus(item.id, st)
                          }
                          className={`px-3.5 py-2 rounded-xl border font-display text-xs font-bold uppercase tracking-wider active:scale-[0.98] transition-all min-h-[44px] ${
                            active
                              ? st === 'declined'
                                ? 'bg-[#DC3322] text-[#FFFFFF] border-[#DC3322] shadow-sm'
                                : st === 'accepted'
                                  ? 'bg-[#07524C] text-[#F6F2EA] border-[#07524C] dark:bg-[#FFC45B] dark:text-[#0C1F1E] dark:border-[#FFC45B] shadow-sm'
                                  : 'bg-[#FFC45B] text-[#0C1F1E] border-[#FFC45B] shadow-sm'
                              : 'border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B]'
                          }`}
                        >
                          {STATUS_LABELS[st]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            </EchoItem>
          ))}
        </EchoStagger>
      )}
    </div>
  );
}
