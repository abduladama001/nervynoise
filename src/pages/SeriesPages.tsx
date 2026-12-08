import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  type ArticleSortOption,
  filterArticlesBySeries,
  filterReviews,
  filterSeriesCatalog,
  getSeriesCatalog,
  type ReviewSortOption,
  type SeriesDefinition,
} from '../services/editorialService';
import type { ReviewSubjectType } from '../types/editorial';
import {
  ClearableSearchInput,
  EditorialEmptyState,
  RankingListCard,
  StoryCard,
  VerdictScoreCard,
} from '../components/EditorialPrimitives';
import { EDITORIAL_EASE, EchoItem, EchoReveal, EchoStagger, ScrollCard } from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';

export function SeriesIndexPage() {
  const { articles, departments, reviews, rankings, dilemmas } = usePublicationData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categoryFilter, setCategoryFilter] = useState<'all' | SeriesDefinition['category']>(
    (searchParams.get('category') as 'all' | SeriesDefinition['category']) || 'all'
  );
  const [queryText, setQueryText] = useState<string>(searchParams.get('q') || '');
  const [openSeriesSlug, setOpenSeriesSlug] = useState<string | null>(null);

  const catalog = useMemo(
    () => getSeriesCatalog(articles, departments),
    [articles, departments]
  );

  const deptBySlug = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.slug, d])),
    [departments]
  );

  const categoryOptions = useMemo(
    () => [
      { value: 'all' as const, label: 'All Series', count: catalog.length },
      {
        value: 'reporting' as const,
        label: 'Essays & Reporting',
        count: catalog.filter((s) => s.category === 'reporting').length,
      },
      {
        value: 'criticism' as const,
        label: 'Criticism & Lists',
        count: catalog.filter((s) => s.category === 'criticism').length,
      },
      {
        value: 'participation' as const,
        label: 'Reader Forums',
        count: catalog.filter((s) => s.category === 'participation').length,
      },
    ],
    [catalog]
  );

  const filteredSeries = useMemo(
    () => filterSeriesCatalog(catalog, { category: categoryFilter, query: queryText }),
    [catalog, categoryFilter, queryText]
  );

  const syncParams = (
    nextCategory: 'all' | SeriesDefinition['category'],
    nextQuery: string
  ) => {
    const params: Record<string, string> = {};
    if (nextCategory !== 'all') params.category = nextCategory;
    if (nextQuery.trim()) params.q = nextQuery.trim();
    setSearchParams(params);
  };

  const resetFilters = () => {
    setCategoryFilter('all');
    setQueryText('');
    setSearchParams({});
  };

  const getSeriesEntryCount = (slug: string, articleCount: number) => {
    if (slug === 'media-reviews') return articleCount + reviews.length;
    if (slug === 'the-rankings') return articleCount + rankings.length;
    if (slug === 'reader-dilemmas') return articleCount + dilemmas.length;
    return articleCount;
  };

  const hasActiveFilters = categoryFilter !== 'all' || queryText.trim() !== '';

  useHead({
    title: 'Editorial Series & Franchises — Nervy Noise',
    description:
      'Explore recurring Nervy Noise series including The Feature, Local Files, The Other Side, Media Reviews, The Rankings, Reader Dilemmas, and The Mailroom.',
    path: '/series',
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <EchoReveal immediate>
        <header className="pb-6 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25">
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
            Recurring Formats
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC]">
            Editorial Series
          </h1>
          <p className="mt-2 sm:mt-3 font-serif-body text-base sm:text-lg text-[#465653] dark:text-[#9CB2AC] max-w-2xl">
            Across our six departments, Nervy Noise runs recurring columns and reporting formats—each
            with its own rhythm, argument style, and archive.
          </p>
        </header>
      </EchoReveal>

      {/* Unified Series Filters */}
      <ScrollCard>
        <section
          aria-label="Filter editorial series"
          className="mt-5 sm:mt-6 p-3.5 sm:p-5 nn-glass rounded-xl space-y-3 overflow-hidden min-w-0"
        >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-end">
          <div className="sm:col-span-5">
            <label
              htmlFor="series-format-filter"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
            >
              Format
            </label>
            <select
              id="series-format-filter"
              value={categoryFilter}
              onChange={(e) => {
                const val = e.target.value as 'all' | SeriesDefinition['category'];
                setCategoryFilter(val);
                syncParams(val, queryText);
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
            >
              {categoryOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-7">
            <span className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5">
              Search
            </span>
            <ClearableSearchInput
              id="series-index-search"
              label="Search editorial series"
              value={queryText}
              onChange={(val) => {
                setQueryText(val);
                syncParams(categoryFilter, val);
              }}
              placeholder="Filter series by title or beat..."
              compact
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono-tabular text-[#465653] dark:text-[#9CB2AC]">
          <span>
            Showing {filteredSeries.length} of {catalog.length} recurring series
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="editorial-link font-display font-bold uppercase tracking-wider min-h-[36px]"
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>
      </ScrollCard>

      {filteredSeries.length === 0 ? (
        <div className="mt-8 sm:mt-10">
          <EditorialEmptyState
            mark="nn"
            eyebrow="No Matching Series"
            title="No editorial series match your filter."
            description="Reset the format filter or search keyword to view all recurring Nervy Noise columns and franchises."
            onReset={resetFilters}
            resetLabel="Show All Series"
            actionTo="/departments"
            actionLabel="Explore Departments"
          />
        </div>
      ) : (
        <>
          {/* Mobile: Clean Single-Open Borderless Accordion */}
          <EchoStagger className="md:hidden mt-6 space-y-2.5">
            {filteredSeries.map((series) => {
              const seriesArticles = filterArticlesBySeries(articles, series.slug);
              const totalEntries = getSeriesEntryCount(series.slug, seriesArticles.length);
              const isOpen = openSeriesSlug === series.slug;

              return (
                <EchoItem key={series.slug} className="nn-glass rounded-xl overflow-hidden min-w-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenSeriesSlug((prev) => (prev === series.slug ? null : series.slug))
                    }
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left min-h-[56px] min-w-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                        <span>{series.cadence}</span>
                        <span className="text-[#465653] dark:text-[#9CB2AC]">
                          · {totalEntries} {totalEntries === 1 ? 'Entry' : 'Entries'}
                        </span>
                      </div>
                      <p className="font-display font-bold text-lg text-[#0C1F1E] dark:text-[#E6EFEC] line-clamp-2 break-words">
                        {series.name}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#07524C] dark:text-[#FFC45B] transition-transform duration-200 ${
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
                            {series.tagline}
                          </p>
                          <p className="font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC] leading-relaxed">
                            {series.description}
                          </p>
                          {seriesArticles.length > 0 && (
                            <div className="space-y-2.5 pt-1">
                              {seriesArticles.slice(0, 2).map((art) => (
                                <StoryCard
                                  key={art.id}
                                  article={art}
                                  department={deptBySlug[art.departmentSlug]}
                                  variant="compact"
                                  horizontalMobile
                                />
                              ))}
                            </div>
                          )}
                          <Link
                            to={`/series/${series.slug}`}
                            className="inline-flex items-center justify-center w-full rounded-xl px-4 py-2.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.14em] min-h-[44px]"
                          >
                            Open {series.name} →
                          </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </EchoItem>
              );
            })}
          </EchoStagger>

          {/* Desktop: Full Series Cards */}
          <div className="hidden md:block mt-8 space-y-8">
          {filteredSeries.map((series) => {
            const seriesArticles = filterArticlesBySeries(articles, series.slug);
            const totalEntries = getSeriesEntryCount(series.slug, seriesArticles.length);

            return (
              <EchoReveal key={series.slug}>
                <section className="nn-glass rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start overflow-hidden min-w-0">
                  <div className="lg:col-span-5 space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-display font-bold uppercase tracking-[0.14em]">
                    <span className="text-[#07524C] dark:text-[#FFC45B]">{series.cadence}</span>
                    <span className="text-[#465653] dark:text-[#9CB2AC]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono-tabular text-[#465653] dark:text-[#9CB2AC]">
                      {totalEntries} {totalEntries === 1 ? 'Entry' : 'Entries'}
                    </span>
                  </div>

                  <h2 className="font-display font-extrabold text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]">
                    <Link
                      to={`/series/${series.slug}`}
                      className="hover:text-[#07524C] dark:hover:text-[#FFC45B] transition-colors"
                    >
                      {series.name}
                    </Link>
                  </h2>

                  <p className="font-display font-medium text-base text-[#0C1F1E] dark:text-[#E6EFEC]">
                    {series.tagline}
                  </p>
                  <p className="font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] leading-relaxed">
                    {series.description}
                  </p>

                  {series.departmentSlugs.length > 0 && (
                    <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-display">
                      <span className="text-[#465653] dark:text-[#9CB2AC] uppercase tracking-wider text-[10px] font-bold">
                        Desks:
                      </span>
                      {series.departmentSlugs.map((dSlug) => (
                        <Link
                          key={dSlug}
                          to={`/${dSlug}`}
                          className="editorial-link font-semibold"
                        >
                          {deptBySlug[dSlug]?.name || dSlug}
                        </Link>
                      ))}
                    </div>
                  )}

                  <Link
                    to={`/series/${series.slug}`}
                    className="editorial-link inline-flex items-center gap-1.5 pt-2 font-display text-xs font-bold uppercase tracking-[0.14em]"
                  >
                    Open {series.name} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="lg:col-span-7">
                  {seriesArticles.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {seriesArticles.slice(0, 2).map((art) => (
                        <StoryCard
                          key={art.id}
                          article={art}
                          department={deptBySlug[art.departmentSlug]}
                          variant="compact"
                        />
                      ))}
                    </div>
                  ) : series.slug === 'media-reviews' && reviews.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {reviews.slice(0, 2).map((rev) => (
                        <VerdictScoreCard key={rev.id} review={rev} />
                      ))}
                    </div>
                  ) : series.slug === 'the-rankings' && rankings.length > 0 ? (
                    <RankingListCard ranking={rankings[0]} />
                  ) : (
                    <EditorialEmptyState
                      compact
                      mark="n"
                      eyebrow={series.name}
                      title={
                        series.slug === 'the-mailroom'
                          ? 'Open for reader letters and responses'
                          : 'Next installment in editorial prep'
                      }
                      description={
                        series.slug === 'the-mailroom'
                          ? 'Send a thoughtful response or counter-argument to an essay and join the conversation.'
                          : 'Read upcoming dispatches or contribute an idea directly to our editorial desk.'
                      }
                      actionTo={
                        series.slug === 'reader-dilemmas'
                          ? '/submit?tab=dilemma'
                          : series.slug === 'the-mailroom'
                            ? '/submit?tab=mailroom'
                            : '/submit?tab=pitch'
                      }
                      actionLabel={
                        series.slug === 'reader-dilemmas'
                          ? 'Send a Dilemma'
                          : series.slug === 'the-mailroom'
                            ? 'Write to The Mailroom'
                            : 'Pitch This Series'
                      }
                    />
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

export function SeriesDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { articles, departments, reviews, rankings, dilemmas } = usePublicationData();

  const catalog = useMemo(
    () => getSeriesCatalog(articles, departments),
    [articles, departments]
  );
  const series = catalog.find((s) => s.slug === slug);

  const deptBySlug = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.slug, d])),
    [departments]
  );

  const [deptFilter, setDeptFilter] = useState<string>(searchParams.get('dept') || 'all');
  const [tagFilter, setTagFilter] = useState<string>(searchParams.get('tag') || 'all');
  const [sortBy, setSortBy] = useState<ArticleSortOption>(
    (searchParams.get('sort') as ArticleSortOption) || 'newest'
  );
  const [queryText, setQueryText] = useState<string>(searchParams.get('q') || '');

  const [reviewFilter, setReviewFilter] = useState<'All' | ReviewSubjectType>(
    (searchParams.get('review') as 'All' | ReviewSubjectType) || 'All'
  );
  const [reviewSort, setReviewSort] = useState<ReviewSortOption>(
    (searchParams.get('reviewSort') as ReviewSortOption) || 'newest'
  );

  const prevSlugRef = useRef(slug);
  useEffect(() => {
    if (prevSlugRef.current !== slug) {
      prevSlugRef.current = slug;
      setDeptFilter('all');
      setTagFilter('all');
      setSortBy('newest');
      setQueryText('');
      setReviewFilter('All');
      setReviewSort('newest');
      setSearchParams({}, { replace: true });
    }
  }, [slug, setSearchParams]);

  const syncSeriesParams = (overrides: {
    dept?: string;
    tag?: string;
    sort?: ArticleSortOption;
    q?: string;
    review?: 'All' | ReviewSubjectType;
    reviewSort?: ReviewSortOption;
  }) => {
    const nextDept = overrides.dept ?? deptFilter;
    const nextTag = overrides.tag ?? tagFilter;
    const nextSort = overrides.sort ?? sortBy;
    const nextQ = overrides.q ?? queryText;
    const nextReview = overrides.review ?? reviewFilter;
    const nextReviewSort = overrides.reviewSort ?? reviewSort;

    const params: Record<string, string> = {};
    if (nextDept !== 'all') params.dept = nextDept;
    if (nextTag !== 'all') params.tag = nextTag;
    if (nextSort !== 'newest') params.sort = nextSort;
    if (nextQ.trim()) params.q = nextQ.trim();
    if (nextReview !== 'All') params.review = nextReview;
    if (nextReviewSort !== 'newest') params.reviewSort = nextReviewSort;
    setSearchParams(params, { replace: true });
  };

  const seriesArticles = useMemo(
    () => filterArticlesBySeries(articles, slug, { sortBy: 'newest' }),
    [articles, slug]
  );

  const deptFilterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    seriesArticles.forEach((a) => {
      counts.set(a.departmentSlug, (counts.get(a.departmentSlug) || 0) + 1);
    });
    return [
      { value: 'all', label: 'All Desks', count: seriesArticles.length },
      ...Array.from(counts.entries()).map(([dSlug, count]) => ({
        value: dSlug,
        label: deptBySlug[dSlug]?.name || dSlug,
        count,
      })),
    ];
  }, [seriesArticles, deptBySlug]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    seriesArticles.forEach((a) => (a.tags || []).forEach((t) => set.add(t)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [seriesArticles]);

  const filteredSeriesArticles = useMemo(
    () =>
      filterArticlesBySeries(articles, slug, {
        departmentSlug: deptFilter,
        tag: tagFilter,
        query: queryText,
        sortBy,
      }),
    [articles, slug, deptFilter, tagFilter, queryText, sortBy]
  );

  const filteredReviews = useMemo(
    () => filterReviews(reviews, { subjectType: reviewFilter, sortBy: reviewSort }),
    [reviews, reviewFilter, reviewSort]
  );

  const reviewOptions = useMemo(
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
    title: series ? `${series.name} — Series | Nervy Noise` : 'Series Not Found — Nervy Noise',
    description: series
      ? series.description
      : 'The requested Nervy Noise editorial series does not exist.',
    path: `/series/${slug}`,
    noIndex: !series,
  });

  if (!series) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EditorialEmptyState
          mark="nn"
          eyebrow="Series Not Found"
          title="This editorial series does not exist."
          description="Browse all recurring Nervy Noise columns and franchises or return to the stories archive."
          actionTo="/series"
          actionLabel="View All Series"
        />
      </div>
    );
  }

  const hasArticleFilters =
    deptFilter !== 'all' || tagFilter !== 'all' || sortBy !== 'newest' || queryText.trim() !== '';

  const resetArticleFilters = () => {
    setDeptFilter('all');
    setTagFilter('all');
    setSortBy('newest');
    setQueryText('');
    syncSeriesParams({ dept: 'all', tag: 'all', sort: 'newest', q: '' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <Link
        to="/series"
        className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> All Series
      </Link>

      <EchoReveal immediate>
        <header className="mt-4 pb-6 sm:pb-10 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs font-display font-bold uppercase tracking-[0.14em]">
            <span className="px-2.5 py-0.5 rounded-lg bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E]">
              {series.cadence}
            </span>
            {series.departmentSlugs.map((dSlug) => (
              <React.Fragment key={dSlug}>
                <span className="text-[#465653] dark:text-[#9CB2AC]" aria-hidden="true">
                  ·
                </span>
                <Link to={`/${dSlug}`} className="editorial-link">
                  {deptBySlug[dSlug]?.name || dSlug}
                </Link>
              </React.Fragment>
            ))}
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-6xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            {series.name}
          </h1>
          <p className="font-display text-base sm:text-xl font-medium text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            {series.tagline}
          </p>
          <p className="font-serif-body text-sm sm:text-lg text-[#465653] dark:text-[#9CB2AC] max-w-2xl leading-relaxed break-words">
            {series.description}
          </p>
        </header>
      </EchoReveal>

      {/* Series Stories + Keyboard-Accessible Filters */}
      <section className="mt-6 sm:mt-10">
        <ScrollCard>
        <div className="p-3.5 sm:p-5 nn-glass rounded-xl space-y-3 overflow-hidden min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC]">
              Dispatches in {series.name}
            </h2>
            <div className="flex items-center gap-3 font-mono-tabular text-xs text-[#465653] dark:text-[#9CB2AC]">
              <span>
                {filteredSeriesArticles.length} of {seriesArticles.length}{' '}
                {seriesArticles.length === 1 ? 'story' : 'stories'}
              </span>
              {hasArticleFilters && (
                <button
                  type="button"
                  onClick={resetArticleFilters}
                  className="editorial-link font-display font-bold uppercase tracking-wider"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {seriesArticles.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 sm:gap-3 items-end">
              {deptFilterOptions.length > 1 && (
                <div className="col-span-1 sm:col-span-3">
                  <label
                    htmlFor={`series-dept-${series.slug}`}
                    className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
                  >
                    Desk
                  </label>
                  <select
                    id={`series-dept-${series.slug}`}
                    value={deptFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDeptFilter(val);
                      syncSeriesParams({ dept: val });
                    }}
                    className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
                  >
                    {deptFilterOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({opt.count})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {availableTags.length > 0 && (
                <div className="col-span-1 sm:col-span-3">
                  <label
                    htmlFor={`series-tag-${series.slug}`}
                    className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
                  >
                    Topic
                  </label>
                  <select
                    id={`series-tag-${series.slug}`}
                    value={tagFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTagFilter(val);
                      syncSeriesParams({ tag: val });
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

              <div className="col-span-2 sm:col-span-3">
                <label
                  htmlFor={`series-sort-${series.slug}`}
                  className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
                >
                  Sort
                </label>
                <select
                  id={`series-sort-${series.slug}`}
                  value={sortBy}
                  onChange={(e) => {
                    const val = e.target.value as ArticleSortOption;
                    setSortBy(val);
                    syncSeriesParams({ sort: val });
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

              <div
                className={`col-span-2 ${
                  deptFilterOptions.length > 1 && availableTags.length > 0
                    ? 'sm:col-span-3'
                    : deptFilterOptions.length > 1 || availableTags.length > 0
                      ? 'sm:col-span-6'
                      : 'sm:col-span-9'
                }`}
              >
                <span className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5">
                  Search
                </span>
                <ClearableSearchInput
                  id={`series-search-${series.slug}`}
                  label={`Search within ${series.name}`}
                  value={queryText}
                  onChange={(val) => {
                    setQueryText(val);
                    syncSeriesParams({ q: val });
                  }}
                  placeholder={`Search ${series.name}...`}
                  compact
                  className="w-full"
                />
              </div>
            </div>
          )}
        </div>
        </ScrollCard>

        <div className="mt-6 sm:mt-8">
          {seriesArticles.length === 0 &&
          series.slug !== 'media-reviews' &&
          series.slug !== 'the-rankings' &&
          series.slug !== 'reader-dilemmas' ? (
            <EditorialEmptyState
              mark="nn"
              eyebrow={series.name}
              title={
                series.slug === 'the-mailroom'
                  ? 'The Mailroom awaits your letter.'
                  : `No published essays in ${series.name} yet.`
              }
              description={
                series.slug === 'the-mailroom'
                  ? 'Submit a response to a recent essay, flag a nuance we missed, or pitch an ongoing debate for our next curated letters edition.'
                  : 'New dispatches for this series are being commissioned. Explore our other columns or pitch an idea.'
              }
              actionTo={series.slug === 'the-mailroom' ? '/submit?tab=mailroom' : '/submit?tab=pitch'}
              actionLabel={series.slug === 'the-mailroom' ? 'Write to The Mailroom' : 'Pitch This Series'}
            />
          ) : seriesArticles.length > 0 && filteredSeriesArticles.length === 0 ? (
            <EditorialEmptyState
              mark="n"
              eyebrow="No Stories Match"
              title={`No ${series.name} stories match these filters.`}
              description="Reset the department, topic, or search filters to view every piece published under this series."
              onReset={resetArticleFilters}
              resetLabel="Reset Series Filters"
              actionTo="/stories"
              actionLabel="All Stories"
            />
          ) : (
            filteredSeriesArticles.length > 0 && (
              <EchoStagger
                key={`${slug}-${deptFilter}-${tagFilter}-${sortBy}-${queryText}`}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8"
              >
                {filteredSeriesArticles.map((article) => (
                  <EchoItem key={article.id}>
                    <StoryCard
                      article={article}
                      department={deptBySlug[article.departmentSlug]}
                      variant="feature"
                      horizontalMobile
                    />
                  </EchoItem>
                ))}
              </EchoStagger>
            )
          )}
        </div>
      </section>

      {/* Series-Specific Formats */}
      {series.slug === 'media-reviews' && (
        <section className="mt-14 pt-10 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-display font-extrabold text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]">
                Scored Reviews Archive
              </h2>
              <p className="font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC]">
                Every critique filed under The Verdict’s 0–10 rubric.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex items-end gap-2.5 sm:gap-3">
              <div>
                <label
                  htmlFor="series-review-medium"
                  className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
                >
                  Medium
                </label>
                <select
                  id="series-review-medium"
                  value={reviewFilter}
                  onChange={(e) => {
                    const val = e.target.value as 'All' | ReviewSubjectType;
                    setReviewFilter(val);
                    syncSeriesParams({ review: val });
                  }}
                  className="nn-input w-full sm:w-auto rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
                >
                  {reviewOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.count})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="series-review-sort"
                  className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
                >
                  Sort
                </label>
                <select
                  id="series-review-sort"
                  value={reviewSort}
                  onChange={(e) => {
                    const val = e.target.value as ReviewSortOption;
                    setReviewSort(val);
                    syncSeriesParams({ reviewSort: val });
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
              eyebrow="Media Reviews"
              title={`No ${reviewFilter} reviews found.`}
              description="Reset the category filter to view all scored critiques."
              onReset={() => {
                setReviewFilter('All');
                setReviewSort('newest');
                syncSeriesParams({ review: 'All', reviewSort: 'newest' });
              }}
              resetLabel="Show All Reviews"
            />
          ) : (
            <EchoStagger key={`${reviewFilter}-${reviewSort}`} className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {filteredReviews.map((rev) => (
                <EchoItem key={rev.id}>
                  <VerdictScoreCard review={rev} />
                </EchoItem>
              ))}
            </EchoStagger>
          )}
        </section>
      )}

      {series.slug === 'the-rankings' && (
        <section className="mt-14 pt-10 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display font-extrabold text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]">
                Curated Lists & Indices
              </h2>
              <p className="font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC]">
                Seasonal rankings compiled by our editors—or nominate a scene to watch.
              </p>
            </div>
            <Link
              to="/submit?tab=ranking"
              className="px-5 py-3 rounded-xl bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#07524C] hover:text-[#F6F2EA] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] shadow-sm min-h-[44px] inline-flex items-center"
            >
              Nominate for The Rankings
            </Link>
          </div>
          {rankings.length === 0 ? (
            <EditorialEmptyState
              mark="n"
              eyebrow="The Rankings"
              title="No ranking lists published yet."
              description="Nominate a space, record, or cultural phenomenon for our next seasonal index."
              actionTo="/submit?tab=ranking"
              actionLabel="Send Nomination"
            />
          ) : (
            <>
              <div className="lg:hidden">
                <RankingListCard
                  ranking={rankings[0]}
                  previousRankings={rankings.slice(1)}
                />
              </div>
              <div className="hidden lg:grid grid-cols-2 gap-8">
                {rankings.map((rnk) => (
                  <RankingListCard key={rnk.id} ranking={rnk} />
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {series.slug === 'reader-dilemmas' && (
        <section className="mt-14 pt-10 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display font-extrabold text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]">
                Open Dilemmas
              </h2>
              <p className="font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC]">
                Read editorial advice and moderated reader responses inside The Reflection.
              </p>
            </div>
            <Link
              to="/submit?tab=dilemma"
              className="px-5 py-3 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] shadow-sm min-h-[44px] inline-flex items-center"
            >
              Submit a Dilemma
            </Link>
          </div>
          {dilemmas.length === 0 ? (
            <EditorialEmptyState
              mark="n"
              eyebrow="Reader Dilemmas"
              title="No active dilemmas on the board."
              description="Send an anonymous dilemma to our editors and readers for thoughtful counsel."
              actionTo="/submit?tab=dilemma"
              actionLabel="Submit a Dilemma"
            />
          ) : (
            <EchoStagger className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dilemmas.map((dil) => (
                <EchoItem key={dil.id} className="h-full">
                  <div className="nn-glass nn-card-interactive rounded-xl p-4 sm:p-6 space-y-3 overflow-hidden min-w-0 h-full">
                    <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B] break-words">
                      {dil.submittedByLabel}
                    </span>
                    <h3 className="font-display text-xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                      {dil.title}
                    </h3>
                    <p className="font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] leading-relaxed line-clamp-4 break-words">
                      {dil.question}
                    </p>
                    <Link
                      to="/the-reflection"
                      className="editorial-link inline-block pt-2 font-display text-xs font-bold uppercase tracking-[0.14em]"
                    >
                      Read Full Advice & Reply →
                    </Link>
                  </div>
                </EchoItem>
              ))}
            </EchoStagger>
          )}
        </section>
      )}
    </div>
  );
}
