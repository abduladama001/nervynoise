import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePublicationData } from '../context/PublicationDataContext';
import { searchPublicationContent } from '../services/editorialService';
import {
  ClearableSearchInput,
  EditorialEmptyState,
  IssueCoverCard,
  RankingListCard,
  StoryCard,
  VerdictScoreCard,
} from '../components/EditorialPrimitives';
import { EchoItem, EchoReveal, EchoStagger } from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';

type SearchScope =
  | 'all'
  | 'stories'
  | 'issues'
  | 'departments'
  | 'series'
  | 'contributors'
  | 'reviews'
  | 'rankings';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQ = searchParams.get('q') || '';
  const urlType = (searchParams.get('type') as SearchScope) || 'all';

  const [queryText, setQueryText] = useState(urlQ);
  const [scope, setScope] = useState<SearchScope>(urlType);

  useEffect(() => {
    setQueryText(urlQ);
    setScope(urlType);
  }, [urlQ, urlType]);

  const { articles, issues, departments, contributors, reviews, rankings } = usePublicationData();
  const deptBySlug = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.slug, d])),
    [departments]
  );

  const matches = useMemo(
    () =>
      searchPublicationContent(
        { articles, issues, departments, contributors, reviews, rankings },
        queryText
      ),
    [queryText, articles, issues, departments, contributors, reviews, rankings]
  );

  const updateUrl = (nextQ: string, nextScope: SearchScope) => {
    const next: Record<string, string> = {};
    if (nextQ.trim()) next.q = nextQ.trim();
    if (nextScope !== 'all') next.type = nextScope;
    setSearchParams(next);
  };

  const resetSearch = () => {
    setQueryText('');
    setScope('all');
    setSearchParams({});
  };

  const scopeOptions = useMemo(
    () => [
      { value: 'all' as const, label: 'All', count: matches.totalCount },
      { value: 'stories' as const, label: 'Stories', count: matches.articles.length },
      { value: 'issues' as const, label: 'Issues', count: matches.issues.length },
      { value: 'departments' as const, label: 'Departments', count: matches.departments.length },
      { value: 'series' as const, label: 'Series', count: matches.series.length },
      { value: 'contributors' as const, label: 'Contributors', count: matches.contributors.length },
      { value: 'reviews' as const, label: 'The Verdict', count: matches.reviews.length },
      { value: 'rankings' as const, label: 'Rankings', count: matches.rankings.length },
    ],
    [matches]
  );

  const visibleCount = useMemo(() => {
    switch (scope) {
      case 'stories':
        return matches.articles.length;
      case 'issues':
        return matches.issues.length;
      case 'departments':
        return matches.departments.length;
      case 'series':
        return matches.series.length;
      case 'contributors':
        return matches.contributors.length;
      case 'reviews':
        return matches.reviews.length;
      case 'rankings':
        return matches.rankings.length;
      case 'all':
      default:
        return matches.totalCount;
    }
  }, [scope, matches]);

  useHead({
    title: queryText ? `Search: ${queryText} — Nervy Noise` : 'Search Archive — Nervy Noise',
    description:
      'Search across Nervy Noise stories, issues, departments, series, contributors, reviews, and rankings.',
    path: '/search',
    noIndex: Boolean(queryText),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <EchoReveal immediate>
        <header className="p-4 sm:p-8 nn-glass rounded-xl overflow-hidden min-w-0">
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
            Archive Index
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            Search Nervy Noise
          </h1>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateUrl(queryText, scope);
            }}
            className="mt-4 sm:mt-6 grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-end max-w-4xl"
          >
            <div className="sm:col-span-6">
              <span className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5">
                Keywords
              </span>
              <ClearableSearchInput
                id="archive-search-input"
                label="Search Nervy Noise"
                value={queryText}
                onChange={(val) => {
                  setQueryText(val);
                  updateUrl(val, scope);
                }}
                placeholder="Search essays, Afrobeats, Yaba, contributors..."
                className="w-full"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="search-scope-filter"
                className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
              >
                Section
              </label>
              <select
                id="search-scope-filter"
                value={scope}
                onChange={(e) => {
                  const val = e.target.value as SearchScope;
                  setScope(val);
                  updateUrl(queryText, val);
                }}
                className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[44px]"
              >
                {scopeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({opt.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full px-5 py-3 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] shadow-sm min-h-[44px]"
              >
                Search
              </button>
            </div>
          </form>
        </header>
      </EchoReveal>

      <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-between gap-3 font-mono-tabular text-xs text-[#465653] dark:text-[#9CB2AC]">
        <span>
          {visibleCount} matching {visibleCount === 1 ? 'entry' : 'entries'}
          {queryText.trim() ? ` for “${queryText.trim()}”` : ''}
        </span>
        {(queryText.trim() || scope !== 'all') && (
          <button
            type="button"
            onClick={resetSearch}
            className="editorial-link font-display font-bold uppercase tracking-wider min-h-[36px]"
          >
            Reset Search
          </button>
        )}
      </div>

      {visibleCount === 0 ? (
        <div className="mt-6 sm:mt-8">
          <EditorialEmptyState
            mark="nn"
            eyebrow="Archive Search Empty"
            title="No matching records found."
            description="Try another keyword, switch your section filter, or reset the search to explore all Nervy Noise editions and dispatches."
            onReset={resetSearch}
            resetLabel="Reset Search & Filters"
            actionTo="/stories"
            actionLabel="Browse All Stories"
          />
        </div>
      ) : (
        <div className="mt-6 sm:mt-8 space-y-8 sm:space-y-12">
          {(scope === 'all' || scope === 'stories') && matches.articles.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg sm:text-xl mb-4 sm:mb-5 pb-2 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
                Stories ({matches.articles.length})
              </h2>
              <EchoStagger
                key={`articles-${queryText}-${scope}`}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8"
              >
                {matches.articles.map((art) => (
                  <EchoItem key={art.id}>
                    <StoryCard
                      article={art}
                      department={deptBySlug[art.departmentSlug]}
                      horizontalMobile
                    />
                  </EchoItem>
                ))}
              </EchoStagger>
            </section>
          )}

          {(scope === 'all' || scope === 'issues') && matches.issues.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg sm:text-xl mb-4 sm:mb-5 pb-2 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
                Issues ({matches.issues.length})
              </h2>
              <EchoStagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
                {matches.issues.map((iss) => (
                  <EchoItem key={iss.id}>
                    <IssueCoverCard issue={iss} />
                  </EchoItem>
                ))}
              </EchoStagger>
            </section>
          )}

          {(scope === 'all' || scope === 'departments') && matches.departments.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg sm:text-xl mb-4 sm:mb-5 pb-2 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
                Departments ({matches.departments.length})
              </h2>
              <EchoStagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
                {matches.departments.map((d) => (
                  <EchoItem key={d.slug}>
                    <Link
                      to={`/${d.slug}`}
                      className="block h-full p-4 sm:p-5 nn-glass nn-card-interactive rounded-xl focus-visible:outline-2 focus-visible:outline-[#07524C] overflow-hidden min-w-0"
                    >
                      <h3 className="font-display font-bold text-base sm:text-lg break-words">
                        {d.name}
                      </h3>
                      <p className="mt-1 font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] break-words">
                        {d.tagline}
                      </p>
                    </Link>
                  </EchoItem>
                ))}
              </EchoStagger>
            </section>
          )}

          {(scope === 'all' || scope === 'series') && matches.series.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg sm:text-xl mb-4 sm:mb-5 pb-2 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
                Editorial Series ({matches.series.length})
              </h2>
              <EchoStagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
                {matches.series.map((s) => (
                  <EchoItem key={s.slug}>
                    <Link
                      to={`/series/${s.slug}`}
                      className="block h-full p-4 sm:p-5 nn-glass nn-card-interactive rounded-xl focus-visible:outline-2 focus-visible:outline-[#07524C] overflow-hidden min-w-0"
                    >
                      <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                        {s.cadence}
                      </span>
                      <h3 className="mt-1 font-display font-bold text-base sm:text-lg break-words">
                        {s.name}
                      </h3>
                      <p className="mt-1 font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] break-words">
                        {s.tagline}
                      </p>
                    </Link>
                  </EchoItem>
                ))}
              </EchoStagger>
            </section>
          )}

          {(scope === 'all' || scope === 'contributors') && matches.contributors.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg sm:text-xl mb-4 sm:mb-5 pb-2 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
                Contributors ({matches.contributors.length})
              </h2>
              <EchoStagger className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
                {matches.contributors.map((c) => (
                  <EchoItem key={c.slug}>
                    <Link
                      to={`/contributors/${c.slug}`}
                      className="block h-full p-4 sm:p-5 nn-glass nn-card-interactive rounded-xl focus-visible:outline-2 focus-visible:outline-[#07524C] overflow-hidden min-w-0"
                    >
                      <h3 className="font-display font-bold text-base sm:text-lg break-words">
                        {c.name}
                      </h3>
                      <p className="font-display text-xs text-[#465653] dark:text-[#9CB2AC] break-words">
                        {c.roleTitle}
                      </p>
                    </Link>
                  </EchoItem>
                ))}
              </EchoStagger>
            </section>
          )}

          {(scope === 'all' || scope === 'reviews') && matches.reviews.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg sm:text-xl mb-4 sm:mb-5 pb-2 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
                The Verdict Reviews ({matches.reviews.length})
              </h2>
              <EchoStagger className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                {matches.reviews.map((rev) => (
                  <EchoItem key={rev.id}>
                    <VerdictScoreCard review={rev} />
                  </EchoItem>
                ))}
              </EchoStagger>
            </section>
          )}

          {(scope === 'all' || scope === 'rankings') && matches.rankings.length > 0 && (
            <section>
              <h2 className="font-display font-bold text-lg sm:text-xl mb-4 sm:mb-5 pb-2 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
                The Rankings ({matches.rankings.length})
              </h2>
              <EchoStagger className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8">
                {matches.rankings.map((rk) => (
                  <EchoItem key={rk.id}>
                    <RankingListCard
                      ranking={rk}
                      archiveLinkTo="/series/the-rankings"
                      scrollReveal={false}
                    />
                  </EchoItem>
                ))}
              </EchoStagger>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
