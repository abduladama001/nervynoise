import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, BookOpen, ChevronDown, ChevronUp, Download, Printer } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  filterIssues,
  getAllSavedReadingProgress,
  getRelatedArticles,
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
import { ChapterTurn, EDITORIAL_EASE, EchoItem, EchoReveal, EchoStagger, ScrollCard } from '../components/EditorialMotion';
import {
  ClearableSearchInput,
  EditorialEmptyState,
  EditorialImage,
  IssueCoverCard,
  StoryCard,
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
      'Explore curated digital magazine editions of Nervy Noise, beginning with Issue 01: Welcome to Nervy Noise.',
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
      {
        value: 'demo' as const,
        label: 'Demo Copy',
        count: issues.filter((i) => i.isDemo).length,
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
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
            Curated Editions
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            Magazine Issue Archive
          </h1>
          <p className="mt-2 sm:mt-3 font-serif-body text-base sm:text-lg text-[#465653] dark:text-[#9CB2AC] max-w-2xl break-words">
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
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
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
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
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
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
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
              className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-1.5 px-0.5"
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5 text-xs font-mono-tabular text-[#465653] dark:text-[#9CB2AC]">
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

      {filteredIssues.length === 0 ? (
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
        className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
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
                <p className="font-serif-body italic text-sm sm:text-base text-[#07524C] dark:text-[#FFC45B] break-words">
                  {issue.theme}
                </p>
              </div>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <PublicationStamp issueNumber={issue.number} />
                {issue.isDemo && (
                  <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                    Inaugural Demonstration Edition
                  </span>
                )}
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {issue.title}
              </h1>
              <p className="font-serif-body italic text-xl text-[#07524C] dark:text-[#FFC45B] break-words">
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
                className="flex-1 sm:flex-none justify-center rounded-xl inline-flex items-center gap-2 px-4 sm:px-5 py-3 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] shadow-sm min-h-[44px] whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                Read Online
              </Link>
              <a
                href={issue.pdfUrl || `/api/issues/${issue.number}/pdf`}
                download={issue.pdfFileName || `nervy-noise-issue-${issue.number}.pdf`}
                className="nn-glass nn-card-interactive flex-1 sm:flex-none justify-center rounded-xl inline-flex items-center gap-2 px-4 sm:px-5 py-3 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[44px] whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                PDF
              </a>
            </div>

            {issue.editorsNote && (
              <ScrollCard>
                <div className="p-4 sm:p-5 nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0">
                  <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B] mb-2">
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
                    className={`w-4 h-4 shrink-0 text-[#07524C] dark:text-[#FFC45B] transition-transform duration-200 ${
                      tocOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <h2 className="hidden md:block font-display text-xs font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-3">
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
                          className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 -mx-2 hover:bg-[#F6F2EA]/70 dark:hover:bg-[#102826]/70 hover:text-[#07524C] dark:hover:text-[#FFC45B] transition-colors min-w-0"
                        >
                          <span className="min-w-0 break-words">{entry}</span>
                          <span className="font-mono-tabular text-[11px] text-[#465653] dark:text-[#9CB2AC] shrink-0">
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
              className="rounded-xl inline-flex items-center gap-2 px-6 py-3.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98]"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              Read Edition Online
            </Link>
            <a
              href={issue.pdfUrl || `/api/issues/${issue.number}/pdf`}
              download={issue.pdfFileName || `nervy-noise-issue-${issue.number}.pdf`}
              className="nn-glass nn-card-interactive rounded-xl inline-flex items-center gap-2 px-6 py-3.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B]"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download PDF
            </a>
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
  const [searchParams, setSearchParams] = useSearchParams();
  const { issues, articles, departments } = usePublicationData();
  const issueNum = Number(number);
  const issue = issues.find((i) => i.number === issueNum);
  const issueArticles = useMemo(
    () => articles.filter((a) => a.issueNumber === issueNum),
    [articles, issueNum]
  );

  const totalChapters = issueArticles.length + 1;
  const rawChapterParam = Number(searchParams.get('chapter') || '0');
  const initialChapter = Number.isFinite(rawChapterParam)
    ? Math.max(0, Math.min(totalChapters - 1, Math.trunc(rawChapterParam)))
    : 0;

  const [activeIndex, setActiveIndex] = useState(initialChapter);
  const [chapterScrollPct, setChapterScrollPct] = useState(0);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [largeType, setLargeType] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('nn-reader-large-type') === '1';
    } catch {
      return false;
    }
  });
  const [liveStatus, setLiveStatus] = useState('');
  const chapterBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const chapterHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const chapterStartRef = useRef<HTMLElement | null>(null);
  const chapterEndRef = useRef<HTMLDivElement | null>(null);

  // Sync activeIndex when URL ?chapter= changes (e.g. Back/Forward or deep link)
  useEffect(() => {
    const paramVal = Number(searchParams.get('chapter') || '0');
    const bounded = Number.isFinite(paramVal)
      ? Math.max(0, Math.min(totalChapters - 1, Math.trunc(paramVal)))
      : 0;
    setActiveIndex(bounded);
    setChapterScrollPct(0);
  }, [searchParams, totalChapters]);

  const updateChapterInUrl = (bounded: number) => {
    setActiveIndex(bounded);
    const nextParams = new URLSearchParams(searchParams);
    if (bounded === 0) {
      nextParams.delete('chapter');
    } else {
      nextParams.set('chapter', String(bounded));
    }
    setSearchParams(nextParams, { replace: false });
  };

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
          title: `Reader: Issue ${String(issue.number).padStart(2, '0')} — ${issue.title} | Nervy Noise`,
          description: issue.description,
          path: `/issues/${issue.number}/read`,
        }
      : {
          title: 'Issue Reader Unavailable — Nervy Noise',
          description: 'The requested magazine issue reader is unavailable.',
          path: number ? `/issues/${number}/read` : '/issues',
          noIndex: true,
        }
  );

  // Keyboard chapter navigation (ArrowLeft / ArrowRight when not focused inside form controls)
  useEffect(() => {
    if (!issue) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        tag === 'BUTTON' ||
        tag === 'A' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.key === 'ArrowRight' && activeIndex < totalChapters - 1) {
        e.preventDefault();
        updateChapterInUrl(Math.min(totalChapters - 1, activeIndex + 1));
      } else if (e.key === 'ArrowLeft' && activeIndex > 0) {
        e.preventDefault();
        updateChapterInUrl(Math.max(0, activeIndex - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [issue, activeIndex, totalChapters]);

  const deptBySlug = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.slug, d])),
    [departments]
  );

  const currentArticle = activeIndex > 0 ? issueArticles[activeIndex - 1] : null;
  const relatedMatches = useMemo(
    () => (currentArticle ? getRelatedArticles(currentArticle, articles, 3) : []),
    [currentArticle, articles]
  );
  const [savedProgressMap, setSavedProgressMap] = useState(() => getAllSavedReadingProgress());

  useEffect(() => {
    const syncProgress = () => setSavedProgressMap(getAllSavedReadingProgress());
    window.addEventListener(READING_PROGRESS_EVENT, syncProgress);
    return () => window.removeEventListener(READING_PROGRESS_EVENT, syncProgress);
  }, []);

  // Track within-chapter scroll progress and save to reading memory for essay chapters
  useEffect(() => {
    if (!issue) return;
    const onScroll = () => {
      const startEl = chapterStartRef.current;
      const endEl = chapterEndRef.current;
      let pct = 0;

      if (!startEl || !endEl) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (docHeight > 0) {
          pct = Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100)));
        }
      } else {
        const startTop = startEl.getBoundingClientRect().top + window.scrollY;
        const endBottom = endEl.getBoundingClientRect().top + window.scrollY;
        const totalSpan = Math.max(1, endBottom - window.innerHeight * 0.68 - startTop);
        const current = window.scrollY - startTop;
        pct = Math.min(100, Math.max(0, Math.round((current / totalSpan) * 100)));
      }

      setChapterScrollPct(pct);
      if (currentArticle?.slug && pct >= 4) {
        saveReadingProgress(currentArticle.slug, pct);
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [issue, activeIndex, currentArticle?.slug]);

  if (!issue) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EditorialEmptyState
          mark="nn"
          eyebrow="404 · Reader Unavailable"
          title="Issue Reader Unavailable"
          description="The requested magazine edition could not be loaded. Browse all available editions in the archive."
          actionTo="/issues"
          actionLabel="Return to Archive"
        />
      </div>
    );
  }

  const progressPct = Math.round(((activeIndex + 1) / totalChapters) * 100);
  const deptName = currentArticle
    ? deptBySlug[currentArticle.departmentSlug]?.name
    : 'Editor’s Desk';
  const currentChapterLabel =
    activeIndex === 0
      ? '00 · Cover & Editor’s Note'
      : `${String(activeIndex).padStart(2, '0')} · ${currentArticle?.title || ''}`;

  const selectChapter = (idx: number, focusHeading = false) => {
    const bounded = Math.max(0, Math.min(totalChapters - 1, idx));
    updateChapterInUrl(bounded);
    setMobileTocOpen(false);
    const chapterTitle =
      bounded === 0
        ? `Cover and Editor's Note, ${issue.title}`
        : `Chapter ${bounded}: ${issueArticles[bounded - 1]?.title || ''}`;
    setLiveStatus(`Viewing ${chapterTitle}. Progress ${Math.round(((bounded + 1) / totalChapters) * 100)}%.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (focusHeading) {
      window.setTimeout(() => {
        chapterHeadingRef.current?.focus();
      }, 30);
    }
  };

  const handleRailKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const lastIdx = totalChapters - 1;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      nextIdx = idx === lastIdx ? 0 : idx + 1;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      nextIdx = idx === 0 ? lastIdx : idx - 1;
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIdx = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIdx = lastIdx;
    }
    if (nextIdx !== null) {
      chapterBtnRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Live region announcing chapter transitions for screen readers */}
      <div role="status" aria-live="polite" className="sr-only">
        {liveStatus}
      </div>

      {/* Issue Reader Toolbar */}
      <div className="no-print nn-glass-strong border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <Link
              to={`/issues/${issue.number}`}
              className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B] shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Overview
            </Link>
            <span className="text-[#465653] dark:text-[#9CB2AC]" aria-hidden="true">
              /
            </span>
            <span className="font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words min-w-0">
              Issue {String(issue.number).padStart(2, '0')}: {issue.title}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              aria-pressed={largeType}
              aria-label={`Reading text size: ${largeType ? 'Large active, switch to Standard' : 'Standard active, switch to Large'}`}
              onClick={toggleLargeType}
              className="nn-glass rounded-xl px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] min-h-[38px]"
            >
              {largeType ? 'Text: Standard' : 'Text: Large'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="nn-glass rounded-xl inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] min-h-[38px]"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" /> Print
            </button>
            <a
              href={issue.pdfUrl || `/api/issues/${issue.number}/pdf`}
              download={issue.pdfFileName || `nervy-noise-issue-${issue.number}.pdf`}
              className="rounded-xl inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm min-h-[38px]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> PDF
            </a>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Issue reading progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          className="h-1 w-full bg-[#0C1F1E]/15 dark:bg-[#E6EFEC]/15 overflow-hidden"
        >
          <div
            className="h-full w-full bg-[#07524C] dark:bg-[#FFC45B] origin-left transition-transform duration-200"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
      </div>

      {/* Main Reader Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Chapter Rail (Collapsible on mobile, sticky sidebar on desktop) */}
        <aside className="no-print lg:col-span-4" aria-label="Issue contents">
          <div className="lg:hidden mb-2">
            <button
              type="button"
              aria-expanded={mobileTocOpen}
              aria-controls="issue-reader-toc-panel"
              onClick={() => setMobileTocOpen((p) => !p)}
              className="w-full nn-glass rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-left font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[44px]"
            >
              <span className="truncate">
                <span className="uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B] mr-2">
                  Chapter {activeIndex + 1}/{totalChapters}:
                </span>
                {currentChapterLabel}
              </span>
              {mobileTocOpen ? (
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>

          <ScrollCard immediate>
          <div
            id="issue-reader-toc-panel"
            className={`${
              mobileTocOpen ? 'block' : 'hidden'
            } lg:block lg:sticky lg:top-28 nn-glass rounded-xl p-4 sm:p-5 overflow-hidden min-w-0`}
          >
            <div className="flex items-center justify-between text-xs font-display font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] pb-3 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
              <span>Issue Contents</span>
              <span className="font-mono-tabular">
                {progressPct}% · Ch {chapterScrollPct}%
              </span>
            </div>
            <nav className="mt-3 space-y-1.5" aria-label="Issue chapters">
              <button
                ref={(el) => {
                  chapterBtnRefs.current[0] = el;
                }}
                type="button"
                aria-current={activeIndex === 0 ? 'page' : undefined}
                onClick={() => selectChapter(0, true)}
                onKeyDown={(e) => handleRailKeyDown(e, 0)}
                className={`relative overflow-hidden w-full rounded-xl text-left px-3 py-2.5 font-display text-xs font-semibold transition-colors min-h-[40px] ${
                  activeIndex === 0
                    ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                    : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#F6F2EA]/65 dark:hover:bg-[#102826]/65'
                }`}
              >
                {activeIndex === 0 && (
                  <motion.span
                    layoutId="issue-reader-active-chapter"
                    transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-[#07524C] dark:bg-[#FFC45B] shadow-sm z-0"
                  />
                )}
                <span className="relative z-10 break-words">00 · Cover &amp; Editor’s Note</span>
              </button>
              {issueArticles.map((art, i) => {
                const isActive = activeIndex === i + 1;
                const chPct = savedProgressMap[art.slug]?.percent;
                return (
                  <button
                    key={art.id}
                    ref={(el) => {
                      chapterBtnRefs.current[i + 1] = el;
                    }}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => selectChapter(i + 1, true)}
                    onKeyDown={(e) => handleRailKeyDown(e, i + 1)}
                    className={`relative overflow-hidden w-full rounded-xl text-left px-3 py-2.5 font-display text-xs font-semibold transition-colors min-h-[40px] flex items-center justify-between gap-2 ${
                      isActive
                        ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                        : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#F6F2EA]/65 dark:hover:bg-[#102826]/65'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="issue-reader-active-chapter"
                        transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl bg-[#07524C] dark:bg-[#FFC45B] shadow-sm z-0"
                      />
                    )}
                    <span className="relative z-10 min-w-0 flex-1 break-words">
                      <span className="font-mono-tabular mr-2">
                        {String(i + 1).padStart(2, '0')} ·
                      </span>
                      {art.title}
                    </span>
                    {typeof chPct === 'number' && chPct >= 8 && (
                      <span
                        className={`relative z-10 font-mono-tabular text-[10px] font-bold rounded-md px-1.5 py-0.5 shrink-0 ${
                          isActive
                            ? 'bg-[#F6F2EA]/20 text-[#F6F2EA] dark:bg-[#0C1F1E]/18 dark:text-[#0C1F1E]'
                            : 'bg-[#FFC45B] text-[#0C1F1E]'
                        }`}
                      >
                        {chPct >= 95 ? '✓' : `${chPct}%`}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <p className="mt-3 pt-2.5 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 font-display text-[11px] text-[#465653] dark:text-[#9CB2AC]">
              Keyboard: Use ↑ / ↓ in contents or ← / → anywhere to turn chapters.
            </p>
          </div>
          </ScrollCard>
        </aside>

        {/* Active Chapter Canvas */}
        <section
          ref={chapterStartRef}
          aria-label="Chapter reading canvas"
          className="lg:col-span-8 max-w-[68ch] min-w-0"
        >
          <div className="no-print mb-5 pb-3 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 font-mono-tabular text-[11px] text-[#465653] dark:text-[#9CB2AC]">
              <span className="font-semibold text-[#0C1F1E] dark:text-[#E6EFEC]">
                Chapter {activeIndex + 1} of {totalChapters}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {chapterScrollPct >= 98
                  ? 'Chapter Finished'
                  : `${chapterScrollPct}% read`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={activeIndex === 0}
                onClick={() => selectChapter(activeIndex - 1, true)}
                aria-label="Previous chapter"
                className="nn-glass rounded-xl px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] disabled:opacity-35 hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-colors min-h-[38px]"
              >
                ← Prev
              </button>
              <button
                type="button"
                disabled={activeIndex >= totalChapters - 1}
                onClick={() => selectChapter(activeIndex + 1, true)}
                aria-label="Next chapter"
                className="rounded-xl px-3 py-1.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-[11px] font-bold uppercase tracking-wider disabled:opacity-35 hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-colors min-h-[38px]"
              >
                Next →
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
          <ChapterTurn key={activeIndex} turnKey={activeIndex}>
            {activeIndex === 0 ? (
              <div className="space-y-6">
                <div>
                  <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                    Editor’s Note · Issue {String(issue.number).padStart(2, '0')}
                  </span>
                  <h1
                    ref={chapterHeadingRef}
                    tabIndex={-1}
                    className="mt-2 font-display font-extrabold text-3xl sm:text-5xl text-[#0C1F1E] dark:text-[#E6EFEC] outline-none break-words"
                  >
                    {issue.title}
                  </h1>
                  <p className="mt-2 font-serif-body italic text-xl text-[#465653] dark:text-[#9CB2AC] break-words">
                    {issue.theme}
                  </p>
                </div>
                <div className="aspect-[3/4] max-w-md rounded-xl border border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 bg-[#F6F2EA] dark:bg-[#102826] shadow-md overflow-hidden">
                  <EditorialImage
                    src={issue.coverImage}
                    alt={issue.title}
                    width={900}
                    height={1200}
                    eager
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="nn-card-solid rounded-xl p-4 sm:p-8 border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0">
                  <div
                    className={`font-serif-body leading-[1.8] text-[#0C1F1E]/92 dark:text-[#E6EFEC]/92 whitespace-pre-line break-words ${
                      largeType ? 'text-xl' : 'text-[18px]'
                    }`}
                  >
                    {issue.editorsNote || issue.description}
                  </div>
                </div>
              </div>
            ) : (
              currentArticle && (
                <article className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B] break-words">
                      {deptName} · {currentArticle.authorName}
                      {currentArticle.city ? ` · ${currentArticle.city}` : ''}
                    </div>
                    <div className="no-print flex flex-wrap items-center gap-3">
                      <SaveForSundayButton slug={currentArticle.slug} compact />
                      <Link
                        to={`/stories/${currentArticle.slug}`}
                        className="editorial-link font-display text-[11px] font-bold uppercase tracking-[0.12em]"
                      >
                        Open Standalone Essay →
                      </Link>
                    </div>
                  </div>

                  <h1
                    ref={chapterHeadingRef}
                    tabIndex={-1}
                    className="font-display font-extrabold text-2xl sm:text-4xl leading-tight text-[#0C1F1E] dark:text-[#E6EFEC] outline-none break-words"
                  >
                    {currentArticle.title}
                  </h1>
                  <p className="font-serif-body text-lg sm:text-xl text-[#465653] dark:text-[#9CB2AC] break-words">
                    {currentArticle.deck}
                  </p>

                  {currentArticle.heroImage && (
                    <figure>
                      <div className="aspect-[16/9] overflow-hidden rounded-xl border border-[#0C1F1E]/14 dark:border-[#E6EFEC]/14 bg-[#F6F2EA] dark:bg-[#102826] shadow-md">
                        <EditorialImage
                          src={currentArticle.heroImage}
                          alt={currentArticle.imageAlt || currentArticle.title}
                          width={1600}
                          height={900}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {(currentArticle.imageCredit || currentArticle.imageAlt) && (
                        <figcaption className="mt-2 flex flex-wrap justify-between gap-2 font-display text-xs text-[#465653] dark:text-[#9CB2AC] break-words">
                          <span>{currentArticle.imageAlt}</span>
                          {currentArticle.imageCredit && (
                            <span>Credit: {currentArticle.imageCredit}</span>
                          )}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  {currentArticle.voiceNote && (
                    <VoiceNotePlayer voiceNote={currentArticle.voiceNote} />
                  )}

                  <div className="nn-card-solid rounded-xl p-4 sm:p-8 border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0">
                    {currentArticle.correctionNote && (
                      <ScrollCard>
                        <div className="mb-6 p-4 nn-glass rounded-xl border-[#DC3322]/45 text-sm font-serif-body text-[#0C1F1E] dark:text-[#E6EFEC] overflow-hidden min-w-0 break-words">
                          <strong className="inline-block rounded-lg px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] font-display text-[10px] uppercase tracking-wider mb-1.5">
                            Correction / Editor’s Note
                          </strong>
                          <div>{currentArticle.correctionNote}</div>
                        </div>
                      </ScrollCard>
                    )}

                    <ArticleProse
                      body={currentArticle.body}
                      pullQuotes={currentArticle.pullQuotes}
                      largeType={largeType}
                      articleSlug={currentArticle.slug}
                      articleTitle={currentArticle.title}
                    />

                    {currentArticle.references && currentArticle.references.length > 0 && (
                      <section className="mt-8 pt-6 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20">
                        <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-3">
                          Notes &amp; References
                        </h2>
                        <ol className="list-decimal list-inside space-y-1.5 font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] break-words">
                          {currentArticle.references.map((ref, idx) => (
                            <li key={idx}>{ref}</li>
                          ))}
                        </ol>
                      </section>
                    )}
                  </div>

                  {currentArticle.fieldNotes && currentArticle.fieldNotes.length > 0 && (
                    <BehindTheDeskNotes notes={currentArticle.fieldNotes} />
                  )}

                  {currentArticle.listeningPairing && (
                    <ListeningPairingBox pairing={currentArticle.listeningPairing} />
                  )}

                  <DidThisLandReactions
                    slug={currentArticle.slug}
                    title={currentArticle.title}
                  />
                </article>
              )
            )}
          </ChapterTurn>
          </AnimatePresence>

          <div ref={chapterEndRef} aria-hidden="true" />

          {/* Chapter Pager */}
          <div className="no-print mt-12 pt-6 border-t border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => selectChapter(activeIndex - 1, true)}
              className="nn-glass rounded-xl px-5 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] disabled:opacity-35 hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-all active:scale-[0.98] min-h-[44px]"
            >
              ← Previous Chapter
            </button>
            <span className="font-mono-tabular text-xs text-[#465653] dark:text-[#9CB2AC]">
              {activeIndex + 1} / {totalChapters}
            </span>
            <button
              type="button"
              disabled={activeIndex >= totalChapters - 1}
              onClick={() => selectChapter(activeIndex + 1, true)}
              className="rounded-xl px-5 py-3 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider disabled:opacity-35 hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] min-h-[44px]"
            >
              Next Chapter →
            </button>
          </div>

          {/* Related Dispatches inside Issue Reader (Horizontal Swipe Rail on Mobile) */}
          {relatedMatches.length > 0 && (
            <section
              aria-labelledby="reader-related-heading"
              className="no-print mt-10 sm:mt-12 pt-7 sm:pt-8 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20"
            >
              <div className="flex items-baseline justify-between gap-3 mb-5 sm:mb-6">
                <div>
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                    Continue Across the Archive
                  </p>
                  <h2
                    id="reader-related-heading"
                    className="mt-1 font-display font-extrabold text-xl text-[#0C1F1E] dark:text-[#E6EFEC]"
                  >
                    Related Dispatches
                  </h2>
                </div>
                <Link
                  to="/stories"
                  className="editorial-link font-display text-[11px] font-bold uppercase tracking-[0.14em] whitespace-nowrap"
                >
                  All Stories →
                </Link>
              </div>
              <EchoStagger groupReveal className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 -mx-4 px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
                {relatedMatches.map(({ article: rel, reason }) => (
                  <EchoItem
                    key={rel.id}
                    className="w-[85vw] max-w-[340px] sm:w-auto sm:max-w-none snap-start shrink-0 flex flex-col"
                  >
                    <span className="mb-2 pb-1 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                      {reason}
                    </span>
                    <StoryCard
                      article={rel}
                      department={deptBySlug[rel.departmentSlug]}
                      variant="compact"
                      horizontalMobile
                      savedProgress={savedProgressMap[rel.slug]?.percent}
                    />
                  </EchoItem>
                ))}
              </EchoStagger>
            </section>
          )}
        </section>
      </div>
    </div>
  );
}
