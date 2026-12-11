import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  filterArticles,
  getAllSavedReadingProgress,
  getSavedQuotes,
  getSavedShelfSlugs,
  READING_PROGRESS_EVENT,
  type SavedQuoteEntry,
} from '../services/editorialService';
import { EDITORIAL_MOODS } from '../types/editorial';
import { RandomDispatchButton } from '../components/ArticleHumanFeatures';
import {
  EditorialEmptyState,
  StoryCard,
} from '../components/EditorialPrimitives';
import { EchoItem, EchoReveal, EchoStagger, ScrollCard } from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';

export function StoriesPage() {
  const { articles, departments, issues } = usePublicationData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [deptFilter, setDeptFilter] = useState(searchParams.get('department') || 'all');
  const [franchiseFilter, setFranchiseFilter] = useState(searchParams.get('franchise') || 'all');
  const [issueFilter, setIssueFilter] = useState(searchParams.get('issue') || 'all');
  const [moodFilter, setMoodFilter] = useState(searchParams.get('mood') || 'all');
  const [cityFilter, setCityFilter] = useState(searchParams.get('city') || 'all');
  const [shelfMode, setShelfMode] = useState<'all' | 'saved'>(
    searchParams.get('shelf') === 'saved' ? 'saved' : 'all'
  );
  const [savedSlugs, setSavedSlugs] = useState<string[]>(() => getSavedShelfSlugs());
  const [savedQuotes, setSavedQuotes] = useState<SavedQuoteEntry[]>(() => getSavedQuotes());
  const [savedProgressMap, setSavedProgressMap] = useState(() => getAllSavedReadingProgress());

  useEffect(() => {
    const syncShelf = () => {
      setSavedSlugs(getSavedShelfSlugs());
      setSavedQuotes(getSavedQuotes());
    };
    const syncProgress = () => setSavedProgressMap(getAllSavedReadingProgress());
    window.addEventListener('nn-shelf-updated', syncShelf);
    window.addEventListener(READING_PROGRESS_EVENT, syncProgress);
    return () => {
      window.removeEventListener('nn-shelf-updated', syncShelf);
      window.removeEventListener(READING_PROGRESS_EVENT, syncProgress);
    };
  }, []);

  useEffect(() => {
    setDeptFilter(searchParams.get('department') || 'all');
    setFranchiseFilter(searchParams.get('franchise') || 'all');
    setIssueFilter(searchParams.get('issue') || 'all');
    setMoodFilter(searchParams.get('mood') || 'all');
    setCityFilter(searchParams.get('city') || 'all');
    setShelfMode(searchParams.get('shelf') === 'saved' ? 'saved' : 'all');
  }, [searchParams]);

  const deptBySlug = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.slug, d])),
    [departments]
  );

  const franchises = useMemo(() => {
    const set = new Set<string>();
    articles.forEach((a) => {
      if (a.franchise) set.add(a.franchise);
    });
    return Array.from(set);
  }, [articles]);

  const cities = useMemo(() => {
    const set = new Set<string>();
    articles.forEach((a) => {
      if (a.city) set.add(a.city);
    });
    return Array.from(set).sort();
  }, [articles]);

  const deptOptions = useMemo(
    () => [
      { value: 'all', label: 'All Desks', count: articles.length },
      ...departments.map((d) => ({
        value: d.slug,
        label: d.name,
        count: articles.filter((a) => a.departmentSlug === d.slug).length,
      })),
    ],
    [departments, articles]
  );

  const filtered = useMemo(
    () =>
      filterArticles(articles, {
        departmentSlug: deptFilter,
        franchise: franchiseFilter,
        issueNumber: issueFilter,
        mood: moodFilter,
        city: cityFilter,
        savedSlugs: shelfMode === 'saved' ? savedSlugs : undefined,
        sortBy: 'newest',
      }),
    [articles, deptFilter, franchiseFilter, issueFilter, moodFilter, cityFilter, shelfMode, savedSlugs]
  );

  const syncParams = (overrides: {
    dept?: string;
    franchise?: string;
    issue?: string;
    mood?: string;
    city?: string;
    shelf?: 'all' | 'saved';
  }) => {
    const nextDept = overrides.dept ?? deptFilter;
    const nextFranchise = overrides.franchise ?? franchiseFilter;
    const nextIssue = overrides.issue ?? issueFilter;
    const nextMood = overrides.mood ?? moodFilter;
    const nextCity = overrides.city ?? cityFilter;
    const nextShelf = overrides.shelf ?? shelfMode;

    const params: Record<string, string> = {};
    if (nextDept !== 'all') params.department = nextDept;
    if (nextFranchise !== 'all') params.franchise = nextFranchise;
    if (nextIssue !== 'all') params.issue = nextIssue;
    if (nextMood !== 'all') params.mood = nextMood;
    if (nextCity !== 'all') params.city = nextCity;
    if (nextShelf === 'saved') params.shelf = 'saved';
    setSearchParams(params);
  };

  const resetFilters = () => {
    setDeptFilter('all');
    setFranchiseFilter('all');
    setIssueFilter('all');
    setMoodFilter('all');
    setCityFilter('all');
    setShelfMode('all');
    setSearchParams({});
  };

  useHead({
    title: 'Stories Archive — Nervy Noise',
    description:
      'Browse essays, reported features, cultural dispatches, and columns across all six Nervy Noise departments.',
    path: '/stories',
  });

  const hasActiveFilters =
    deptFilter !== 'all' ||
    moodFilter !== 'all' ||
    cityFilter !== 'all' ||
    franchiseFilter !== 'all' ||
    issueFilter !== 'all' ||
    shelfMode === 'saved';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <EchoReveal immediate>
        <header className="pb-6 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
          <div className="min-w-0">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              The Archive
            </p>
            <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              {shelfMode === 'saved' ? 'Saved for Sunday' : 'All Stories'}
            </h1>
            <p className="mt-2 sm:mt-3 font-serif-body text-base sm:text-lg text-[#4E605D] dark:text-[#8FA6A2] max-w-2xl break-words">
              {shelfMode === 'saved'
                ? 'Your personal weekend reading stack and saved lines—stored quietly in this browser without requiring an account.'
                : 'Reported features, essays, tactical notebooks, and columns from across Nigeria and the wider conversation.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              aria-pressed={shelfMode === 'saved'}
              onClick={() => {
                const next = shelfMode === 'saved' ? 'all' : 'saved';
                setShelfMode(next);
                syncParams({ shelf: next });
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-display text-xs font-bold uppercase tracking-wider min-h-[44px] transition-all active:scale-[0.98] whitespace-nowrap ${
                shelfMode === 'saved'
                  ? 'bg-[#07524C] text-[#F6F2EA] border border-[#07524C] dark:bg-[#C9A24B] dark:text-[#0C1F1E] dark:border-[#C9A24B] shadow-sm'
                  : 'nn-glass nn-card-interactive text-[#0C1F1E] dark:text-[#E6EFEC]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sunday Shelf ({savedSlugs.length})</span>
            </button>

            <RandomDispatchButton articles={articles} label="Random Dispatch" />
          </div>
        </header>
      </EchoReveal>

      {/* Unified Filter Toolbar */}
      <ScrollCard>
        <section
          aria-label="Filter stories"
          className="mt-5 sm:mt-6 p-3.5 sm:p-5 nn-glass rounded-xl space-y-3 overflow-hidden min-w-0"
        >
        <div
          className={`grid grid-cols-2 sm:grid-cols-3 ${
            cities.length > 0 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
          } gap-2.5 sm:gap-3`}
        >
          <div className="col-span-2 sm:col-span-1 min-w-0">
            <label
              htmlFor="stories-dept-filter"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Desk
            </label>
            <select
              id="stories-dept-filter"
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                syncParams({ dept: e.target.value });
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
            >
              {deptOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="stories-mood-filter"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Mood
            </label>
            <select
              id="stories-mood-filter"
              value={moodFilter}
              onChange={(e) => {
                setMoodFilter(e.target.value);
                syncParams({ mood: e.target.value });
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
            >
              <option value="all">All Moods</option>
              {EDITORIAL_MOODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {cities.length > 0 && (
            <div className="min-w-0">
              <label
                htmlFor="stories-city-filter"
                className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
              >
                Place
              </label>
              <select
                id="stories-city-filter"
                value={cityFilter}
                onChange={(e) => {
                  setCityFilter(e.target.value);
                  syncParams({ city: e.target.value });
                }}
                className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
              >
                <option value="all">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="min-w-0">
            <label
              htmlFor="stories-franchise-filter"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Series
            </label>
            <select
              id="stories-franchise-filter"
              value={franchiseFilter}
              onChange={(e) => {
                setFranchiseFilter(e.target.value);
                syncParams({ franchise: e.target.value });
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
            >
              <option value="all">All Series</option>
              {franchises.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="stories-issue-filter"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Issue
            </label>
            <select
              id="stories-issue-filter"
              value={issueFilter}
              onChange={(e) => {
                setIssueFilter(e.target.value);
                syncParams({ issue: e.target.value });
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold min-h-[42px]"
            >
              <option value="all">All Issues</option>
              {issues.map((iss) => (
                <option key={iss.id} value={String(iss.number)}>
                  Issue {String(iss.number).padStart(2, '0')} — {iss.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5 text-xs font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">
          <span>
            Showing {filtered.length} of {articles.length}{' '}
            {articles.length === 1 ? 'story' : 'stories'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-display font-bold uppercase tracking-wider editorial-link"
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>
      </ScrollCard>

      {/* Saved Quotes / Marginalia Strip inside Sunday Shelf mode */}
      {shelfMode === 'saved' && savedQuotes.length > 0 && (
        <ScrollCard>
          <section
            aria-label="Saved marginalia lines"
            className="mt-8 p-4 sm:p-6 nn-glass rounded-xl space-y-4 overflow-hidden min-w-0"
          >
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Saved Lines &amp; Marginalia ({savedQuotes.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedQuotes.slice(0, 6).map((q) => (
                <div
                  key={q.id}
                  className="p-4 nn-card-solid rounded-xl border border-[#C9A24B]/65 overflow-hidden min-w-0"
                >
                  <span
                    className="inline-block w-8 h-1 rounded-full bg-[#C9A24B] mb-2"
                    aria-hidden="true"
                  />
                  <p className="font-serif-body italic text-sm text-[#0C1F1E] dark:text-[#E6EFEC] leading-relaxed break-words">
                    “{q.quote}”
                  </p>
                  <Link
                    to={`/stories/${q.slug}`}
                    className="editorial-link mt-2 inline-block font-display text-[11px] font-bold break-words max-w-full"
                  >
                    From {q.title} →
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </ScrollCard>
      )}

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="mt-8">
          <EditorialEmptyState
            mark="n"
            eyebrow={
              shelfMode === 'saved'
                ? 'Your Sunday Shelf Is Empty'
                : articles.length === 0
                  ? 'Stories Archive'
                  : 'Archive Filter Empty'
            }
            title={
              shelfMode === 'saved'
                ? 'You have not bookmarked any essays yet.'
                : articles.length === 0
                  ? 'No dispatches published yet.'
                  : 'No stories match these filters.'
            }
            description={
              shelfMode === 'saved'
                ? 'Tap “Save” on any essay card or article header to tuck pieces away for your Sunday read.'
                : articles.length === 0
                  ? 'New essays, reported features, and fiction drops will appear here once published from the editorial desk.'
                  : 'Reset the active department, mood, city, series, or issue filter to browse the complete Nervy Noise archive.'
            }
            onReset={articles.length > 0 || shelfMode === 'saved' ? resetFilters : undefined}
            resetLabel={shelfMode === 'saved' ? 'Browse All Stories' : 'Reset Filters'}
            actionTo={articles.length === 0 && shelfMode !== 'saved' ? '/submit?tab=pitch' : '/series'}
            actionLabel={articles.length === 0 && shelfMode !== 'saved' ? 'Submit a Pitch' : 'Browse Editorial Series'}
          />
        </div>
      ) : (
        <EchoStagger
          key={`${deptFilter}-${franchiseFilter}-${issueFilter}-${moodFilter}-${cityFilter}-${shelfMode}`}
          className="mt-6 sm:mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8"
        >
          {filtered.map((article) => (
            <EchoItem key={article.id}>
              <StoryCard
                article={article}
                department={deptBySlug[article.departmentSlug]}
                variant="feature"
                horizontalMobile
                savedProgress={savedProgressMap[article.slug]?.percent}
              />
            </EchoItem>
          ))}
        </EchoStagger>
      )}
    </div>
  );
}
