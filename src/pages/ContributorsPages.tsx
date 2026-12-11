import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  type ArticleSortOption,
  type ContributorFilterOption,
  type ContributorSortOption,
  filterArticles,
  filterContributors,
} from '../services/editorialService';
import type { Contributor } from '../types/editorial';
import {
  ClearableSearchInput,
  EditorialEmptyState,
  EditorialImage,
  StoryCard,
  VerdictScoreCard,
} from '../components/EditorialPrimitives';
import { EchoItem, EchoReveal, EchoStagger, ScrollCard } from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';

function ContributorAvatar({
  contributor,
  size = 'md',
}: {
  contributor: Contributor;
  size?: 'md' | 'lg';
}) {
  const initials = contributor.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const dim = size === 'lg' ? 'w-20 h-20 text-2xl rounded-xl' : 'w-14 h-14 text-lg rounded-xl';

  if (contributor.avatarUrl) {
    return (
      <div
        className={`${dim} shrink-0 overflow-hidden border border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 bg-[#F6F2EA] dark:bg-[#102826] shadow-xs`}
      >
        <EditorialImage
          src={contributor.avatarUrl}
          alt={contributor.name}
          width={240}
          height={240}
          className="w-full h-full object-cover"
          fallbackLabel={initials}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${dim} shrink-0 flex items-center justify-center border border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 bg-[#F6F2EA]/85 dark:bg-[#102826]/85 backdrop-blur-sm font-display font-extrabold tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] relative shadow-xs`}
    >
      <span className="absolute translate-x-[2px] translate-y-[2px] text-[#07524C]/30 dark:text-[#C9A24B]/30 select-none">
        {initials}
      </span>
      <span className="relative">{initials}</span>
    </div>
  );
}

export function ContributorsIndexPage() {
  const { contributors, articles, reviews, departments } = usePublicationData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filterBy, setFilterBy] = useState<ContributorFilterOption>(
    (searchParams.get('filter') as ContributorFilterOption) || 'all'
  );
  const [sortBy, setSortBy] = useState<ContributorSortOption>(
    (searchParams.get('sort') as ContributorSortOption) || 'featured'
  );
  const [queryText, setQueryText] = useState<string>(searchParams.get('q') || '');

  const deptBySlug = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.slug, d])),
    [departments]
  );

  const spotlight = useMemo(
    () => contributors.find((c) => c.isSpotlight) || contributors[0],
    [contributors]
  );

  const filterOptions = useMemo(
    () => [
      { value: 'all' as const, label: 'All Writers', count: contributors.length },
      {
        value: 'lagos' as const,
        label: 'Lagos',
        count: filterContributors(contributors, articles, { filter: 'lagos' }).length,
      },
      {
        value: 'diaspora' as const,
        label: 'Multi-City',
        count: filterContributors(contributors, articles, { filter: 'diaspora' }).length,
      },
      {
        value: 'spotlight' as const,
        label: 'Spotlight',
        count: contributors.filter((c) => c.isSpotlight).length,
      },
    ],
    [contributors, articles]
  );

  const filtered = useMemo(
    () =>
      filterContributors(contributors, articles, {
        filter: filterBy,
        query: queryText,
        sortBy,
      }),
    [contributors, articles, filterBy, queryText, sortBy]
  );

  const syncParams = (
    nextFilter: ContributorFilterOption,
    nextSort: ContributorSortOption,
    nextQuery: string
  ) => {
    const params: Record<string, string> = {};
    if (nextFilter !== 'all') params.filter = nextFilter;
    if (nextSort !== 'featured') params.sort = nextSort;
    if (nextQuery.trim()) params.q = nextQuery.trim();
    setSearchParams(params);
  };

  const resetFilters = () => {
    setFilterBy('all');
    setSortBy('featured');
    setQueryText('');
    setSearchParams({});
  };

  const hasActiveFilters =
    filterBy !== 'all' || sortBy !== 'featured' || queryText.trim() !== '';

  useHead({
    title: 'Contributors — Nervy Noise',
    description: 'Meet the writers, critics, reporters, and editors behind Nervy Noise.',
    path: '/contributors',
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <EchoReveal immediate>
        <header className="p-5 sm:p-10 nn-glass-petrol rounded-xl text-[#F6F2EA] border-t-4 border-[#DC3322]">
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#C9A24B]">
            Masthead &amp; Writers
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[#F6F2EA]">
            Contributors
          </h1>
          <p className="mt-2 sm:mt-3 font-serif-body text-sm sm:text-lg text-[#F6F2EA]/90 max-w-2xl">
            Writers, cultural critics, hardware reporters, and columnists filing from Lagos, Abuja,
            and across the Nigerian diaspora.
          </p>
        </header>
      </EchoReveal>

      {/* Spotlight Contributor Feature */}
      {spotlight && (
        <ScrollCard>
          <section
            aria-labelledby="contributor-spotlight-heading"
            className="mt-5 sm:mt-8 nn-glass rounded-xl p-4 sm:p-8 overflow-hidden min-w-0"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 min-w-0">
              <div className="flex items-start gap-3.5 sm:gap-5 min-w-0 flex-1">
                <ContributorAvatar contributor={spotlight} size="md" />
                <div className="space-y-1 sm:space-y-1.5 max-w-2xl min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-[0.14em]">
                    <span className="px-2 py-0.5 rounded-md bg-[#C9A24B] text-[#0C1F1E]">
                      Spotlight
                    </span>
                    {spotlight.location && (
                      <span className="text-[#4E605D] dark:text-[#8FA6A2]">
                        · {spotlight.location}
                      </span>
                    )}
                  </div>
                  <h2
                    id="contributor-spotlight-heading"
                    className="font-display font-extrabold text-xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words"
                  >
                    <Link
                      to={`/contributors/${spotlight.slug}`}
                      className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                    >
                      {spotlight.name}
                    </Link>
                  </h2>
                  <p className="font-display text-xs font-semibold text-[#4E605D] dark:text-[#8FA6A2] break-words">
                    {spotlight.roleTitle}
                  </p>
                  <p className="pt-1 font-serif-body text-xs sm:text-base text-[#0C1F1E]/90 dark:text-[#E6EFEC]/90 leading-relaxed line-clamp-2 sm:line-clamp-none break-words">
                    {spotlight.bio}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 sm:gap-3 shrink-0">
                <Link
                  to={`/contributors/${spotlight.slug}`}
                  className="flex-1 sm:flex-none justify-center inline-flex items-center px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] shadow-sm min-h-[42px] whitespace-nowrap"
                >
                  View Archive
                </Link>
                <Link
                  to="/submit?tab=contributor"
                  className="flex-1 sm:flex-none justify-center inline-flex items-center px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/35 bg-[#F6F2EA]/70 dark:bg-[#102826]/70 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] transition-colors min-h-[42px] whitespace-nowrap"
                >
                  Apply to Write
                </Link>
              </div>
            </div>
          </section>
        </ScrollCard>
      )}

      {/* Unified Directory Filters */}
      <ScrollCard>
      <section
        aria-label="Filter contributors"
        className="mt-5 sm:mt-8 p-3.5 sm:p-5 nn-glass rounded-xl space-y-3 overflow-hidden min-w-0"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-end">
          <div className="sm:col-span-4">
            <label
              htmlFor="contributors-beat-filter"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Beat / City
            </label>
            <select
              id="contributors-beat-filter"
              value={filterBy}
              onChange={(e) => {
                const val = e.target.value as ContributorFilterOption;
                setFilterBy(val);
                syncParams(val, sortBy, queryText);
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
            >
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-5">
            <span className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5">
              Search
            </span>
            <ClearableSearchInput
              id="contributors-search"
              label="Search contributors by name, beat, or city"
              value={queryText}
              onChange={(val) => {
                setQueryText(val);
                syncParams(filterBy, sortBy, val);
              }}
              placeholder="Search name, beat, city..."
              compact
              className="w-full"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="contributors-sort"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Sort
            </label>
            <select
              id="contributors-sort"
              value={sortBy}
              onChange={(e) => {
                const val = e.target.value as ContributorSortOption;
                setSortBy(val);
                syncParams(filterBy, val, queryText);
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
            >
              <option value="featured">Spotlight First</option>
              <option value="articles">Most Published</option>
              <option value="name">Alphabetical (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="pt-1 flex flex-wrap items-center justify-between gap-3 text-xs font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">
          <span>
            Showing {filtered.length} of {contributors.length}{' '}
            {contributors.length === 1 ? 'contributor' : 'contributors'}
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

      {/* Contributor Grid */}
      {contributors.length === 0 ? (
        <div className="mt-10">
          <EditorialEmptyState
            mark="n"
            eyebrow="Contributor Roster"
            title="No contributor profiles published yet."
            description="Writer, reporter, and critic profiles appear here once added to the masthead. Interested in writing for Nervy Noise?"
            actionTo="/submit?tab=contributor"
            actionLabel="Apply as a Contributor"
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10">
          <EditorialEmptyState
            mark="n"
            eyebrow="Directory Filter Empty"
            title="No contributors match these filters."
            description="Reset the location or keyword filter to view all Nervy Noise writers, critics, and reporters."
            onReset={resetFilters}
            resetLabel="Show All Contributors"
            actionTo="/submit?tab=contributor"
            actionLabel="Apply as a Contributor"
          />
        </div>
      ) : (
        <EchoStagger className="mt-6 sm:mt-10 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {filtered.map((c) => {
            const byArticles = articles.filter((a) => a.authorSlug === c.slug);
            const byReviews = reviews.filter((r) => r.authorSlug === c.slug);
            const deptSlugs = Array.from(new Set(byArticles.map((a) => a.departmentSlug)));
            const totalPieces = byArticles.length + byReviews.length;

            return (
              <EchoItem key={c.slug}>
                <article className="nn-glass nn-card-interactive rounded-xl p-4 sm:p-6 flex flex-col justify-between h-full overflow-hidden min-w-0">
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-4 min-w-0">
                    <div className="flex items-start gap-3.5 sm:gap-4 min-w-0 flex-1">
                      <ContributorAvatar contributor={c} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                          <span>{c.location || 'Nigeria'}</span>
                          {c.socialHandle && (
                            <span className="text-[#4E605D] dark:text-[#8FA6A2] hidden sm:inline">
                              · {c.socialHandle}
                            </span>
                          )}
                        </div>
                        <h2 className="mt-0.5 sm:mt-1 font-display text-lg sm:text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] line-clamp-2 break-words">
                          <Link
                            to={`/contributors/${c.slug}`}
                            className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                          >
                            {c.name}
                          </Link>
                        </h2>
                        <p className="font-display text-xs font-semibold text-[#4E605D] dark:text-[#8FA6A2] mt-0.5 break-words">
                          {c.roleTitle}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 sm:mt-4 font-serif-body text-xs sm:text-sm text-[#0C1F1E]/90 dark:text-[#E6EFEC]/90 leading-relaxed line-clamp-2 sm:line-clamp-none break-words">
                    {c.bio}
                  </p>

                  {deptSlugs.length > 0 && (
                    <div className="mt-2.5 sm:mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-display">
                      <span className="uppercase tracking-wider font-bold text-[#4E605D] dark:text-[#8FA6A2]">
                        Desks:
                      </span>
                      {deptSlugs.map((dSlug) => (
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
                </div>

                <div className="mt-4 sm:mt-5 pt-3 sm:pt-4 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 flex flex-wrap items-center justify-between gap-2 text-xs font-display">
                  <span className="font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">
                    {totalPieces} {totalPieces === 1 ? 'published entry' : 'published entries'}
                  </span>
                  <Link
                    to={`/contributors/${c.slug}`}
                    className="editorial-link inline-flex items-center gap-1 font-bold uppercase tracking-wider whitespace-nowrap"
                  >
                    Read Profile <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
                </article>
              </EchoItem>
            );
          })}
        </EchoStagger>
      )}

      {/* Pitch / Apply Callout */}
      <ScrollCard>
        <section className="mt-10 sm:mt-14 nn-glass rounded-xl p-4 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-6 overflow-hidden min-w-0">
          <div className="max-w-2xl">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Join the Roster
            </p>
            <h2 className="mt-1 font-display font-extrabold text-xl sm:text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]">
              Write, report, or illustrate for Nervy Noise
            </h2>
            <p className="mt-1.5 sm:mt-2 font-serif-body text-sm sm:text-base text-[#4E605D] dark:text-[#8FA6A2]">
              We commission essays, Local Files reporting, sports notebooks, reviews, and photography
              from contributors across Nigeria and the diaspora.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 sm:gap-3 shrink-0">
            <Link
              to="/submit"
              className="flex-1 sm:flex-none justify-center inline-flex items-center px-5 py-3 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] shadow-sm min-h-[44px] whitespace-nowrap"
            >
              Pitch a Story
            </Link>
            <Link
              to="/submit?tab=contributor"
              className="flex-1 sm:flex-none justify-center inline-flex items-center px-5 py-3 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/35 bg-[#F6F2EA]/70 dark:bg-[#102826]/70 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] transition-colors min-h-[44px] whitespace-nowrap"
            >
              Contributor Form
            </Link>
          </div>
        </section>
      </ScrollCard>
    </div>
  );
}

export function ContributorDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { contributors, articles, reviews, departments } = usePublicationData();
  const contributor = contributors.find((c) => c.slug === slug);
  const deptBySlug = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.slug, d])),
    [departments]
  );

  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<ArticleSortOption>('newest');

  useEffect(() => {
    setDeptFilter('all');
    setSortBy('newest');
  }, [slug]);

  const byArticles = useMemo(
    () => (contributor ? articles.filter((a) => a.authorSlug === contributor.slug) : []),
    [articles, contributor]
  );

  const byReviews = useMemo(
    () => (contributor ? reviews.filter((r) => r.authorSlug === contributor.slug) : []),
    [reviews, contributor]
  );

  const deptOptions = useMemo(() => {
    const counts = new Map<string, number>();
    byArticles.forEach((a) => {
      counts.set(a.departmentSlug, (counts.get(a.departmentSlug) || 0) + 1);
    });
    return [
      { value: 'all', label: 'All Desks', count: byArticles.length },
      ...Array.from(counts.entries()).map(([dSlug, count]) => ({
        value: dSlug,
        label: deptBySlug[dSlug]?.name || dSlug,
        count,
      })),
    ];
  }, [byArticles, deptBySlug]);

  const filteredArticles = useMemo(
    () =>
      filterArticles(byArticles, {
        departmentSlug: deptFilter,
        sortBy,
      }),
    [byArticles, deptFilter, sortBy]
  );

  useHead({
    title: contributor
      ? `${contributor.name} — Contributors | Nervy Noise`
      : 'Contributor Not Found — Nervy Noise',
    description: contributor
      ? contributor.bio
      : 'The requested Nervy Noise contributor profile does not exist.',
    path: `/contributors/${slug || ''}`,
    noIndex: !contributor,
  });

  if (!contributor) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EditorialEmptyState
          mark="nn"
          eyebrow="Contributor Not Found"
          title="This contributor profile does not exist."
          description="Return to the Nervy Noise masthead directory to browse all writers, critics, and reporters."
          actionTo="/contributors"
          actionLabel="All Contributors"
        />
      </div>
    );
  }

  const totalMinutes = byArticles.reduce((sum, a) => sum + (a.readingTimeMinutes || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <Link
        to="/contributors"
        className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Contributors
      </Link>

      <EchoReveal immediate>
        <header className="mt-4 sm:mt-6 pb-6 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
          <div className="lg:col-span-8 space-y-3 sm:space-y-0 sm:flex sm:items-start sm:gap-6">
            <div className="flex items-center gap-3.5 sm:block">
              <ContributorAvatar contributor={contributor} size="lg" />
              <div className="sm:hidden min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                  <span>{contributor.location || 'Lagos'}</span>
                  {contributor.isSpotlight && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#C9A24B] text-[#0C1F1E]">Spotlight</span>
                  )}
                </div>
                <h1 className="font-display font-extrabold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC] leading-tight break-words">
                  {contributor.name}
                </h1>
                <p className="font-display text-xs font-semibold text-[#07524C] dark:text-[#C9A24B] break-words">
                  {contributor.roleTitle}
                </p>
              </div>
            </div>

            <div className="space-y-2 min-w-0">
              <div className="hidden sm:flex flex-wrap items-center gap-3 text-xs font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                <span>{contributor.location || 'Lagos'}</span>
                {contributor.socialHandle && <span>· {contributor.socialHandle}</span>}
                {contributor.isSpotlight && (
                  <span className="px-2 py-0.5 rounded-md bg-[#C9A24B] text-[#0C1F1E]">Spotlight</span>
                )}
              </div>
              <h1 className="hidden sm:block font-display font-extrabold text-4xl sm:text-5xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {contributor.name}
              </h1>
              <p className="hidden sm:block font-display text-base font-semibold text-[#07524C] dark:text-[#C9A24B] break-words">
                {contributor.roleTitle}
              </p>
              <p className="sm:pt-2 font-serif-body text-sm sm:text-lg text-[#0C1F1E]/90 dark:text-[#E6EFEC]/90 leading-relaxed max-w-2xl break-words">
                {contributor.bio}
              </p>
            </div>
          </div>

          {/* Author Archive Summary */}
          <aside className="lg:col-span-4 nn-glass rounded-xl p-3 sm:p-5 grid grid-cols-3 gap-2 sm:gap-4 text-center overflow-hidden min-w-0">
            <div className="min-w-0">
              <span className="block font-display font-extrabold text-lg sm:text-2xl font-mono-tabular text-[#0C1F1E] dark:text-[#E6EFEC]">
                {byArticles.length}
              </span>
              <span className="block font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] break-words">
                Stories
              </span>
            </div>
            <div className="min-w-0">
              <span className="block font-display font-extrabold text-lg sm:text-2xl font-mono-tabular text-[#07524C] dark:text-[#C9A24B]">
                {byReviews.length}
              </span>
              <span className="block font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] break-words">
                Verdicts
              </span>
            </div>
            <div className="min-w-0">
              <span className="block font-display font-extrabold text-lg sm:text-2xl font-mono-tabular text-[#0C1F1E] dark:text-[#E6EFEC]">
                {totalMinutes}m
              </span>
              <span className="block font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] break-words">
                Archive Read
              </span>
            </div>
          </aside>
        </header>
      </EchoReveal>

      <section className="mt-6 sm:mt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 pb-4 sm:pb-6 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
          <h2 className="font-display font-bold text-xl sm:text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]">
            Stories &amp; Essays
          </h2>

          {(deptOptions.length > 2 || byArticles.length > 1) && (
            <div className="flex flex-wrap items-end gap-2.5 sm:gap-3">
              {deptOptions.length > 2 && (
                <div className="flex-1 sm:flex-none min-w-[150px]">
                  <label
                    htmlFor="contributor-dept-filter"
                    className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
                  >
                    Desk
                  </label>
                  <select
                    id="contributor-dept-filter"
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="nn-input w-full sm:w-auto rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
                  >
                    {deptOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({opt.count})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {byArticles.length > 1 && (
                <div className="flex-1 sm:flex-none min-w-[140px]">
                  <label
                    htmlFor="contributor-articles-sort"
                    className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
                  >
                    Sort
                  </label>
                  <select
                    id="contributor-articles-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as ArticleSortOption)}
                    className="nn-input w-full sm:w-auto rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
                  >
                    <option value="newest">Newest First</option>
                    <option value="shortest">Shortest Read</option>
                    <option value="longest">Longest Read</option>
                    <option value="oldest">Oldest First</option>
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 sm:mt-8">
          {byArticles.length === 0 ? (
            <EditorialEmptyState
              mark="n"
              eyebrow="Contributor Archive"
              title={`No published stories by ${contributor.name} yet.`}
              description="Check back soon or browse The Verdict reviews and other departments across Nervy Noise."
              actionTo="/stories"
              actionLabel="Browse All Stories"
            />
          ) : filteredArticles.length === 0 ? (
            <EditorialEmptyState
              mark="n"
              eyebrow="Filter Empty"
              title="No stories in this department filter."
              description="Reset the desk filter to view all essays published by this contributor."
              onReset={() => {
                setDeptFilter('all');
                setSortBy('newest');
              }}
              resetLabel="Show All Pieces"
            />
          ) : (
            <EchoStagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
              {filteredArticles.map((art) => (
                <EchoItem key={art.id}>
                  <StoryCard
                    article={art}
                    department={deptBySlug[art.departmentSlug]}
                    horizontalMobile
                  />
                </EchoItem>
              ))}
            </EchoStagger>
          )}
        </div>
      </section>

      {byReviews.length > 0 && (
        <section className="mt-10 sm:mt-14 pt-8 sm:pt-10 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20">
          <h2 className="font-display font-bold text-xl sm:text-2xl text-[#0C1F1E] dark:text-[#E6EFEC] mb-5 sm:mb-6">
            The Verdict Reviews
          </h2>
          <EchoStagger className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {byReviews.map((rev) => (
              <EchoItem key={rev.id}>
                <VerdictScoreCard review={rev} />
              </EchoItem>
            ))}
          </EchoStagger>
        </section>
      )}
    </div>
  );
}
