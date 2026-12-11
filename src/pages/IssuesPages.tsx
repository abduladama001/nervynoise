import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  BookOpen,
  ChevronDown,
  Printer,
} from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  filterIssues,
  getAllSavedReadingProgress,
  READING_PROGRESS_EVENT,
  saveReadingProgress,
  type IssueEditionFilter,
  type IssueSortOption,
} from '../services/editorialService';
import { PublicationStamp } from '../components/BrandMarks';
import {
  BehindTheDeskNotes,
  DidThisLandReactions,
  ListeningPairingBox,
  SaveForSundayButton,
  VoiceNotePlayer,
} from '../components/ArticleHumanFeatures';
import { ArticleProse } from '../components/ArticleProse';
import { EchoItem, EchoReveal, EchoStagger, ScrollCard } from '../components/EditorialMotion';
import {
  ClearableSearchInput,
  EditorialEmptyState,
  EditorialImage,
  IssueCoverCard,
  IssuePdfButton,
  RankingListCard,
  StoryCard,
  VerdictScoreCard,
} from '../components/EditorialPrimitives';
import { useHead } from '../components/SeoHead';

export function IssuesArchivePage() {
  const { issues } = usePublicationData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [editionFilter, setEditionFilter] = useState<IssueEditionFilter>(
    (searchParams.get('edition') as IssueEditionFilter) || 'all'
  );
  const [yearFilter, setYearFilter] = useState<string>(searchParams.get('year') || 'all');
  const [sortBy, setSortBy] = useState<IssueSortOption>(
    (searchParams.get('sort') as IssueSortOption) || 'newest'
  );
  const [queryText, setQueryText] = useState<string>(searchParams.get('q') || '');

  useHead({
    title: 'Magazine Issue Archive — Nervy Noise',
    description:
      'Explore curated digital magazine editions of Nervy Noise, readable online or downloadable as designed PDFs.',
    path: '/issues',
  });

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    issues.forEach((iss) => {
      const y = (iss.publishedAt || '').slice(0, 4);
      if (y) years.add(y);
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [issues]);

  const syncParams = (
    nextEdition: IssueEditionFilter,
    nextYear: string,
    nextSort: IssueSortOption,
    nextQuery: string
  ) => {
    const params: Record<string, string> = {};
    if (nextEdition !== 'all') params.edition = nextEdition;
    if (nextYear !== 'all') params.year = nextYear;
    if (nextSort !== 'newest') params.sort = nextSort;
    if (nextQuery.trim()) params.q = nextQuery.trim();
    setSearchParams(params);
  };

  const resetFilters = () => {
    setEditionFilter('all');
    setYearFilter('all');
    setSortBy('newest');
    setQueryText('');
    setSearchParams({});
  };

  const editionOptions = useMemo(
    () => [
      { value: 'all' as const, label: 'All Editions', count: issues.length },
      {
        value: 'inaugural' as const,
        label: 'Inaugural',
        count: issues.filter((i) => i.isInaugural).length,
      },
      {
        value: 'numbered' as const,
        label: 'Numbered',
        count: issues.filter((i) => !i.isInaugural).length,
      },
    ],
    [issues]
  );

  const filteredIssues = useMemo(
    () =>
      filterIssues(issues, {
        editionType: editionFilter,
        year: yearFilter,
        query: queryText,
        sortBy,
      }),
    [issues, editionFilter, yearFilter, queryText, sortBy]
  );

  const hasActiveFilters =
    editionFilter !== 'all' || yearFilter !== 'all' || sortBy !== 'newest' || queryText.trim() !== '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <EchoReveal immediate distance={10}>
        <header className="pb-6 sm:pb-8 border-b border-[#0C1F1E] dark:border-[#E6EFEC]/35">
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
            Curated Editions
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            Magazine Issue Archive
          </h1>
          <p className="mt-2 sm:mt-3 font-serif-body text-base sm:text-lg text-[#4E605D] dark:text-[#8FA6A2] max-w-2xl break-words">
            Alongside daily digital dispatches, Nervy Noise gathers its defining essays and art
            direction into numbered digital issues readable online or downloadable as genuine PDFs.
          </p>
        </header>
      </EchoReveal>

      {/* Unified Archive Filters */}
      <ScrollCard>
        <section
          aria-label="Filter magazine issues"
          className="mt-5 sm:mt-6 nn-glass rounded-xl p-3.5 sm:p-5 space-y-3 overflow-hidden min-w-0"
        >
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-2.5 sm:gap-3 items-end">
          <div className="col-span-2 lg:col-span-5 min-w-0">
            <label
              htmlFor="issues-archive-search"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Search
            </label>
            <ClearableSearchInput
              id="issues-archive-search"
              label="Search issues by title, theme, or table of contents"
              value={queryText}
              onChange={(val) => {
                setQueryText(val);
                syncParams(editionFilter, yearFilter, sortBy, val);
              }}
              placeholder="Filter by title, theme..."
              compact
              className="w-full"
            />
          </div>

          <div className="col-span-2 sm:col-span-1 lg:col-span-3 min-w-0">
            <label
              htmlFor="issues-edition-filter"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Edition
            </label>
            <select
              id="issues-edition-filter"
              value={editionFilter}
              onChange={(e) => {
                const val = e.target.value as IssueEditionFilter;
                setEditionFilter(val);
                syncParams(val, yearFilter, sortBy, queryText);
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[42px]"
            >
              {editionOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 min-w-0">
            <label
              htmlFor="issues-year-filter"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Year
            </label>
            <select
              id="issues-year-filter"
              value={yearFilter}
              onChange={(e) => {
                const val = e.target.value;
                setYearFilter(val);
                syncParams(editionFilter, val, sortBy, queryText);
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[42px]"
            >
              <option value="all">All Years</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 min-w-0">
            <label
              htmlFor="issues-sort-order"
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1.5 px-0.5"
            >
              Sort
            </label>
            <select
              id="issues-sort-order"
              value={sortBy}
              onChange={(e) => {
                const val = e.target.value as IssueSortOption;
                setSortBy(val);
                syncParams(editionFilter, yearFilter, val, queryText);
              }}
              className="nn-input w-full rounded-xl px-3.5 py-2 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[42px]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5 text-xs font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">
          <span>
            Showing {filteredIssues.length} of {issues.length}{' '}
            {issues.length === 1 ? 'edition' : 'editions'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="editorial-link font-display font-bold uppercase tracking-wider"
            >
              Clear All Filters
            </button>
          )}
        </div>
      </section>
      </ScrollCard>

      {issues.length === 0 ? (
        <div className="mt-8 sm:mt-10">
          <EditorialEmptyState
            mark="nn"
            eyebrow="Digital Editions"
            title="No magazine issues published yet."
            description="Curated digital issues and downloadable PDF editions will appear here as soon as the editorial desk publishes the first volume."
            actionTo="/stories"
            actionLabel="Browse Individual Stories"
          />
        </div>
      ) : filteredIssues.length === 0 ? (
        <div className="mt-8 sm:mt-10">
          <EditorialEmptyState
            mark="nn"
            eyebrow="Archive Filter Empty"
            title="No issues match these archive filters."
            description="Try switching edition types, clearing the year filter, or resetting your search keyword to browse the full Nervy Noise catalog."
            onReset={resetFilters}
            resetLabel="Show All Issues"
            actionTo="/stories"
            actionLabel="Browse Individual Stories"
          />
        </div>
      ) : (
        <EchoStagger className="mt-6 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
          {filteredIssues.map((issue) => (
            <EchoItem key={issue.id}>
              <IssueCoverCard issue={issue} />
            </EchoItem>
          ))}
        </EchoStagger>
      )}
    </div>
  );
}

export function IssueOverviewPage() {
  const { number } = useParams<{ number: string }>();
  const { issues, articles, departments } = usePublicationData();
  const [tocOpen, setTocOpen] = useState(false);
  const [savedProgressMap, setSavedProgressMap] = useState(() => getAllSavedReadingProgress());

  useEffect(() => {
    const syncProgress = () => setSavedProgressMap(getAllSavedReadingProgress());
    window.addEventListener(READING_PROGRESS_EVENT, syncProgress);
    return () => window.removeEventListener(READING_PROGRESS_EVENT, syncProgress);
  }, []);

  const issueNum = Number(number);
  const issue = issues.find((i) => i.number === issueNum);
  const deptBySlug = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.slug, d])),
    [departments]
  );

  useHead(
    issue
      ? {
          title: `Issue ${String(issue.number).padStart(2, '0')}: ${issue.title} — Nervy Noise`,
          description: issue.description,
          path: `/issues/${issue.number}`,
        }
      : {
          title: 'Issue Not Found — Nervy Noise',
          description: 'The requested magazine issue could not be found.',
          path: number ? `/issues/${number}` : '/issues',
          noIndex: true,
        }
  );

  if (!issue) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EditorialEmptyState
          mark="nn"
          eyebrow="404 · Issue Not Found"
          title="Issue Not Found"
          description="This numbered edition is unavailable. Explore all curated editions in the issue archive."
          actionTo="/issues"
          actionLabel="Back to Issue Archive"
        />
      </div>
    );
  }

  const issueArticles = articles.filter((a) => a.issueNumber === issue.number);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <Link
        to="/issues"
        className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Issue Archive
      </Link>

      <div className="mt-5 sm:mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 pb-8 sm:pb-12 border-b border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20">
        {/* Desktop Cover */}
        <div className="hidden lg:block lg:col-span-5">
          <div className="aspect-[3/4] rounded-xl border border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 bg-[#F6F2EA] dark:bg-[#102826] shadow-lg overflow-hidden">
            <EditorialImage
              src={issue.coverImage}
              alt={`Cover for Issue ${issue.number}: ${issue.title}`}
              width={900}
              height={1200}
              eager
              className="w-full h-full object-cover"
              fallbackLabel={`Issue ${issue.number}`}
            />
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between space-y-5 sm:space-y-6 min-w-0">
          <div className="space-y-4 min-w-0">
            {/* Mobile Compact Side-by-Side Cover + Title Lockup */}
            <div className="flex lg:hidden items-start gap-3.5 sm:gap-4 min-w-0">
              <div className="w-[92px] sm:w-[136px] shrink-0 aspect-[3/4] rounded-xl border border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 bg-[#F6F2EA] dark:bg-[#102826] shadow-md overflow-hidden">
                <EditorialImage
                  src={issue.coverImage}
                  alt={`Cover for Issue ${issue.number}: ${issue.title}`}
                  width={900}
                  height={1200}
                  eager
                  className="w-full h-full object-cover"
                  fallbackLabel={`Issue ${issue.number}`}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <PublicationStamp issueNumber={issue.number} />
                <h1 className="font-display font-extrabold text-2xl sm:text-4xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] leading-tight break-words">
                  {issue.title}
                </h1>
                <p className="font-serif-body italic text-sm sm:text-base text-[#07524C] dark:text-[#C9A24B] break-words">
                  {issue.theme}
                </p>
              </div>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <PublicationStamp issueNumber={issue.number} />
                {issue.isInaugural && (
                  <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                    Inaugural Digital Edition
                  </span>
                )}
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {issue.title}
              </h1>
              <p className="font-serif-body italic text-xl text-[#07524C] dark:text-[#C9A24B] break-words">
                {issue.theme}
              </p>
            </div>

            <p className="font-serif-body text-sm sm:text-lg text-[#0C1F1E]/90 dark:text-[#E6EFEC]/90 leading-relaxed break-words">
              {issue.description}
            </p>

            {/* Primary CTAs placed prominently on mobile above long Editor's Note */}
            <div className="flex flex-wrap gap-2.5 sm:gap-3 pt-1 lg:hidden">
              <Link
                to={`/issues/${issue.number}/read`}
                className="flex-1 sm:flex-none justify-center rounded-xl inline-flex items-center gap-2 px-4 sm:px-5 py-3 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] shadow-sm min-h-[44px] whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                Read Online
              </Link>
              <IssuePdfButton
                issue={issue}
                label="PDF"
                loadingLabel="Preparing..."
                className="nn-glass nn-card-interactive flex-1 sm:flex-none justify-center rounded-xl inline-flex items-center gap-2 px-4 sm:px-5 py-3 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[44px] whitespace-nowrap disabled:opacity-60"
              />
            </div>

            {issue.editorsNote && (
              <ScrollCard>
                <div className="p-4 sm:p-5 nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0">
                  <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] mb-2">
                    Editor’s Note
                  </h2>
                  <div className="space-y-3 font-serif-body text-sm text-[#0C1F1E]/90 dark:text-[#E6EFEC]/90 leading-relaxed whitespace-pre-line break-words">
                    {issue.editorsNote}
                  </div>
                </div>
              </ScrollCard>
            )}

            {issue.tableOfContents && issue.tableOfContents.length > 0 && (
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => setTocOpen((v) => !v)}
                  aria-expanded={tocOpen}
                  className="md:hidden w-full flex items-center justify-between gap-2 nn-glass rounded-xl px-4 py-3 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[44px]"
                >
                  <span className="truncate">Table of Contents ({issue.tableOfContents.length})</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[#07524C] dark:text-[#C9A24B] transition-transform duration-200 ${
                      tocOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <h2 className="hidden md:block font-display text-xs font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-3">
                  Table of Contents
                </h2>
                <ul
                  className={`${
                    tocOpen ? 'block mt-2' : 'hidden'
                  } md:block divide-y divide-[#0C1F1E]/14 dark:divide-[#E6EFEC]/14 font-display text-sm font-semibold`}
                >
                  {issue.tableOfContents.map((entry, idx) => {
                    const clean = entry.toLowerCase();
                    const matchedIdx = issueArticles.findIndex((art) =>
                      clean.includes(art.title.toLowerCase().slice(0, 18))
                    );
                    const targetHref =
                      matchedIdx >= 0
                        ? `/issues/${issue.number}/read?chapter=${matchedIdx + 1}`
                        : `/issues/${issue.number}/read?chapter=${Math.min(issueArticles.length, idx)}`;
                    return (
                      <li key={idx} className="py-2.5 text-[#0C1F1E] dark:text-[#E6EFEC] min-w-0">
                        <Link
                          to={targetHref}
                          className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 -mx-2 hover:bg-[#F6F2EA]/70 dark:hover:bg-[#102826]/70 hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors min-w-0"
                        >
                          <span className="min-w-0 break-words">{entry}</span>
                          <span className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2] shrink-0">
                            Read →
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          <div className="hidden lg:flex flex-wrap gap-3 pt-4">
            <Link
              to={`/issues/${issue.number}/read`}
              className="rounded-xl inline-flex items-center gap-2 px-6 py-3.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98]"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              Read Edition Online
            </Link>
            <IssuePdfButton
              issue={issue}
              label="Download PDF"
              loadingLabel="Preparing PDF..."
              className="nn-glass nn-card-interactive rounded-xl inline-flex items-center gap-2 px-6 py-3.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] disabled:opacity-60"
            />
          </div>
        </div>
      </div>

      {/* Issue Articles */}
      <section className="mt-8 sm:mt-12">
        <h2 className="font-display font-extrabold text-xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] mb-5 sm:mb-8">
          Essays &amp; Dispatches in Issue {String(issue.number).padStart(2, '0')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
          {issueArticles.map((art) => (
            <StoryCard
              key={art.id}
              article={art}
              department={deptBySlug[art.departmentSlug]}
              variant="feature"
              horizontalMobile
              savedProgress={savedProgressMap[art.slug]?.percent}
              scrollReveal
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export function IssueReaderPage() {
  const { number } = useParams<{ number: string }>();
  const [searchParams] = useSearchParams();
  const { issues, articles, departments, reviews, rankings } = usePublicationData();
  const issueNum = Number(number);
  const issue = issues.find((i) => i.number === issueNum);
  const issueArticles = useMemo(
    () => articles.filter((a) => a.issueNumber === issueNum),
    [articles, issueNum]
  );

  const deptBySlug = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.slug, d])),
    [departments]
  );

  const spreads = useMemo(() => {
    const items: Array<{ id: string; code: string; label: string; slug?: string }> = [
      { id: 'magazine-cover', code: '00', label: "Cover & Editor's Note" },
      ...issueArticles.map((art, i) => ({
        id: `magazine-chapter-${i + 1}`,
        code: String(i + 1).padStart(2, '0'),
        label: art.title,
        slug: art.slug,
      })),
    ];
    if (reviews.length > 0 || rankings.length > 0) {
      items.push({
        id: 'magazine-verdict',
        code: String(issueArticles.length + 1).padStart(2, '0'),
        label: 'The Verdict & Rankings',
      });
    }
    return items;
  }, [issueArticles, reviews.length, rankings.length]);

  const [activeSpreadId, setActiveSpreadId] = useState<string>('magazine-cover');
  const [issueScrollPct, setIssueScrollPct] = useState<number>(0);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [largeType, setLargeType] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('nn-reader-large-type') === '1';
    } catch {
      return false;
    }
  });
  const [savedProgressMap, setSavedProgressMap] = useState(() => getAllSavedReadingProgress());

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const syncProgress = () => setSavedProgressMap(getAllSavedReadingProgress());
    window.addEventListener(READING_PROGRESS_EVENT, syncProgress);
    return () => window.removeEventListener(READING_PROGRESS_EVENT, syncProgress);
  }, []);

  const toggleLargeType = () => {
    setLargeType((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('nn-reader-large-type', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  useHead(
    issue
      ? {
          title: `Web Magazine: Issue ${String(issue.number).padStart(2, '0')} — ${issue.title} | Nervy Noise`,
          description: issue.description,
          path: `/issues/${issue.number}/read`,
        }
      : {
          title: 'Web Magazine Unavailable — Nervy Noise',
          description: 'The requested magazine issue is unavailable.',
          path: number ? `/issues/${number}/read` : '/issues',
          noIndex: true,
        }
  );

  // Smooth jump to chapter if ?chapter=N is passed in URL
  useEffect(() => {
    const rawChapter = Number(searchParams.get('chapter') || '0');
    if (Number.isFinite(rawChapter) && rawChapter > 0 && rawChapter <= issueArticles.length) {
      const targetId = `magazine-chapter-${rawChapter}`;
      const timer = window.setTimeout(() => {
        const el = sectionRefs.current[targetId];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setActiveSpreadId(targetId);
        }
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams, issueArticles.length]);

  // Continuous scroll tracking across the whole flowing magazine + per-article progress memory
  useEffect(() => {
    if (!issue) return;

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        const totalPct = Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100)));
        setIssueScrollPct(totalPct);
      }

      const probeY = window.innerHeight * 0.28;
      let currentId = spreads[0]?.id || 'magazine-cover';

      for (const sp of spreads) {
        const el = sectionRefs.current[sp.id];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY) {
          currentId = sp.id;
        }
        // Track individual chapter read progress cleanly as reader scrolls through it
        if (sp.slug && rect.top < window.innerHeight * 0.85) {
          const total = Math.max(1, rect.height);
          const seen = Math.min(total, Math.max(0, window.innerHeight * 0.72 - rect.top));
          const chPct = Math.min(100, Math.max(0, Math.round((seen / total) * 100)));
          if (chPct >= 10) {
            saveReadingProgress(sp.slug, chPct);
          }
        }
      }

      setActiveSpreadId(currentId);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [issue, spreads]);

  if (!issue) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EditorialEmptyState
          mark="nn"
          eyebrow="404 · Issue Unavailable"
          title="Issue Web Magazine Unavailable"
          description="The requested magazine edition could not be loaded. Browse all available editions in the issue archive."
          actionTo="/issues"
          actionLabel="Return to Archive"
        />
      </div>
    );
  }

  const jumpToSpread = (id: string) => {
    setMobileTocOpen(false);
    setActiveSpreadId(id);
    const el = sectionRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeSpread = spreads.find((s) => s.id === activeSpreadId) || spreads[0];
  const issueReviews = reviews.slice(0, 3);
  const issueRanking = rankings[0];

  return (
    <div className="min-h-screen pb-16">
      {/* Top Sticky Flowing Web Magazine Bar */}
      <div className="no-print sticky top-0 z-30 nn-glass-strong border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/issues"
              className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B] shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Archive</span>
            </Link>
            <span className="text-[#4E605D] dark:text-[#8FA6A2]" aria-hidden="true">
              /
            </span>
            <span className="font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC] truncate">
              Issue {String(issue.number).padStart(2, '0')} · {issue.title}
            </span>
            <span className="hidden md:inline-block font-mono-tabular text-[11px] text-[#07524C] dark:text-[#C9A24B] shrink-0">
              — {activeSpread.code} · {activeSpread.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={largeType}
              aria-label={`Reading text size: ${largeType ? 'Large' : 'Standard'}`}
              onClick={toggleLargeType}
              className="nn-glass rounded-xl px-2.5 sm:px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] h-[36px] whitespace-nowrap"
            >
              {largeType ? 'Aa Standard' : 'Aa Large'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex nn-glass rounded-xl items-center gap-1.5 px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] h-[36px] whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" /> Print
            </button>
            <IssuePdfButton
              issue={issue}
              label="Download PDF"
              loadingLabel="Generating..."
              className="rounded-xl inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm h-[36px] whitespace-nowrap disabled:opacity-60"
            />
          </div>
        </div>

        {/* Continuous Reading Scroll Bar */}
        <div
          role="progressbar"
          aria-label="Magazine reading progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={issueScrollPct}
          className="h-1 w-full bg-[#C9D5D1] dark:bg-[#1F3B38] overflow-hidden"
        >
          <div
            className="h-full w-full bg-[#07524C] dark:bg-[#C9A24B] origin-left transition-transform duration-150"
            style={{ transform: `scaleX(${Math.max(0.03, issueScrollPct / 100)})` }}
          />
        </div>
      </div>

      {/* Main Flowing Web Magazine Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Mobile Collapsible Jump Menu + Sticky Desktop Contents Rail */}
        <aside className="no-print lg:col-span-3" aria-label="Magazine table of contents">
          <div className="lg:hidden mb-3">
            <button
              type="button"
              aria-expanded={mobileTocOpen}
              aria-controls="web-mag-toc-panel"
              onClick={() => setMobileTocOpen((p) => !p)}
              className="w-full nn-glass rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-left font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[44px]"
            >
              <span className="truncate">
                <span className="uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] mr-2">
                  Jump To ({activeSpread.code}):
                </span>
                {activeSpread.label}
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  mobileTocOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div
            id="web-mag-toc-panel"
            className={`${
              mobileTocOpen ? 'block mb-4' : 'hidden'
            } lg:block lg:sticky lg:top-20 nn-glass rounded-xl p-4 sm:p-5 overflow-hidden min-w-0`}
          >
            <div className="flex items-center justify-between text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] pb-2.5 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
              <span>Magazine Index</span>
              <span className="font-mono-tabular text-[#07524C] dark:text-[#C9A24B]">
                {issueScrollPct}%
              </span>
            </div>

            <nav className="mt-3 space-y-1" aria-label="Jump to magazine spread">
              {spreads.map((sp) => {
                const isActive = activeSpreadId === sp.id;
                const chPct = sp.slug ? savedProgressMap[sp.slug]?.percent : undefined;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => jumpToSpread(sp.id)}
                    className={`w-full rounded-xl text-left px-3 py-2 font-display text-xs font-semibold transition-colors min-h-[38px] flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] shadow-sm'
                        : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#F6F2EA]/70 dark:hover:bg-[#102826]/70'
                    }`}
                  >
                    <span className="min-w-0 flex-1 line-clamp-2 break-words">
                      <span className="font-mono-tabular mr-1.5 opacity-80">{sp.code} ·</span>
                      {sp.label}
                    </span>
                    {typeof chPct === 'number' && chPct >= 15 && (
                      <span
                        className={`font-mono-tabular text-[10px] font-bold rounded-md px-1.5 py-0.5 shrink-0 ${
                          isActive
                            ? 'bg-[#F6F2EA]/20 text-[#F6F2EA] dark:bg-[#0C1F1E]/20 dark:text-[#0C1F1E]'
                            : 'bg-[#C9A24B] text-[#0C1F1E]'
                        }`}
                      >
                        {chPct >= 90 ? '✓' : `${chPct}%`}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 pt-3 border-t border-[#0C1F1E]/15 dark:border-[#E6EFEC]/15 space-y-2">
              <IssuePdfButton
                issue={issue}
                label="Download Issue PDF"
                loadingLabel="Preparing PDF..."
                className="w-full justify-center rounded-xl inline-flex items-center gap-2 px-3 py-2.5 bg-[#DC3322] text-[#FFFFFF] hover:bg-[#07524C] font-display text-[11px] font-bold uppercase tracking-[0.12em] transition-colors min-h-[40px] disabled:opacity-60"
              />
              <Link
                to={`/issues/${issue.number}`}
                className="block text-center font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B] py-1"
              >
                Overview Page
              </Link>
            </div>
          </div>
        </aside>

        {/* Continuous Magazine Spreads Column */}
        <main className="lg:col-span-9 space-y-12 sm:space-y-16 min-w-0">
          {/* SPREAD 00: Night Petrol Magazine Cover Spread (mirrors Cover Page of PDF) */}
          <section
            id="magazine-cover"
            ref={(el) => {
              sectionRefs.current['magazine-cover'] = el;
            }}
            className="scroll-mt-24 rounded-2xl overflow-hidden bg-[#071716] border border-[#1F3B38] text-[#E6EFEC] shadow-xl"
          >
            {/* Red Spine Ribbon matching PDF */}
            <div className="h-2.5 w-full bg-[#DC3322]" />

            <div className="p-6 sm:p-10 lg:p-12 grid grid-cols-1 md:grid-cols-12 gap-7 lg:gap-10 items-center bg-[radial-gradient(ellipse_at_top_left,_#0D2523_0%,_#071716_70%)]">
              <div className="md:col-span-7 space-y-4 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-block rounded-md px-2.5 py-0.5 bg-[#C9A24B] text-[#0C1F1E] font-display text-[10px] font-bold uppercase tracking-[0.16em]">
                    Issue {String(issue.number).padStart(2, '0')} · Web Magazine
                  </span>
                  {issue.publishedAt && (
                    <span className="font-mono-tabular text-xs text-[#8FA6A2]">
                      {issue.publishedAt}
                    </span>
                  )}
                </div>

                {/* Stacked Lowercase Wordmark Mirroring Print/PDF Cover */}
                <div className="font-display font-extrabold tracking-[-0.04em] leading-[0.86] select-none py-1">
                  <span className="block text-4xl sm:text-5xl text-[#F6F2EA]">nervy</span>
                  <span className="block text-4xl sm:text-5xl text-[#C9A24B] mt-0.5">noise</span>
                </div>

                <div className="h-[2px] w-16 bg-[#C9A24B]" />

                <h1 className="font-display font-extrabold text-2xl sm:text-4xl lg:text-5xl leading-[1.08] text-[#F6F2EA] break-words">
                  {issue.title}
                </h1>

                <p className="font-serif-body italic text-lg sm:text-2xl text-[#C9A24B] break-words">
                  {issue.theme}
                </p>

                <p className="font-serif-body text-sm sm:text-base text-[#E6EFEC]/85 leading-relaxed max-w-xl break-words">
                  {issue.description}
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => jumpToSpread('magazine-editors-note')}
                    className="rounded-xl px-5 py-3 bg-[#C9A24B] text-[#0C1F1E] hover:bg-[#F6F2EA] font-display text-xs font-bold uppercase tracking-[0.14em] shadow-sm transition-colors min-h-[44px]"
                  >
                    Start Reading Below ↓
                  </button>
                  <IssuePdfButton
                    issue={issue}
                    label="Download Designed PDF"
                    loadingLabel="Building Full PDF..."
                    className="rounded-xl inline-flex items-center gap-2 px-5 py-3 border border-[#8FA6A2]/45 bg-[#0D2523]/75 text-[#E6EFEC] hover:border-[#C9A24B] hover:text-[#C9A24B] font-display text-xs font-bold uppercase tracking-[0.14em] transition-colors min-h-[44px] disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="md:col-span-5">
                <div className="aspect-[3/4] max-w-[300px] mx-auto rounded-xl border border-[#C9A24B]/35 bg-[#0D2523] shadow-2xl overflow-hidden">
                  <EditorialImage
                    src={issue.coverImage}
                    alt={`Cover artwork for Issue ${issue.number}: ${issue.title}`}
                    width={900}
                    height={1200}
                    eager
                    className="w-full h-full object-cover"
                    fallbackLabel={`Issue ${issue.number}`}
                  />
                </div>
              </div>
            </div>

            {/* In-This-Issue Interactive Contents Strip */}
            {issueArticles.length > 0 && (
              <div className="border-t border-[#1F3B38] bg-[#071716]/95 px-6 sm:px-10 py-6">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#C9A24B] mb-3.5">
                  Inside This Flowing Edition ({issueArticles.length} Dispatches)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {issueArticles.map((art, i) => (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => jumpToSpread(`magazine-chapter-${i + 1}`)}
                      className="text-left rounded-xl p-3 bg-[#0D2523]/75 border border-[#1F3B38] hover:border-[#C9A24B] transition-colors group"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold uppercase tracking-[0.14em] text-[#8FA6A2]">
                        <span className="text-[#C9A24B]">
                          {String(i + 1).padStart(2, '0')} · {deptBySlug[art.departmentSlug]?.name || 'Desk'}
                        </span>
                        <span className="font-mono-tabular">{art.readingTimeMinutes || 5}m</span>
                      </div>
                      <p className="mt-1 font-display font-bold text-sm text-[#E6EFEC] group-hover:text-[#C9A24B] transition-colors line-clamp-2 break-words">
                        {art.title}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* SPREAD 01: Cream Paper Editor's Note Spread */}
          <section
            id="magazine-editors-note"
            ref={(el) => {
              sectionRefs.current['magazine-editors-note'] = el;
            }}
            className="scroll-mt-24 nn-card-solid rounded-2xl border border-[#0C1F1E]/14 dark:border-[#1F3B38] overflow-hidden shadow-sm"
          >
            <div className="h-2 w-full bg-[#07524C] dark:bg-[#C9A24B]" />
            <div className="p-6 sm:p-10 max-w-[68ch]">
              <div className="flex items-center gap-2.5">
                <span className="inline-block w-6 h-[2px] bg-[#C9A24B]" aria-hidden="true" />
                <span className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#07524C] dark:text-[#C9A24B]">
                  Editor’s Note · Issue {String(issue.number).padStart(2, '0')}
                </span>
              </div>

              <h2 className="mt-3 font-display font-extrabold text-2xl sm:text-4xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                Why This Issue Exists
              </h2>

              <div
                className={`mt-5 font-serif-body leading-[1.82] text-[#0C1F1E]/92 dark:text-[#E6EFEC]/92 whitespace-pre-line break-words ${
                  largeType ? 'text-xl' : 'text-[17px] sm:text-[18px]'
                }`}
              >
                {issue.editorsNote || issue.description}
              </div>

              <p className="mt-6 pt-4 border-t border-[#C9D5D1] dark:border-[#1F3B38] font-display text-xs font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                Nervy Noise Editorial Desk · Lagos &amp; Everywhere
              </p>
            </div>
          </section>

          {/* SPREADS 02+: Every Full Essay Flowing Continuously Like Print Pages */}
          {issueArticles.map((art, index) => {
            const chapterId = `magazine-chapter-${index + 1}`;
            const chapterDept = deptBySlug[art.departmentSlug];
            const chapterNum = String(index + 1).padStart(2, '0');

            return (
              <article
                key={art.id}
                id={chapterId}
                ref={(el) => {
                  sectionRefs.current[chapterId] = el;
                }}
                aria-labelledby={`${chapterId}-title`}
                className="scroll-mt-24 pt-4 sm:pt-6 border-t-2 border-[#0C1F1E] dark:border-[#E6EFEC]/35 space-y-6"
              >
                {/* Spread Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                    <span className="rounded-md px-2 py-0.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-mono-tabular text-[11px]">
                      {chapterNum}
                    </span>
                    <span>{chapterDept?.name || 'Editorial Desk'}</span>
                    <span className="text-[#4E605D] dark:text-[#8FA6A2]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#4E605D] dark:text-[#8FA6A2]">
                      {art.authorName}
                      {art.city ? ` · ${art.city}` : ''}
                    </span>
                    <span className="font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">
                      · {art.readingTimeMinutes || 5} min
                    </span>
                  </div>

                  <div className="no-print flex items-center gap-2.5">
                    <SaveForSundayButton slug={art.slug} compact />
                    <Link
                      to={`/stories/${art.slug}`}
                      className="editorial-link font-display text-[11px] font-bold uppercase tracking-[0.12em] whitespace-nowrap"
                    >
                      Standalone →
                    </Link>
                  </div>
                </div>

                {/* Title & Deck */}
                <div className="max-w-[68ch] space-y-3">
                  <h2
                    id={`${chapterId}-title`}
                    className="font-display font-extrabold text-2xl sm:text-4xl lg:text-[42px] leading-[1.1] tracking-[-0.02em] text-[#0C1F1E] dark:text-[#E6EFEC] break-words"
                  >
                    {art.title}
                  </h2>
                  <p className="font-serif-body text-lg sm:text-xl text-[#4E605D] dark:text-[#8FA6A2] leading-snug break-words">
                    {art.deck}
                  </p>
                </div>

                {/* Feature Artwork */}
                {art.heroImage && (
                  <figure className="max-w-4xl">
                    <div className="aspect-[16/9] overflow-hidden rounded-xl border border-[#0C1F1E]/14 dark:border-[#E6EFEC]/14 bg-[#F6F2EA] dark:bg-[#102826] shadow-md">
                      <EditorialImage
                        src={art.heroImage}
                        alt={art.imageAlt || art.title}
                        width={1600}
                        height={900}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {(art.imageCredit || art.imageAlt) && (
                      <figcaption className="mt-2 flex flex-wrap justify-between gap-2 font-display text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                        <span>{art.imageAlt}</span>
                        {art.imageCredit && <span>Credit: {art.imageCredit}</span>}
                      </figcaption>
                    )}
                  </figure>
                )}

                {art.voiceNote && (
                  <div className="max-w-[68ch]">
                    <VoiceNotePlayer voiceNote={art.voiceNote} />
                  </div>
                )}

                {/* Continuous Typeset Cream Paper Prose Block */}
                <div className="max-w-[68ch] nn-card-solid rounded-xl p-5 sm:p-8 border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0">
                  {art.correctionNote && (
                    <ScrollCard>
                      <div className="mb-6 p-4 nn-glass rounded-xl border-[#DC3322]/45 text-sm font-serif-body text-[#0C1F1E] dark:text-[#E6EFEC] overflow-hidden min-w-0 break-words">
                        <strong className="inline-block rounded-lg px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] font-display text-[10px] uppercase tracking-wider mb-1.5">
                          Correction / Editor’s Note
                        </strong>
                        <div>{art.correctionNote}</div>
                      </div>
                    </ScrollCard>
                  )}

                  <ArticleProse
                    body={art.body}
                    pullQuotes={art.pullQuotes}
                    largeType={largeType}
                    articleSlug={art.slug}
                    articleTitle={art.title}
                  />

                  {art.references && art.references.length > 0 && (
                    <section className="mt-8 pt-6 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20">
                      <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-3">
                        Notes &amp; References
                      </h3>
                      <ol className="list-decimal list-inside space-y-1.5 font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
                        {art.references.map((ref, idx) => (
                          <li key={idx}>{ref}</li>
                        ))}
                      </ol>
                    </section>
                  )}
                </div>

                {art.fieldNotes && art.fieldNotes.length > 0 && (
                  <div className="max-w-[68ch]">
                    <BehindTheDeskNotes notes={art.fieldNotes} />
                  </div>
                )}

                {art.listeningPairing && (
                  <div className="max-w-[68ch]">
                    <ListeningPairingBox pairing={art.listeningPairing} />
                  </div>
                )}

                <div className="max-w-[68ch]">
                  <DidThisLandReactions slug={art.slug} title={art.title} />
                </div>
              </article>
            );
          })}

          {/* CLOSING SPREAD: The Verdict Reviews & Rankings Snapshot */}
          {(issueReviews.length > 0 || issueRanking) && (
            <section
              id="magazine-verdict"
              ref={(el) => {
                sectionRefs.current['magazine-verdict'] = el;
              }}
              className="scroll-mt-24 pt-6 border-t-2 border-[#0C1F1E] dark:border-[#E6EFEC]/35 space-y-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <span className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#07524C] dark:text-[#C9A24B]">
                    Critical Index · Issue {String(issue.number).padStart(2, '0')}
                  </span>
                  <h2 className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]">
                    The Verdict &amp; Cultural Rankings
                  </h2>
                </div>
                <Link
                  to="/the-verdict"
                  className="editorial-link font-display text-xs font-bold uppercase tracking-[0.14em]"
                >
                  Open The Verdict →
                </Link>
              </div>

              {issueReviews.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch">
                  {issueReviews.map((rev) => (
                    <VerdictScoreCard key={rev.id} review={rev} scrollReveal={false} />
                  ))}
                </div>
              )}

              {issueRanking && (
                <div className="max-w-3xl">
                  <RankingListCard ranking={issueRanking} scrollReveal={false} />
                </div>
              )}
            </section>
          )}

          {/* CLOSING COLOPHON */}
          <footer className="no-print rounded-2xl bg-[#071716] border border-[#1F3B38] p-6 sm:p-10 text-[#E6EFEC] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#C9A24B]">
                End of Issue {String(issue.number).padStart(2, '0')} · Nervy Noise Press
              </p>
              <h2 className="font-display font-extrabold text-2xl text-[#F6F2EA]">
                Take This Edition Offline
              </h2>
              <p className="font-serif-body text-sm text-[#8FA6A2] leading-relaxed">
                Download the typeset PDF edition formatted for phones, tablets, e-readers, and print.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <IssuePdfButton
                issue={issue}
                label="Download Complete PDF"
                loadingLabel="Designing PDF..."
                className="rounded-xl inline-flex items-center gap-2 px-5 py-3 bg-[#C9A24B] text-[#0C1F1E] hover:bg-[#F6F2EA] font-display text-xs font-bold uppercase tracking-[0.14em] transition-colors min-h-[44px] disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="rounded-xl inline-flex items-center gap-1.5 px-4 py-3 border border-[#8FA6A2]/45 text-[#E6EFEC] hover:border-[#C9A24B] hover:text-[#C9A24B] font-display text-xs font-bold uppercase tracking-[0.14em] transition-colors min-h-[44px]"
              >
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" /> Top
              </button>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
