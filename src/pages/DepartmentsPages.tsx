import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  type ArticleSortOption,
  fetchDilemmaReplies,
  filterArticles,
  filterDepartments,
  filterReviews,
  type ReviewSortOption,
  submitDilemmaReply,
} from '../services/editorialService';
import {
  slugify,
  type Dilemma,
  type DilemmaReply,
  type ReviewSubjectType,
} from '../types/editorial';
import {
  ClearableSearchInput,
  EditorialEmptyState,
  EditorialImage,
  PollWidget,
  RankingListCard,
  StoryCard,
  VerdictScoreCard,
} from '../components/EditorialPrimitives';
import {
  EDITORIAL_EASE,
  EchoItem,
  EchoReveal,
  EchoStagger,
  ScrollCard,
  TabPanelTransition,
} from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';

export function DepartmentsIndexPage() {
  const { departments, articles } = usePublicationData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [franchiseFilter, setFranchiseFilter] = useState<string>(
    searchParams.get('franchise') || 'all'
  );
  const [queryText, setQueryText] = useState<string>(searchParams.get('q') || '');
  const [openDeptSlug, setOpenDeptSlug] = useState<string | null>(null);

  const franchiseOptions = useMemo(() => {
    const counts = new Map<string, number>();
    departments.forEach((d) => {
      if (d.franchise) {
        counts.set(d.franchise, (counts.get(d.franchise) || 0) + 1);
      }
    });
    return [
      { value: 'all', label: 'All Desks', count: departments.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({
        value: name,
        label: name,
        count,
      })),
    ];
  }, [departments]);

  const filteredDepartments = useMemo(
    () => filterDepartments(departments, { franchise: franchiseFilter, query: queryText }),
    [departments, franchiseFilter, queryText]
  );

  const syncParams = (nextFranchise: string, nextQuery: string) => {
    const params: Record<string, string> = {};
    if (nextFranchise !== 'all') params.franchise = nextFranchise;
    if (nextQuery.trim()) params.q = nextQuery.trim();
    setSearchParams(params);
  };

  const resetFilters = () => {
    setFranchiseFilter('all');
    setQueryText('');
    setSearchParams({});
  };

  const hasActiveFilters = franchiseFilter !== 'all' || queryText.trim() !== '';

  useHead({
    title: 'Editorial Departments — Nervy Noise',
    description:
      'Explore all six permanent departments at Nervy Noise: The Opinion Desk, Culture Club, The Interface, The Touchline, The Reflection, and The Verdict.',
    path: '/departments',
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <EchoReveal immediate>
        <header className="pb-6 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25">
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
            Editorial Architecture
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC]">
            Six Permanent Departments
          </h1>
          <p className="mt-2 sm:mt-3 font-serif-body text-base sm:text-lg text-[#4E605D] dark:text-[#8FA6A2] max-w-2xl">
            Every piece in Nervy Noise enters through one of six editorial desks, each with its own
            voice, recurring series, and line of inquiry.
          </p>
        </header>
      </EchoReveal>

      {/* Unified Desk Filters */}
      <ScrollCard>
        <section
          aria-label="Filter editorial departments"
          className="mt-5 sm:mt-6 p-3.5 sm:p-5 nn-glass rounded-xl space-y-3 overflow-hidden min-w-0"
        >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-end">
          <div className="sm:col-span-7">
            <label
              htmlFor="departments-search"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Search Desks
            </label>
            <ClearableSearchInput
              id="departments-search"
              label="Search editorial departments"
              value={queryText}
              onChange={(val) => {
                setQueryText(val);
                syncParams(franchiseFilter, val);
              }}
              placeholder="Filter desks or beats..."
              compact
              className="w-full"
            />
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="departments-franchise-filter"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Recurring Series
            </label>
            <select
              id="departments-franchise-filter"
              value={franchiseFilter}
              onChange={(e) => {
                setFranchiseFilter(e.target.value);
                syncParams(e.target.value, queryText);
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[42px]"
            >
              {franchiseOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">
          <span>
            Showing {filteredDepartments.length} of {departments.length} departments
          </span>
          <div className="flex items-center gap-4">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-display font-bold uppercase tracking-wider editorial-link"
              >
                Reset Filters
              </button>
            )}
            <Link
              to="/series"
              className="font-display font-bold uppercase tracking-wider editorial-link whitespace-nowrap"
            >
              Browse All Series →
            </Link>
          </div>
        </div>
      </section>
      </ScrollCard>

      {filteredDepartments.length === 0 ? (
        <div className="mt-8 sm:mt-10">
          <EditorialEmptyState
            mark="n"
            eyebrow="No Matching Desk"
            title="No editorial departments match these filters."
            description="Clear your active series or keyword filter to return to all six permanent Nervy Noise desks."
            onReset={resetFilters}
            resetLabel="Show All Departments"
            actionTo="/series"
            actionLabel="Explore Series"
          />
        </div>
      ) : (
        <>
          {/* Mobile: Clean Single-Open Borderless Desk Accordion */}
          <EchoStagger className="md:hidden mt-6 space-y-2.5">
            {filteredDepartments.map((dept) => {
              const deskNumber = String(dept.order).padStart(2, '0');
              const isPetrolDesk =
                dept.slug === 'the-reflection' ||
                dept.slug === 'the-verdict' ||
                dept.slug === 'culture-club';
              const swatchColor = isPetrolDesk ? '#07524C' : '#DC3322';
              const deptArticles = filterArticles(articles, {
                departmentSlug: dept.slug,
                sortBy: 'newest',
              });
              const isOpen = openDeptSlug === dept.slug;

              return (
                <EchoItem key={dept.slug} className="nn-glass rounded-xl overflow-hidden min-w-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenDeptSlug((prev) => (prev === dept.slug ? null : dept.slug))}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left min-h-[56px] min-w-0"
                  >
                    <div className="min-w-0 flex-1 flex items-center gap-3">
                      <span
                        className="w-3 h-3 rounded-sm inline-block shrink-0"
                        style={{ backgroundColor: swatchColor }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                          <span>DESK {deskNumber}</span>
                          {dept.franchise && <span className="break-words">· {dept.franchise}</span>}
                        </div>
                        <p className="font-display font-bold text-lg text-[#0C1F1E] dark:text-[#E6EFEC] line-clamp-2 break-words">
                          {dept.name}
                        </p>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#07524C] dark:text-[#C9A24B] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 space-y-3">
                          <p className="font-display font-medium text-sm text-[#0C1F1E] dark:text-[#E6EFEC]">
                            {dept.tagline}
                          </p>
                          <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed">
                            {dept.description}
                          </p>
                          {deptArticles.length > 0 && (
                            <div className="space-y-2.5 pt-1">
                              {deptArticles.slice(0, 2).map((art) => (
                                <StoryCard
                                  key={art.id}
                                  article={art}
                                  department={dept}
                                  variant="compact"
                                  horizontalMobile
                                />
                              ))}
                            </div>
                          )}
                          <Link
                            to={`/${dept.slug}`}
                            className="inline-flex items-center justify-center w-full rounded-xl px-4 py-2.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.14em] min-h-[44px]"
                          >
                            Open {dept.name} →
                          </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </EchoItem>
              );
            })}
          </EchoStagger>

          {/* Desktop: Full Department Showcase Cards */}
          <div className="hidden md:block mt-8 space-y-8">
          {filteredDepartments.map((dept) => {
            const deskNumber = String(dept.order).padStart(2, '0');
            const isPetrolDesk =
              dept.slug === 'the-reflection' ||
              dept.slug === 'the-verdict' ||
              dept.slug === 'culture-club';
            const swatchColor = isPetrolDesk ? '#07524C' : '#DC3322';
            const deptArticles = filterArticles(articles, {
              departmentSlug: dept.slug,
              sortBy: 'newest',
            });
            return (
              <EchoReveal key={dept.slug}>
                <section className="nn-glass rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start overflow-hidden min-w-0">
                  <div className="lg:col-span-5 space-y-3 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className="w-3 h-3 rounded-sm inline-block shrink-0"
                        style={{ backgroundColor: swatchColor }}
                        aria-hidden="true"
                      />
                      <span className="font-mono-tabular text-xs font-bold text-[#4E605D] dark:text-[#8FA6A2]">
                        DESK {deskNumber}
                      </span>
                      {dept.franchise && (
                        <Link
                          to={`/series/${slugify(dept.franchise)}`}
                          className="font-display text-xs font-bold uppercase tracking-[0.12em] editorial-link"
                        >
                          · {dept.franchise}
                        </Link>
                      )}
                    </div>
                    <h2 className="font-display font-extrabold text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]">
                      <Link
                        to={`/${dept.slug}`}
                        className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                      >
                        {dept.name}
                      </Link>
                    </h2>
                    <p className="font-display font-medium text-base text-[#0C1F1E] dark:text-[#E6EFEC]">
                      {dept.tagline}
                    </p>
                    <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed">
                      {dept.description}
                    </p>
                    <Link
                      to={`/${dept.slug}`}
                      className="inline-block pt-2 font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link"
                    >
                      Open {dept.name} →
                    </Link>
                  </div>

                  <div className="lg:col-span-7">
                    {deptArticles.length === 0 ? (
                      <EditorialEmptyState
                        compact
                        mark="n"
                        eyebrow={dept.name}
                        title="Dispatches in preparation"
                        description="No published essays have landed in this desk yet. Pitch an angle or explore another department."
                        actionTo="/submit?tab=pitch"
                        actionLabel="Pitch This Desk"
                      />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {deptArticles.slice(0, 2).map((art) => (
                          <StoryCard key={art.id} article={art} department={dept} variant="compact" />
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              </EchoReveal>
            );
          })}
          </div>
        </>
      )}
    </div>
  );
}

function DilemmaCard({
  dilemma,
  approvedReplies,
}: {
  dilemma: Dilemma;
  approvedReplies: DilemmaReply[];
}) {
  const [replyAuthor, setReplyAuthor] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [replyState, setReplyState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [replyMsg, setReplyMsg] = useState('');
  const [bodyError, setBodyError] = useState('');

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReplyMsg('');
    setBodyError('');
    if (replyBody.trim().length < 10) {
      setReplyState('error');
      const errMsg = 'Please write at least 10 characters for your reply.';
      setBodyError(errMsg);
      setReplyMsg(errMsg);
      return;
    }
    setReplyState('submitting');
    try {
      await submitDilemmaReply(
        dilemma.id,
        replyAuthor.trim() || 'Anonymous Reader',
        replyBody.trim()
      );
      setReplyState('success');
      setReplyMsg(
        'Your reply has entered the moderation queue and will appear once reviewed by an editor.'
      );
      setReplyAuthor('');
      setReplyBody('');
    } catch (err) {
      setReplyState('error');
      setReplyMsg(err instanceof Error ? err.message : 'Unable to send reply.');
    }
  };

  return (
    <ScrollCard>
      <div className="nn-glass rounded-xl p-4 sm:p-8 space-y-5 sm:space-y-6 overflow-hidden min-w-0">
        <div className="min-w-0">
          <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] break-words">
            {dilemma.submittedByLabel}
          </span>
          <h3 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            {dilemma.title}
          </h3>
          <p className="mt-3 font-serif-body text-sm sm:text-base leading-relaxed text-[#0C1F1E]/90 dark:text-[#E6EFEC]/90 break-words">
            {dilemma.question}
          </p>
        </div>

        {dilemma.editorialReply && (
          <div className="p-4 sm:p-5 nn-card-solid rounded-xl border border-[#07524C]/25 dark:border-[#C9A24B]/25 overflow-hidden min-w-0">
            <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Nervy Noise Editorial Response
            </span>
            <p className="mt-2 font-serif-body text-sm sm:text-base leading-relaxed text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              {dilemma.editorialReply}
            </p>
          </div>
        )}

        {approvedReplies.length > 0 && (
          <div className="space-y-3 min-w-0">
            <h4 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
              Moderated Reader Responses ({approvedReplies.length})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {approvedReplies.map((rep) => (
                <div
                  key={rep.id}
                  className="p-4 nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0"
                >
                  <span className="font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    {rep.authorLabel}
                  </span>
                  <p className="mt-1.5 font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                    {rep.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

      {dilemma.allowReplies && (
        <form
          onSubmit={handleReplySubmit}
          noValidate
          className="pt-4 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 space-y-3 max-w-2xl"
        >
          <h4 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC]">
            Offer a Thoughtful Reply (Moderated)
          </h4>
          <div>
            <label htmlFor={`reply-author-${dilemma.id}`} className="sr-only">
              Your name and city (optional)
            </label>
            <input
              id={`reply-author-${dilemma.id}`}
              type="text"
              value={replyAuthor}
              onChange={(e) => setReplyAuthor(e.target.value)}
              placeholder="Name & city (or leave blank for Anonymous Reader)"
              maxLength={100}
              className="nn-input rounded-xl w-full px-4 py-2.5 font-display text-sm"
            />
          </div>
          <div>
            <label htmlFor={`reply-body-${dilemma.id}`} className="sr-only">
              Your advice or reply
            </label>
            <textarea
              id={`reply-body-${dilemma.id}`}
              rows={3}
              value={replyBody}
              onChange={(e) => {
                setReplyBody(e.target.value);
                if (bodyError && e.target.value.trim().length >= 10) {
                  setBodyError('');
                  if (replyState === 'error') {
                    setReplyState('idle');
                    setReplyMsg('');
                  }
                }
              }}
              placeholder="Write your advice..."
              maxLength={1500}
              required
              aria-invalid={Boolean(bodyError)}
              aria-describedby={bodyError ? `reply-body-error-${dilemma.id}` : undefined}
              className={`nn-input rounded-xl w-full px-4 py-2.5 font-serif-body text-sm ${
                bodyError ? '!border-[#DC3322]' : ''
              }`}
            />
            {bodyError && (
              <p
                id={`reply-body-error-${dilemma.id}`}
                role="alert"
                className="mt-1.5 inline-block rounded-md px-2.5 py-1 text-xs font-display font-semibold bg-[#DC3322] text-[#FFFFFF]"
              >
                {bodyError}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={replyState === 'submitting'}
            className="px-5 py-2.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] min-h-[44px] shadow-sm"
          >
            {replyState === 'submitting' ? 'Sending...' : 'Submit Reply for Moderation'}
          </button>
          {replyMsg && !bodyError && (
            <p
              role={replyState === 'error' ? 'alert' : 'status'}
              className={`text-xs font-display font-medium ${
                replyState === 'error'
                  ? 'inline-block rounded-md px-2.5 py-1 bg-[#DC3322] text-[#FFFFFF]'
                  : 'text-[#07524C] dark:text-[#C9A24B]'
              }`}
            >
              {replyMsg}
            </p>
          )}
        </form>
      )}
      </div>
    </ScrollCard>
  );
}

export function DepartmentDetailPage({ forcedSlug }: { forcedSlug?: string }) {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const slug = forcedSlug || paramSlug || '';
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    departments,
    articles,
    reviews,
    rankings,
    dilemmas,
    polls,
    updateLocalPoll,
  } = usePublicationData();

  const dept = departments.find((d) => d.slug === slug);
  const deptArticles = useMemo(
    () => filterArticles(articles, { departmentSlug: slug, sortBy: 'newest' }),
    [articles, slug]
  );

  // Article filters within department (synced with URL)
  const [seriesFilter, setSeriesFilter] = useState<string>(searchParams.get('series') || 'all');
  const [tagFilter, setTagFilter] = useState<string>(searchParams.get('tag') || 'all');
  const [sortBy, setSortBy] = useState<ArticleSortOption>(
    (searchParams.get('sort') as ArticleSortOption) || 'newest'
  );
  const [articleQuery, setArticleQuery] = useState<string>(searchParams.get('q') || '');

  // Verdict filter state (synced with URL)
  const [reviewFilter, setReviewFilter] = useState<'All' | ReviewSubjectType>(
    (searchParams.get('review') as 'All' | ReviewSubjectType) || 'All'
  );
  const [reviewSort, setReviewSort] = useState<ReviewSortOption>(
    (searchParams.get('reviewSort') as ReviewSortOption) || 'newest'
  );

  // Dilemma replies state (for The Reflection)
  const [repliesMap, setRepliesMap] = useState<Record<string, DilemmaReply[]>>({});
  const [verdictTab, setVerdictTab] = useState<'reviews' | 'rankings'>(
    searchParams.get('tab') === 'rankings' ? 'rankings' : 'reviews'
  );
  const [selectedRankingSlug, setSelectedRankingSlug] = useState<string | null>(
    searchParams.get('ranking') || null
  );

  const prevSlugRef = useRef(slug);
  useEffect(() => {
    if (prevSlugRef.current !== slug) {
      prevSlugRef.current = slug;
      setSeriesFilter('all');
      setTagFilter('all');
      setSortBy('newest');
      setArticleQuery('');
      setReviewFilter('All');
      setReviewSort('newest');
      setVerdictTab('reviews');
      setSelectedRankingSlug(null);
      setSearchParams({}, { replace: true });
    }
  }, [slug, setSearchParams]);

  const syncDeptParams = (overrides: {
    series?: string;
    tag?: string;
    sort?: ArticleSortOption;
    q?: string;
    review?: 'All' | ReviewSubjectType;
    reviewSort?: ReviewSortOption;
    tab?: 'reviews' | 'rankings';
    ranking?: string | null;
  }) => {
    const nextSeries = overrides.series ?? seriesFilter;
    const nextTag = overrides.tag ?? tagFilter;
    const nextSort = overrides.sort ?? sortBy;
    const nextQ = overrides.q ?? articleQuery;
    const nextReview = overrides.review ?? reviewFilter;
    const nextReviewSort = overrides.reviewSort ?? reviewSort;
    const nextTab = overrides.tab ?? verdictTab;
    const nextRanking =
      overrides.ranking !== undefined ? overrides.ranking : selectedRankingSlug;

    const params: Record<string, string> = {};
    if (nextSeries !== 'all') params.series = nextSeries;
    if (nextTag !== 'all') params.tag = nextTag;
    if (nextSort !== 'newest') params.sort = nextSort;
    if (nextQ.trim()) params.q = nextQ.trim();
    if (nextReview !== 'All') params.review = nextReview;
    if (nextReviewSort !== 'newest') params.reviewSort = nextReviewSort;
    if (nextTab === 'rankings') params.tab = 'rankings';
    if (nextTab === 'rankings' && nextRanking) params.ranking = nextRanking;
    setSearchParams(params, { replace: true });
  };

  useEffect(() => {
    if (slug !== 'the-reflection' || dilemmas.length === 0) return;
    let active = true;
    (async () => {
      const entries = await Promise.all(
        dilemmas.map(async (d) => [d.id, await fetchDilemmaReplies(d.id, false)] as const)
      );
      if (active) {
        setRepliesMap(Object.fromEntries(entries));
      }
    })();
    return () => {
      active = false;
    };
  }, [slug, dilemmas]);

  const seriesOptions = useMemo(() => {
    const counts = new Map<string, number>();
    deptArticles.forEach((a) => {
      if (a.franchise) {
        counts.set(a.franchise, (counts.get(a.franchise) || 0) + 1);
      }
    });
    return [
      { value: 'all', label: 'All Series', count: deptArticles.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({
        value: name,
        label: name,
        count,
      })),
    ];
  }, [deptArticles]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    deptArticles.forEach((a) => (a.tags || []).forEach((t) => set.add(t)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [deptArticles]);

  const filteredDeptArticles = useMemo(
    () =>
      filterArticles(deptArticles, {
        franchise: seriesFilter,
        tag: tagFilter,
        query: articleQuery,
        sortBy,
      }),
    [deptArticles, seriesFilter, tagFilter, articleQuery, sortBy]
  );

  const filteredReviews = useMemo(
    () => filterReviews(reviews, { subjectType: reviewFilter, sortBy: reviewSort }),
    [reviews, reviewFilter, reviewSort]
  );

  const reviewCategoryOptions = useMemo(
    () =>
      (['All', 'Album', 'Film', 'Tech', 'Book'] as const).map((cat) => ({
        value: cat,
        label: cat,
        count:
          cat === 'All'
            ? reviews.length
            : reviews.filter((r) => r.subjectType === cat).length,
      })),
    [reviews]
  );

  useHead({
    title: dept ? `${dept.name} — Nervy Noise` : 'Department Not Found — Nervy Noise',
    description: dept
      ? dept.description
      : 'The requested Nervy Noise editorial desk does not exist.',
    path: `/${slug}`,
    noIndex: !dept,
  });

  if (!dept) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EditorialEmptyState
          mark="nn"
          eyebrow="Department Not Found"
          title="This editorial desk does not exist."
          description="Return to the directory of six permanent Nervy Noise departments or browse all published stories."
          actionTo="/departments"
          actionLabel="View All Departments"
        />
      </div>
    );
  }

  const hasArticleFilters =
    seriesFilter !== 'all' ||
    tagFilter !== 'all' ||
    sortBy !== 'newest' ||
    articleQuery.trim() !== '';

  const resetArticleFilters = () => {
    setSeriesFilter('all');
    setTagFilter('all');
    setSortBy('newest');
    setArticleQuery('');
    syncDeptParams({ series: 'all', tag: 'all', sort: 'newest', q: '' });
  };

  const isPetrolDesk =
    dept.slug === 'the-reflection' ||
    dept.slug === 'the-verdict' ||
    dept.slug === 'culture-club';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Department Banner: Rounded Frosted Petrol Opener for Petrol desks, Glass + Red chip for Red desks */}
      <EchoReveal immediate>
        {isPetrolDesk ? (
          <header className="nn-glass-petrol rounded-xl text-[#F6F2EA] p-4 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-end overflow-hidden min-w-0">
            <div className="lg:col-span-8 space-y-3 sm:space-y-4 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#C9A24B] text-[#0C1F1E] font-display text-[10px] font-bold uppercase tracking-[0.14em]">
                  Permanent Department
                </span>
                {dept.franchise && (
                  <>
                    <span className="text-[#F6F2EA]/60" aria-hidden="true">
                      ·
                    </span>
                    <Link
                      to={`/series/${slugify(dept.franchise)}`}
                      className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#C9A24B] hover:underline underline-offset-4 break-words"
                    >
                      Series: {dept.franchise}
                    </Link>
                  </>
                )}
              </div>
              <h1 className="font-display font-extrabold text-3xl sm:text-6xl tracking-tight text-[#F6F2EA] break-words">
                {dept.name}
              </h1>
              <p className="font-display text-base sm:text-xl font-medium text-[#C9A24B] break-words">
                {dept.tagline}
              </p>
              <p className="font-serif-body text-sm sm:text-lg text-[#F6F2EA]/90 max-w-2xl leading-relaxed break-words">
                {dept.description}
              </p>
            </div>

            {dept.coverImage && (
              <div className="hidden sm:block lg:col-span-4 aspect-[21/9] lg:aspect-[16/10] rounded-xl overflow-hidden bg-[#102826] border border-[#E6EFEC]/25 shadow-md">
                <EditorialImage
                  src={dept.coverImage}
                  alt={dept.name}
                  width={1200}
                  height={750}
                  eager
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </header>
        ) : (
          <header className="nn-glass rounded-xl p-4 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-end overflow-hidden min-w-0">
            <div className="lg:col-span-8 space-y-3 sm:space-y-4 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#DC3322] text-[#FFFFFF] font-display text-[10px] font-bold uppercase tracking-[0.14em]">
                  Permanent Department
                </span>
                {dept.franchise && (
                  <>
                    <span className="text-[#4E605D] dark:text-[#8FA6A2]" aria-hidden="true">
                      ·
                    </span>
                    <Link
                      to={`/series/${slugify(dept.franchise)}`}
                      className="font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link break-words"
                    >
                      Series: {dept.franchise}
                    </Link>
                  </>
                )}
              </div>
              <h1 className="font-display font-extrabold text-3xl sm:text-6xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {dept.name}
              </h1>
              <p className="font-display text-base sm:text-xl font-medium text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {dept.tagline}
              </p>
              <p className="font-serif-body text-sm sm:text-lg text-[#4E605D] dark:text-[#8FA6A2] max-w-2xl leading-relaxed break-words">
                {dept.description}
              </p>
            </div>

            {dept.coverImage && (
              <div className="hidden sm:block lg:col-span-4 aspect-[21/9] lg:aspect-[16/10] rounded-xl overflow-hidden bg-[#F6F2EA] dark:bg-[#102826] border border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 shadow-md">
                <EditorialImage
                  src={dept.coverImage}
                  alt={dept.name}
                  width={1200}
                  height={750}
                  eager
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </header>
        )}
      </EchoReveal>

      {/* Department Content Feed + Keyboard-Accessible Filters */}
      <section className="mt-6 sm:mt-10">
        <ScrollCard>
        <div className="p-3.5 sm:p-5 nn-glass rounded-xl space-y-3 sm:space-y-4 overflow-hidden min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
              Published in {dept.name}
            </h2>
            <span className="font-mono-tabular text-xs text-[#4E605D] dark:text-[#8FA6A2]">
              {filteredDeptArticles.length} of {deptArticles.length}{' '}
              {deptArticles.length === 1 ? 'dispatch' : 'dispatches'}
            </span>
          </div>

          {deptArticles.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-12 gap-2.5 sm:gap-3 items-end">
              <div
                className={`col-span-2 ${
                  seriesOptions.length > 1 && availableTags.length > 0
                    ? 'lg:col-span-5'
                    : seriesOptions.length > 1 || availableTags.length > 0
                    ? 'lg:col-span-6'
                    : 'lg:col-span-9'
                }`}
              >
                <label
                  htmlFor={`dept-search-${dept.slug}`}
                  className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
                >
                  Search
                </label>
                <ClearableSearchInput
                  id={`dept-search-${dept.slug}`}
                  label={`Search inside ${dept.name}`}
                  value={articleQuery}
                  onChange={(val) => {
                    setArticleQuery(val);
                    syncDeptParams({ q: val });
                  }}
                  placeholder={`Search ${dept.name}...`}
                  compact
                  className="w-full"
                />
              </div>

              {seriesOptions.length > 1 && (
                <div
                  className={`${
                    availableTags.length > 0 ? 'col-span-2 sm:col-span-1' : 'col-span-1'
                  } lg:col-span-3`}
                >
                  <label
                    htmlFor={`dept-series-${dept.slug}`}
                    className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
                  >
                    Series
                  </label>
                  <select
                    id={`dept-series-${dept.slug}`}
                    value={seriesFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSeriesFilter(val);
                      syncDeptParams({ series: val });
                    }}
                    className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
                  >
                    {seriesOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({opt.count})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {availableTags.length > 0 && (
                <div className="lg:col-span-2">
                  <label
                    htmlFor={`dept-tag-${dept.slug}`}
                    className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
                  >
                    Topic
                  </label>
                  <select
                    id={`dept-tag-${dept.slug}`}
                    value={tagFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTagFilter(val);
                      syncDeptParams({ tag: val });
                    }}
                    className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
                  >
                    <option value="all">All Topics</option>
                    {availableTags.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div
                className={`${
                  seriesOptions.length > 1 && availableTags.length > 0
                    ? 'lg:col-span-2'
                    : seriesOptions.length > 1 || availableTags.length > 0
                    ? 'lg:col-span-3'
                    : 'col-span-2 lg:col-span-3'
                }`}
              >
                <label
                  htmlFor={`dept-sort-${dept.slug}`}
                  className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
                >
                  Sort
                </label>
                <select
                  id={`dept-sort-${dept.slug}`}
                  value={sortBy}
                  onChange={(e) => {
                    const val = e.target.value as ArticleSortOption;
                    setSortBy(val);
                    syncDeptParams({ sort: val });
                  }}
                  className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
                >
                  <option value="newest">Newest First</option>
                  <option value="featured">Featured First</option>
                  <option value="shortest">Shortest Read</option>
                  <option value="longest">Longest Read</option>
                  <option value="oldest">Oldest First</option>
                </select>
              </div>
            </div>
          )}

          {deptArticles.length > 0 && hasArticleFilters && (
            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={resetArticleFilters}
                className="font-display text-xs font-bold uppercase tracking-wider editorial-link"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
        </ScrollCard>

        <div className="mt-6 sm:mt-8">
          {deptArticles.length === 0 ? (
            <EditorialEmptyState
              mark="n"
              eyebrow={dept.name}
              title={`No dispatches published in ${dept.name} yet.`}
              description="Our editors are commissioning new essays for this desk. Pitch a story or explore another Nervy Noise department."
              actionTo="/submit?tab=pitch"
              actionLabel="Submit a Pitch"
            />
          ) : filteredDeptArticles.length === 0 ? (
            <EditorialEmptyState
              mark="n"
              eyebrow="Filter Returned Zero Stories"
              title={`No ${dept.name} stories match these filters.`}
              description="Adjust your series, topic tag, or search keyword to see all published pieces in this desk."
              onReset={resetArticleFilters}
              resetLabel="Reset Desk Filters"
              actionTo="/stories"
              actionLabel="Browse All Stories"
            />
          ) : (
            <EchoStagger
              key={`${slug}-${seriesFilter}-${tagFilter}-${sortBy}-${articleQuery}`}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8"
            >
              {filteredDeptArticles.map((article) => (
                <EchoItem key={article.id}>
                  <StoryCard
                    article={article}
                    department={dept}
                    variant="feature"
                    horizontalMobile
                  />
                </EchoItem>
              ))}
            </EchoStagger>
          )}
        </div>
      </section>

      {/* Department-Specific Interactive Modules */}
      {slug === 'the-verdict' && (
        <section className="mt-10 sm:mt-14 pt-8 sm:pt-10 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 space-y-6 sm:space-y-8">
          {rankings.length > 0 && (
            <div
              role="tablist"
              aria-label="The Verdict sections: Reviews and Rankings"
              className="grid grid-cols-2 max-w-md gap-1 p-1 nn-glass rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={verdictTab === 'reviews'}
                onClick={() => {
                  setVerdictTab('reviews');
                  syncDeptParams({ tab: 'reviews', ranking: null });
                }}
                className={`relative rounded-xl py-2.5 px-3 font-display text-[11px] sm:text-xs font-bold uppercase tracking-wider min-h-[42px] leading-tight transition-colors ${
                  verdictTab === 'reviews'
                    ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                    : 'text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC]'
                }`}
              >
                {verdictTab === 'reviews' && (
                  <motion.span
                    layoutId="verdict-section-tab"
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                  />
                )}
                <span className="relative z-10">Reviews ({filteredReviews.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={verdictTab === 'rankings'}
                onClick={() => {
                  setVerdictTab('rankings');
                  syncDeptParams({ tab: 'rankings' });
                }}
                className={`relative rounded-xl py-2.5 px-3 font-display text-[11px] sm:text-xs font-bold uppercase tracking-wider min-h-[42px] leading-tight transition-colors ${
                  verdictTab === 'rankings'
                    ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                    : 'text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC]'
                }`}
              >
                {verdictTab === 'rankings' && (
                  <motion.span
                    layoutId="verdict-section-tab"
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                  />
                )}
                <span className="relative z-10">Rankings ({rankings.length})</span>
              </button>
            </div>
          )}

          {verdictTab === 'reviews' || rankings.length === 0 ? (
            <TabPanelTransition tabKey="verdict-reviews">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5 sm:mb-6">
                <div>
                  <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]">
                    Media Reviews &amp; Scores
                  </h2>
                  <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                    Scored on a disciplined 0–10 critical scale. Open any card for the full essay.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:flex sm:items-end gap-2.5 sm:gap-3">
                  <div>
                    <label
                      htmlFor="verdict-review-category"
                      className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
                    >
                      Format
                    </label>
                    <select
                      id="verdict-review-category"
                      value={reviewFilter}
                      onChange={(e) => {
                        const val = e.target.value as 'All' | ReviewSubjectType;
                        setReviewFilter(val);
                        syncDeptParams({ review: val });
                      }}
                      className="nn-input w-full sm:w-auto rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
                    >
                      {reviewCategoryOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value === 'All' ? 'All Formats' : opt.label} ({opt.count})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="verdict-review-sort"
                      className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
                    >
                      Sort
                    </label>
                    <select
                      id="verdict-review-sort"
                      value={reviewSort}
                      onChange={(e) => {
                        const val = e.target.value as ReviewSortOption;
                        setReviewSort(val);
                        syncDeptParams({ reviewSort: val });
                      }}
                      className="nn-input w-full sm:w-auto rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
                    >
                      <option value="newest">Latest Reviews</option>
                      <option value="highest">Highest Score</option>
                      <option value="lowest">Lowest Score</option>
                    </select>
                  </div>
                </div>
              </div>

              {filteredReviews.length === 0 ? (
                <EditorialEmptyState
                  mark="n"
                  eyebrow="The Verdict"
                  title={`No ${reviewFilter} reviews published yet.`}
                  description="Switch categories or reset the filter to browse all scored album, film, tech, and book critiques."
                  onReset={() => {
                    setReviewFilter('All');
                    setReviewSort('newest');
                    syncDeptParams({ review: 'All', reviewSort: 'newest' });
                  }}
                  resetLabel="Show All Reviews"
                />
              ) : (
                <EchoStagger key={`${reviewFilter}-${reviewSort}`} className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                  {filteredReviews.map((rev) => (
                    <EchoItem key={rev.id}>
                      <VerdictScoreCard review={rev} />
                    </EchoItem>
                  ))}
                </EchoStagger>
              )}
            </TabPanelTransition>
          ) : (
            <TabPanelTransition tabKey={`verdict-rankings-${selectedRankingSlug || 'list'}`}>
              {(() => {
                const activeBreakdown = selectedRankingSlug
                  ? rankings.find(
                      (r) => r.slug === selectedRankingSlug || r.id === selectedRankingSlug
                    )
                  : null;

                if (activeBreakdown) {
                  return (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRankingSlug(null);
                            syncDeptParams({ tab: 'rankings', ranking: null });
                          }}
                          className="nn-glass nn-card-interactive rounded-xl inline-flex items-center gap-2 px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[40px]"
                        >
                          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          All Ranking Headlines
                        </button>
                        <Link
                          to="/series/the-rankings"
                          className="editorial-link font-display text-xs font-bold uppercase tracking-[0.14em]"
                        >
                          Rankings Series Index →
                        </Link>
                      </div>

                      <div className="max-w-3xl">
                        <RankingListCard ranking={activeBreakdown} scrollReveal={false} />
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="space-y-5 sm:space-y-6">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]">
                          Cultural Rankings
                        </h2>
                        <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                          Select any headline below to open the numbered breakdown and critical notes.
                        </p>
                      </div>
                      <Link
                        to="/series/the-rankings"
                        className="editorial-link font-display text-xs font-bold uppercase tracking-[0.14em]"
                      >
                        Full Archive →
                      </Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                      {rankings.map((rnk) => (
                        <button
                          key={rnk.id}
                          type="button"
                          onClick={() => {
                            const key = rnk.slug || rnk.id;
                            setSelectedRankingSlug(key);
                            syncDeptParams({ tab: 'rankings', ranking: key });
                          }}
                          className="group nn-glass nn-card-interactive rounded-xl p-5 sm:p-6 text-left flex flex-col justify-between gap-4 overflow-hidden min-w-0"
                        >
                          <div className="space-y-2.5 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-block rounded-lg px-2.5 py-0.5 bg-[#DC3322] text-[#FFFFFF] text-[10px] font-display font-bold uppercase tracking-[0.14em]">
                                The Rankings
                              </span>
                              <span className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2]">
                                {rnk.entries.length} Entries · {rnk.publishedAt}
                              </span>
                            </div>

                            <h3 className="font-display font-extrabold text-xl sm:text-2xl leading-snug text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#C9A24B] transition-colors break-words">
                              {rnk.title}
                            </h3>

                            <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed line-clamp-2 break-words">
                              {rnk.deck}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#0C1F1E]/14 dark:border-[#E6EFEC]/14 flex items-center justify-between gap-3 w-full">
                            <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] inline-flex items-center gap-1.5 group-hover:translate-x-0.5 transition-transform">
                              View Breakdown
                              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </TabPanelTransition>
          )}
        </section>
      )}

      {slug === 'the-reflection' && dilemmas.length > 0 && (
        <section className="mt-10 sm:mt-14 pt-8 sm:pt-10 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 space-y-6 sm:space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]">
                Reader Dilemmas &amp; Advice
              </h2>
              <p className="font-serif-body text-sm sm:text-base text-[#4E605D] dark:text-[#8FA6A2] mt-1">
                All reader replies enter our editorial moderation queue before appearing publicly.
              </p>
            </div>
            <Link
              to="/submit?tab=dilemma"
              className="px-5 py-3 rounded-xl bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#07524C] hover:text-[#F6F2EA] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] shadow-sm min-h-[44px] inline-flex items-center"
            >
              Send a Dilemma
            </Link>
          </div>

          {dilemmas.map((dil) => (
            <DilemmaCard
              key={dil.id}
              dilemma={dil}
              approvedReplies={repliesMap[dil.id] || []}
            />
          ))}
        </section>
      )}

      {slug === 'opinion-desk' && polls.length > 0 && (
        <section className="mt-10 sm:mt-14 pt-8 sm:pt-10 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 max-w-xl">
          <PollWidget
            poll={polls.find((p) => p.status === 'active') || polls[0]}
            previousPolls={polls.filter(
              (p) => p.id !== (polls.find((x) => x.status === 'active') || polls[0]).id
            )}
            archiveLinkTo="/mailroom#poll"
            onVoted={updateLocalPoll}
          />
        </section>
      )}
    </div>
  );
}
