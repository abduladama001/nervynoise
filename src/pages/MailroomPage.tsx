import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, CheckCircle2, ChevronDown, History, RotateCcw, Trash2 } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  clearLocalMailroomLetters,
  filterMailroomLetters,
  getLocalPollState,
  getMailroomLetters,
  resetLocalPollVote,
  submitReaderForm,
  voteOnPoll,
} from '../services/editorialService';
import type { MailroomLetter, Poll } from '../types/editorial';
import {
  ClearableSearchInput,
  EditorialEmptyState,
} from '../components/EditorialPrimitives';
import { EDITORIAL_EASE, EchoItem, EchoReveal, EchoStagger } from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';

type LetterFilter = 'all' | MailroomLetter['category'] | 'local';
type MailroomField = 'name' | 'subject' | 'body' | 'consent';
type MobileMailroomTab = 'letters' | 'write' | 'poll';

function MailroomPollCard({
  poll,
  previousPolls = [],
  onPollUpdated,
}: {
  poll: Poll;
  previousPolls?: Poll[];
  onPollUpdated: (updated: Poll) => void;
}) {
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const sourcePoll = previousPolls.find((p) => p.id === selectedArchiveId) || poll;
  const isViewingArchive = sourcePoll.id !== poll.id;

  const [localPoll, setLocalPoll] = useState<Poll>(() => getLocalPollState(sourcePoll).poll);
  const [selected, setSelected] = useState<string | null>(
    () => getLocalPollState(sourcePoll).selectedOptionId
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const state = getLocalPollState(sourcePoll);
    setLocalPoll(state.poll);
    setSelected(state.selectedOptionId);
  }, [sourcePoll]);

  const totalVotes = localPoll.options.reduce((sum, opt) => sum + opt.votes, 0);
  const showResults = Boolean(selected) || localPoll.status !== 'active';

  const handleVote = async (optionId: string) => {
    if (selected || submitting || localPoll.status !== 'active') return;
    setSubmitting(true);
    try {
      const updated = await voteOnPoll(localPoll, optionId);
      setLocalPoll(updated);
      setSelected(optionId);
      onPollUpdated(updated);
    } catch {
      // Fallback safely if storage/network throws
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetVote = () => {
    const reset = resetLocalPollVote(localPoll);
    setLocalPoll(reset);
    setSelected(null);
    onPollUpdated(reset);
  };

  return (
    <section
      aria-labelledby={`mailroom-poll-${localPoll.id}`}
      className="nn-glass rounded-xl p-5 sm:p-7 space-y-4 overflow-hidden min-w-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em]">
        <span className="px-2 py-0.5 rounded-md bg-[#C9A24B] text-[#0C1F1E]">
          {isViewingArchive ? 'Previous Poll' : 'Weekly Reader Poll'}
        </span>
        {previousPolls.length > 0 ? (
          <div className="flex items-center gap-2">
            {isViewingArchive && (
              <button
                type="button"
                onClick={() => setSelectedArchiveId(null)}
                className="rounded-lg px-3 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] text-[10.5px] font-bold uppercase tracking-wider min-h-[42px] whitespace-nowrap"
              >
                ← Live Poll
              </button>
            )}
            <button
              type="button"
              aria-expanded={archiveOpen}
              onClick={() => setArchiveOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 bg-[#F6F2EA]/80 dark:bg-[#102826]/80 text-[#07524C] dark:text-[#C9A24B] hover:text-[#DC3322] dark:hover:text-[#FF5A45] text-[10.5px] font-bold uppercase tracking-wider transition-colors min-h-[42px] whitespace-nowrap"
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous Polls ({previousPolls.length})</span>
            </button>
          </div>
        ) : (
          <span className="text-[#07524C] dark:text-[#C9A24B]">Reader Pulse · This Browser</span>
        )}
      </div>

      {archiveOpen && previousPolls.length > 0 && (
        <div className="p-3 rounded-xl nn-card-solid border border-[#0C1F1E]/10 dark:border-white/10 space-y-1.5">
          <span className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] pb-1">
            Select a weekly poll
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedArchiveId(null);
              setArchiveOpen(false);
            }}
            className={`w-full text-left rounded-lg px-3 py-2 font-display text-xs font-semibold transition-colors min-h-[40px] flex items-center justify-between gap-2 ${
              !isViewingArchive
                ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E]'
                : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#E4ECE9]/70 dark:hover:bg-[#071716]/70'
            }`}
          >
            <span className="truncate">{poll.question}</span>
            <span className="text-[10px] uppercase tracking-wider shrink-0 opacity-85">Live</span>
          </button>
          {previousPolls.map((prev) => {
            const active = prev.id === sourcePoll.id;
            return (
              <button
                key={prev.id}
                type="button"
                onClick={() => {
                  setSelectedArchiveId(prev.id);
                  setArchiveOpen(false);
                }}
                className={`w-full text-left rounded-lg px-3 py-2 font-display text-xs font-semibold transition-colors min-h-[40px] flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#DC3322] text-[#FFFFFF]'
                    : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#E4ECE9]/70 dark:hover:bg-[#071716]/70'
                }`}
              >
                <span className="truncate">{prev.question}</span>
                <span className="text-[10px] uppercase tracking-wider shrink-0 opacity-85">
                  {prev.status}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <h2
        id={`mailroom-poll-${localPoll.id}`}
        className="font-display font-extrabold text-lg sm:text-2xl text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words"
      >
        {localPoll.question}
      </h2>

      <div className="space-y-2.5" role="group" aria-label="Poll choices">
        {localPoll.options.map((opt) => {
          const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
          const isChosen = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={isChosen}
              disabled={Boolean(selected) || submitting || localPoll.status !== 'active'}
              onClick={() => handleVote(opt.id)}
              className={`w-full text-left relative overflow-hidden rounded-xl border px-3.5 sm:px-4 py-2.5 sm:py-3 transition-all active:scale-[0.99] min-h-[44px] ${
                isChosen
                  ? 'border-[#07524C] dark:border-[#C9A24B] bg-[#F6F2EA]/95 dark:bg-[#102826]/95 shadow-xs'
                  : 'border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 hover:border-[#07524C] dark:hover:border-[#C9A24B] bg-[#F6F2EA]/70 dark:bg-[#102826]/70 backdrop-blur-sm'
              }`}
            >
              {showResults && (
                <div
                  className="absolute inset-y-0 left-0 bg-[#C9A24B]/55 dark:bg-[#C9A24B]/35 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              )}
              <div className="relative flex items-center justify-between gap-3 min-w-0">
                <span className="font-display text-sm font-medium text-[#0C1F1E] dark:text-[#E6EFEC] flex items-center gap-2 min-w-0 break-words">
                  {isChosen && (
                    <Check
                      className="w-3.5 h-3.5 text-[#07524C] dark:text-[#C9A24B] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="min-w-0 break-words">{opt.label}</span>
                </span>
                {showResults && (
                  <span className="font-mono-tabular text-xs font-bold px-2 py-0.5 rounded-md bg-[#C9A24B] text-[#0C1F1E] shrink-0">
                    {pct}% ({opt.votes})
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="pt-1 sm:pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <p className="font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">
          {showResults
            ? `${totalVotes} recorded ${totalVotes === 1 ? 'vote' : 'votes'}${
                localPoll.status !== 'active' ? ' · Closed Poll' : ' · Vote recorded'
              }`
            : 'Select an option to cast your vote'}
        </p>
        {selected && localPoll.status === 'active' && (
          <button
            type="button"
            onClick={handleResetVote}
            className="editorial-link inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Reset Vote
          </button>
        )}
      </div>
    </section>
  );
}

export function MailroomPage() {
  const { articles, polls, updateLocalPoll } = usePublicationData();

  const [letters, setLetters] = useState<MailroomLetter[]>(() => getMailroomLetters());
  const [categoryFilter, setCategoryFilter] = useState<LetterFilter>('all');
  const [queryText, setQueryText] = useState('');
  const [mobileTab, setMobileTab] = useState<MobileMailroomTab>('letters');
  const [guidelinesOpen, setGuidelinesOpen] = useState(false);

  // Letter composer state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [letterCategory, setLetterCategory] =
    useState<MailroomLetter['category']>('Essay Response');
  const [referencedSlug, setReferencedSlug] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<MailroomField, string>>>({});

  const clearFieldError = (field: MailroomField) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const filterOptions = useMemo(
    () => [
      { value: 'all' as const, label: 'All Letters', count: letters.length },
      {
        value: 'Essay Response' as const,
        label: 'Essay Responses',
        count: letters.filter((l) => l.category === 'Essay Response').length,
      },
      {
        value: 'City Dispatch' as const,
        label: 'City Dispatches',
        count: letters.filter((l) => l.category === 'City Dispatch').length,
      },
      {
        value: 'Correction / Context' as const,
        label: 'Corrections & Context',
        count: letters.filter((l) => l.category === 'Correction / Context').length,
      },
      {
        value: 'local' as const,
        label: 'Saved Locally',
        count: letters.filter((l) => l.storedLocally).length,
      },
    ],
    [letters]
  );

  const filteredLetters = useMemo(
    () => filterMailroomLetters(letters, { category: categoryFilter, query: queryText }),
    [letters, categoryFilter, queryText]
  );

  const localLetterCount = letters.filter((l) => l.storedLocally).length;
  const activePoll = polls.find((p) => p.status === 'active') || polls[0];
  const previousPolls = activePoll ? polls.filter((p) => p.id !== activePoll.id) : [];

  const handleSubmitLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');

    const errors: Partial<Record<MailroomField, string>> = {};
    if (!anonymous && !name.trim()) {
      errors.name = 'Please enter your name or tick anonymous publication.';
    }
    if (subject.trim().length < 3) {
      errors.subject = 'Please enter a subject line of at least 3 characters.';
    }
    if (body.trim().length < 15) {
      errors.body = 'Please write at least 15 characters in your letter.';
    }
    if (!consent) {
      errors.consent = 'Please confirm editorial moderation consent.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitState('error');
      setFeedback('Please check the highlighted fields below before sending.');
      return;
    }

    setFieldErrors({});
    const refArticle = articles.find((a) => a.slug === referencedSlug);

    setSubmitState('submitting');
    try {
      await submitReaderForm({
        type: 'mailroom',
        name: anonymous ? 'Anonymous Reader' : name.trim(),
        email: email.trim(),
        anonymous,
        location: location.trim(),
        letterCategory,
        referencedStorySlug: refArticle?.slug,
        referencedStoryTitle: refArticle?.title,
        subject: subject.trim(),
        body: body.trim(),
        consentAccepted: consent,
        honeypot,
      });

      setLetters(getMailroomLetters());
      setSubmitState('success');
      setFeedback(
        'Your letter has been logged for Mailroom editorial review and saved in your browser correspondence feed below.'
      );
      setName('');
      setEmail('');
      setLocation('');
      setReferencedSlug('');
      setSubject('');
      setBody('');
      setConsent(false);
    } catch (err) {
      setSubmitState('error');
      setFeedback(err instanceof Error ? err.message : 'Unable to save letter.');
    }
  };

  const handleClearLocalLetters = () => {
    clearLocalMailroomLetters();
    setLetters(getMailroomLetters());
  };

  const resetFilters = () => {
    setCategoryFilter('all');
    setQueryText('');
  };

  useHead({
    title: 'The Mailroom — Poll & Reader Letters | Nervy Noise',
    description:
      'Read Nervy Noise Mailroom letters, vote in the weekly reader poll, and send your own response.',
    path: '/mailroom',
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <EchoReveal immediate>
        <header className="p-5 sm:p-10 nn-glass-petrol rounded-xl text-[#F6F2EA] border-t-4 border-[#DC3322]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#C9A24B]">
              Correspondence &amp; Reader Pulse
            </p>
            <span className="hidden sm:inline font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#F6F2EA]/85">
              Weekly Poll · Reader Letters
            </span>
          </div>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[#F6F2EA]">
            The Mailroom
          </h1>
          <p className="mt-2 sm:mt-3 font-serif-body text-sm sm:text-lg text-[#F6F2EA]/90 max-w-2xl leading-relaxed">
            Reader letters, sharp disagreements, city dispatches, and our weekly reader pulse poll.
          </p>
        </header>
      </EchoReveal>

      {/* Mobile 3-Tab Switcher (< md): Letters | Write Letter | Weekly Poll */}
      <div className="md:hidden mt-5">
        <div
          role="tablist"
          aria-label="Mailroom sections"
          className="nn-glass rounded-xl p-1.5 grid grid-cols-3 gap-1"
        >
          {(
            [
              { id: 'letters' as const, label: `Letters (${letters.length})` },
              { id: 'write' as const, label: 'Write Letter' },
              { id: 'poll' as const, label: 'Weekly Poll' },
            ]
          ).map((t) => {
            const active = mobileTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileTab(t.id)}
                className={`relative rounded-xl px-2 py-2.5 font-display text-[11px] font-bold uppercase tracking-wider min-h-[44px] whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                    : 'text-[#0C1F1E]/80 dark:text-[#E6EFEC]/80'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mailroom-mobile-tab"
                    transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Asymmetric Grid: Weekly Poll + Write a Letter Form */}
      <EchoReveal delay={0.05} immediate>
        <div className="mt-5 sm:mt-10 grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start md:pb-12 md:border-b border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20">
          {/* Left Column: Reader Poll & Editorial Guidelines */}
          <div
            id="poll"
            className={`${
              mobileTab === 'poll' ? 'block' : 'hidden md:block'
            } md:col-span-5 space-y-4 sm:space-y-6 scroll-mt-24`}
          >
            {activePoll ? (
              <MailroomPollCard
                poll={activePoll}
                previousPolls={previousPolls}
                onPollUpdated={updateLocalPoll}
              />
            ) : (
              <EditorialEmptyState
                compact
                mark="n"
                eyebrow="Weekly Reader Poll"
                title="No reader poll is live right now."
                description="When the editorial desk opens a new weekly reader question, you can cast your vote and inspect live tallies here."
              />
            )}

            <div className="nn-glass rounded-xl p-4 sm:p-6 overflow-hidden min-w-0">
              <button
                type="button"
                aria-expanded={guidelinesOpen}
                onClick={() => setGuidelinesOpen((v) => !v)}
                className="md:hidden w-full flex items-center justify-between gap-2 text-left min-h-[42px]"
              >
                <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                  How The Mailroom Works
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#07524C] dark:text-[#C9A24B] transition-transform duration-200 ${
                    guidelinesOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <div className={`${guidelinesOpen ? 'block mt-3' : 'hidden md:block'} space-y-3`}>
                <h2 className="hidden md:block font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                  How The Mailroom Works
                </h2>
                <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed">
                  We publish pointed letters that challenge an argument, supply missing neighborhood
                  context, or extend a conversation across cities. Published letters may be lightly
                  edited for clarity and length.
                </p>
                <div className="pt-1 flex flex-wrap gap-4 text-xs font-display font-bold uppercase tracking-wider">
                  <Link to="/submit" className="editorial-link">
                    Pitch a Story →
                  </Link>
                  <Link to="/the-reflection" className="editorial-link">
                    Reader Dilemmas →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Write a Letter Form */}
          <section
            aria-labelledby="write-letter-heading"
            className={`${
              mobileTab === 'write' ? 'block' : 'hidden md:block'
            } md:col-span-7 nn-glass rounded-xl p-5 sm:p-8 overflow-hidden min-w-0`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="write-letter-heading"
                className="font-display font-extrabold text-xl sm:text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
              >
                Write to The Mailroom
              </h2>
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                Edited for Publication
              </span>
            </div>
            <p className="mt-1.5 font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
              Respond to an essay, send a correction, or file a short note from your city.
            </p>

            {submitState === 'success' && (
              <div
                role="status"
                className="mt-5 p-4 rounded-xl nn-card-solid border border-[#07524C]/45 dark:border-[#C9A24B]/45 flex items-start gap-3"
              >
                <CheckCircle2
                  className="w-5 h-5 text-[#07524C] dark:text-[#C9A24B] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-display font-bold text-sm text-[#0C1F1E] dark:text-[#E6EFEC]">
                    Letter Received by The Mailroom
                  </p>
                  <p className="mt-1 font-serif-body text-xs sm:text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                    {feedback}
                  </p>
                </div>
              </div>
            )}

          <form onSubmit={handleSubmitLetter} className="mt-5 space-y-4" noValidate>
            <input
              type="text"
              name="mailroom_hp"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="hidden"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="mr-category"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
                >
                  Letter Category
                </label>
                <select
                  id="mr-category"
                  value={letterCategory}
                  onChange={(e) =>
                    setLetterCategory(e.target.value as MailroomLetter['category'])
                  }
                  className="nn-input rounded-xl w-full px-3.5 py-2.5 font-display text-sm"
                >
                  <option value="Essay Response">Essay Response</option>
                  <option value="City Dispatch">City Dispatch</option>
                  <option value="Correction / Context">Correction / Context</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="mr-story"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
                >
                  Responding To (Optional)
                </label>
                <select
                  id="mr-story"
                  value={referencedSlug}
                  onChange={(e) => setReferencedSlug(e.target.value)}
                  className="nn-input rounded-xl w-full px-3.5 py-2.5 font-display text-sm"
                >
                  <option value="">General Correspondence</option>
                  {articles.map((art) => (
                    <option key={art.id} value={art.slug}>
                      {art.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <input
                id="mr-anonymous"
                type="checkbox"
                checked={anonymous}
                onChange={(e) => {
                  setAnonymous(e.target.checked);
                  if (e.target.checked) clearFieldError('name');
                }}
                className="w-4 h-4 rounded accent-[#07524C] dark:accent-[#C9A24B]"
              />
              <label
                htmlFor="mr-anonymous"
                className="font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] cursor-pointer"
              >
                Publish anonymously
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="mr-name"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
                >
                  Name {anonymous ? '(Optional)' : '*'}
                </label>
                <input
                  id="mr-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError('name');
                  }}
                  disabled={anonymous}
                  placeholder={anonymous ? 'Anonymous Reader' : 'Your name'}
                  maxLength={120}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'mr-name-error' : undefined}
                  className={`nn-input rounded-xl w-full px-3.5 py-2.5 font-display text-sm disabled:opacity-50 ${
                    fieldErrors.name ? '!border-[#DC3322]' : ''
                  }`}
                />
                {fieldErrors.name && (
                  <p
                    id="mr-name-error"
                    role="alert"
                    className="mt-1 inline-block rounded-md px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] text-xs font-display font-semibold"
                  >
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="mr-location"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
                >
                  City (Optional)
                </label>
                <input
                  id="mr-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Surulere, Lagos"
                  maxLength={120}
                  className="nn-input rounded-xl w-full px-3.5 py-2.5 font-display text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="mr-email"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
                >
                  Email (Private)
                </label>
                <input
                  id="mr-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  maxLength={200}
                  className="nn-input rounded-xl w-full px-3.5 py-2.5 font-display text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="mr-subject"
                className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] mb-1.5"
              >
                Letter Subject *
              </label>
              <input
                id="mr-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  clearFieldError('subject');
                }}
                placeholder="One sharp line summarizing your point"
                maxLength={220}
                aria-invalid={Boolean(fieldErrors.subject)}
                aria-describedby={fieldErrors.subject ? 'mr-subject-error' : undefined}
                className={`nn-input rounded-xl w-full px-3.5 py-2.5 font-display text-sm ${
                  fieldErrors.subject ? '!border-[#DC3322]' : ''
                }`}
              />
              {fieldErrors.subject && (
                <p
                  id="mr-subject-error"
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
                  htmlFor="mr-body"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]"
                >
                  Your Letter *
                </label>
                <span className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2]">
                  {body.length} / 8,000
                </span>
              </div>
              <textarea
                id="mr-body"
                rows={4}
                required
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  clearFieldError('body');
                }}
                placeholder="Write your letter to the editors and fellow readers..."
                maxLength={8000}
                aria-invalid={Boolean(fieldErrors.body)}
                aria-describedby={fieldErrors.body ? 'mr-body-error' : undefined}
                className={`nn-input rounded-xl w-full px-3.5 py-2.5 font-serif-body text-base ${
                  fieldErrors.body ? '!border-[#DC3322]' : ''
                }`}
              />
              {fieldErrors.body && (
                <p
                  id="mr-body-error"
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
                  id="mr-consent"
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    clearFieldError('consent');
                  }}
                  aria-invalid={Boolean(fieldErrors.consent)}
                  aria-describedby={fieldErrors.consent ? 'mr-consent-error' : undefined}
                  className="mt-0.5 w-4 h-4 rounded accent-[#07524C] dark:accent-[#C9A24B] shrink-0"
                />
                <span>
                  I grant Nervy Noise permission to review and, if selected, edit and publish this
                  letter in The Mailroom.
                </span>
              </label>
              {fieldErrors.consent && (
                <p
                  id="mr-consent-error"
                  role="alert"
                  className="mt-1 inline-block rounded-md px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] text-xs font-display font-semibold"
                >
                  {fieldErrors.consent}
                </p>
              )}
            </div>

            {submitState === 'error' && feedback && (
              <p role="alert" className="rounded-xl px-3 py-2 bg-[#DC3322] text-[#FFFFFF] text-xs font-display font-bold">
                {feedback}
              </p>
            )}

            <button
              type="submit"
              disabled={submitState === 'submitting'}
              className="px-6 py-3 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] shadow-sm disabled:opacity-50 min-h-[44px]"
            >
              {submitState === 'submitting' ? 'Saving Letter...' : 'Send to The Mailroom'}
            </button>
          </form>
          </section>
        </div>
      </EchoReveal>

      {/* Mailroom Letters Feed */}
      <section
        aria-labelledby="letters-archive-heading"
        className={`${mobileTab === 'letters' ? 'block' : 'hidden md:block'} mt-5 sm:mt-12`}
      >
        <div className="p-4 sm:p-5 nn-glass rounded-xl space-y-3 sm:space-y-4 overflow-hidden min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                Reader Correspondence
              </p>
              <h2
                id="letters-archive-heading"
                className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]"
              >
                Published Letters &amp; Reader Replies
              </h2>
            </div>

            {localLetterCount > 0 && (
              <button
                type="button"
                onClick={handleClearLocalLetters}
                className="nn-glass nn-card-interactive rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#DC3322] hover:text-[#07524C] dark:hover:border-[#FF5A45] dark:hover:text-[#FF5A45] min-h-[42px]"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear Local Letters ({localLetterCount})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label
                htmlFor="mailroom-category-filter"
                className="block font-display text-[11px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] mb-1.5"
              >
                Category
              </label>
              <select
                id="mailroom-category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as LetterFilter)}
                className="nn-input w-full rounded-xl px-3.5 py-2.5 text-sm font-display font-semibold min-h-[44px]"
              >
                {filterOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({opt.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-7">
              <ClearableSearchInput
                id="mailroom-letters-search"
                label="Search Letters"
                value={queryText}
                onChange={setQueryText}
                placeholder="Search letters, cities, essays..."
                compact
                className="w-full"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 sm:mt-8">
          {letters.length === 0 ? (
            <EditorialEmptyState
              mark="n"
              eyebrow="The Mailroom Is Open"
              title="No reader letters published yet."
              description="Send a letter responding to an essay, a note from your city, or a correction using the Mailroom form."
            />
          ) : filteredLetters.length === 0 ? (
            <EditorialEmptyState
              mark="n"
              eyebrow="Mailroom Filter Empty"
              title="No letters match these filters."
              description="Reset the category filter or search keyword to read all published and reader-saved Mailroom letters."
              onReset={resetFilters}
              resetLabel="Show All Letters"
            />
          ) : (
            <EchoStagger key={`${categoryFilter}-${queryText}`} className="space-y-4 sm:space-y-6">
              {filteredLetters.map((letter) => (
                <EchoItem key={letter.id}>
                  <article className="nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 p-4 sm:p-8 space-y-3 sm:space-y-4 overflow-hidden min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E]">
                          {letter.category}
                        </span>
                        <span className="text-[#4E605D] dark:text-[#8FA6A2]" aria-hidden="true">
                          ·
                        </span>
                        <time
                          dateTime={letter.publishedAt}
                          className="font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]"
                        >
                          {letter.publishedAt}
                        </time>
                      </div>
                      <span className="text-[#07524C] dark:text-[#C9A24B]">
                        {letter.storedLocally
                          ? 'Saved on This Browser · Pending Review'
                          : 'Published Letter'}
                      </span>
                    </div>

                    {letter.referencedStoryTitle && (
                      <div className="text-xs font-display text-[#4E605D] dark:text-[#8FA6A2] break-words">
                        In response to:{' '}
                        {letter.referencedStorySlug ? (
                          <Link
                            to={`/stories/${letter.referencedStorySlug}`}
                            className="editorial-link font-bold break-words"
                          >
                            {letter.referencedStoryTitle}
                          </Link>
                        ) : (
                          <span className="font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                            {letter.referencedStoryTitle}
                          </span>
                        )}
                      </div>
                    )}

                    <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                      {letter.subject}
                    </h3>

                    <p className="font-serif-body text-base text-[#0C1F1E]/90 dark:text-[#E6EFEC]/90 leading-relaxed whitespace-pre-line break-words">
                      {letter.body}
                    </p>

                    <div className="text-xs font-display font-semibold text-[#4E605D] dark:text-[#8FA6A2] break-words">
                      — {letter.authorLabel}
                      {letter.location ? `, ${letter.location}` : ''}
                    </div>

                    {letter.editorialReply && (
                      <div className="mt-4 p-4 sm:p-5 rounded-xl bg-[#E4ECE9]/70 dark:bg-[#071716]/70 border border-[#07524C]/25 dark:border-[#C9A24B]/25 overflow-hidden min-w-0">
                        <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                          Editorial Reply
                        </span>
                        <p className="mt-1.5 font-serif-body text-sm text-[#0C1F1E] dark:text-[#E6EFEC] leading-relaxed break-words">
                          {letter.editorialReply}
                        </p>
                      </div>
                    )}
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
