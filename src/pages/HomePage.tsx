import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Bookmark, ChevronDown, MessageSquare } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  getAllSavedReadingProgress,
  getSavedShelfSlugs,
  READING_PROGRESS_EVENT,
} from '../services/editorialService';
import { EDITORIAL_MOODS } from '../types/editorial';
import { RandomDispatchButton } from '../components/ArticleHumanFeatures';
import { EchoRule, PublicationStamp } from '../components/BrandMarks';
import {
  EDITORIAL_EASE,
  EchoItem,
  EchoReveal,
  EchoStagger,
  ScrollCard,
  TabPanelTransition,
} from '../components/EditorialMotion';
import {
  DepartmentLabel,
  EditorialEmptyState,
  EditorialImage,
  IssuePdfButton,
  MetaLine,
  NewsletterForm,
  PollWidget,
  RankingListCard,
  StoryCard,
  VerdictScoreCard,
} from '../components/EditorialPrimitives';
import { useHead } from '../components/SeoHead';

export function HomePage() {
  const {
    departments,
    articles,
    issues,
    contributors,
    reviews,
    rankings,
    dilemmas,
    polls,
    settings,
    updateLocalPoll,
  } = usePublicationData();

  const deptBySlug = Object.fromEntries(departments.map((d) => [d.slug, d]));

  const leadArticle = articles.find((a) => a.featured) || articles[0];
  const secondaryArticles = articles.filter((a) => a.id !== leadArticle?.id);
  const featurePair = secondaryArticles.slice(0, 2);
  const compactList = secondaryArticles.slice(2, 4);

  const currentIssue = issues.find((i) => i.isInaugural) || issues[0];
  const currentIssueArticles = currentIssue
    ? articles.filter((a) => a.issueNumber === currentIssue.number)
    : [];
  const spotlightContributor = contributors.find((c) => c.isSpotlight) || contributors[0];
  const leadDilemma = dilemmas[0];
  const activePoll = polls.find((p) => p.status === 'active') || polls[0];
  const previousPolls = useMemo(
    () => (activePoll ? polls.filter((p) => p.id !== activePoll.id) : []),
    [polls, activePoll]
  );
  const primaryRanking = rankings[0];
  const previousRankings = useMemo(() => rankings.slice(1), [rankings]);
  const reflectionArticle =
    articles.find((a) => a.departmentSlug === 'the-reflection') || secondaryArticles[0];

  const hasVerdictOrPulse = Boolean(reviews.length > 0 || primaryRanking || activePoll);
  const availablePulseTabs = [
    ...(reviews.length > 0 ? [{ id: 'verdict' as const, label: 'Verdict' }] : []),
    ...(primaryRanking ? [{ id: 'rankings' as const, label: 'Rankings' }] : []),
    ...(activePoll ? [{ id: 'poll' as const, label: 'Poll' }] : []),
  ];

  const resolveTocTarget = (entry: string, idx: number): string => {
    const clean = entry.toLowerCase();
    const matchedIdx = currentIssueArticles.findIndex((art) =>
      clean.includes(art.title.toLowerCase().slice(0, 18))
    );
    if (matchedIdx >= 0) {
      return `/stories/${currentIssueArticles[matchedIdx].slug}`;
    }
    if (!currentIssue) return '/issues';
    const chapterNum = Math.min(currentIssueArticles.length, idx);
    return `/issues/${currentIssue.number}/read?chapter=${Math.max(0, chapterNum)}`;
  };

  const [savedProgressMap, setSavedProgressMap] = useState(() => getAllSavedReadingProgress());
  const [savedShelfCount, setSavedShelfCount] = useState<number>(() => getSavedShelfSlugs().length);
  const [issueTocOpen, setIssueTocOpen] = useState(false);
  const [mobileDesksOpen, setMobileDesksOpen] = useState(false);
  const [mobileStoriesTab, setMobileStoriesTab] = useState<'latest' | 'circulation'>('latest');
  const [mobileBrowseTab, setMobileBrowseTab] = useState<'mood' | 'place'>('mood');
  const [mobilePulseTab, setMobilePulseTab] = useState<'verdict' | 'rankings' | 'poll'>('verdict');
  const [mobileReflectionTab, setMobileReflectionTab] = useState<'essay' | 'dilemma'>('essay');

  useEffect(() => {
    const syncShelf = () => setSavedShelfCount(getSavedShelfSlugs().length);
    const syncProgress = () => setSavedProgressMap(getAllSavedReadingProgress());
    window.addEventListener('nn-shelf-updated', syncShelf);
    window.addEventListener(READING_PROGRESS_EVENT, syncProgress);
    return () => {
      window.removeEventListener('nn-shelf-updated', syncShelf);
      window.removeEventListener(READING_PROGRESS_EVENT, syncProgress);
    };
  }, []);

  const cities = useMemo(() => {
    const set = new Set<string>();
    articles.forEach((a) => {
      if (a.city) set.add(a.city);
    });
    return Array.from(set).sort();
  }, [articles]);

  const continueReadingItem = useMemo(() => {
    const candidates = articles
      .map((art) => ({
        article: art,
        entry: savedProgressMap[art.slug],
      }))
      .filter((x) => x.entry && x.entry.percent >= 8 && x.entry.percent < 95)
      .sort((a, b) => (b.entry.updatedAt || '').localeCompare(a.entry.updatedAt || ''));
    return candidates[0] || null;
  }, [articles, savedProgressMap]);

  const activePulseTab = availablePulseTabs.some((t) => t.id === mobilePulseTab)
    ? mobilePulseTab
    : (availablePulseTabs[0]?.id ?? 'verdict');

  useHead({
    title: 'Nervy Noise — Independent Nigerian Digital Publication',
    description:
      'Curious, conversational, opinionated journalism and curated digital issues rooted in Nigeria and relevant everywhere.',
    path: '/',
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-7">
      {articles.length === 0 && issues.length === 0 && (
        <EchoReveal immediate distance={12}>
          <section
            aria-labelledby="clean-edition-heading"
            className="mb-6 sm:mb-10 p-6 sm:p-10 nn-glass-petrol rounded-xl text-[#F6F2EA] border-t-4 border-t-[#DC3322] overflow-hidden min-w-0"
          >
            <div className="max-w-3xl space-y-3 sm:space-y-4">
              <div className="inline-flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#C9A24B]">
                <span aria-hidden="true" className="inline-block w-4 h-[2px] rounded-full bg-[#C9A24B]" />
                <span>Independent Nigerian Digital Publication</span>
              </div>
              <h1
                id="clean-edition-heading"
                className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight leading-[1.08] text-[#F6F2EA] text-balance"
              >
                A clean newsroom, ready for its first edition.
              </h1>
              <p className="font-serif-body text-sm sm:text-lg text-[#F6F2EA]/88 leading-relaxed max-w-2xl">
                Essays, cultural criticism, reported city notebooks, and curated magazine issues will appear on this front page as they are published from the editorial desk.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link
                  to="/departments"
                  className="rounded-xl px-5 py-2.5 bg-[#F6F2EA] text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#C9A24B] shadow-sm transition-all active:scale-[0.98] min-h-[42px] inline-flex items-center"
                >
                  Explore Six Desks
                </Link>
                <Link
                  to="/submit"
                  className="rounded-xl px-5 py-2.5 border border-[#F6F2EA]/40 bg-[#F6F2EA]/10 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#F6F2EA] hover:bg-[#F6F2EA] hover:text-[#0C1F1E] transition-all active:scale-[0.98] min-h-[42px] inline-flex items-center"
                >
                  Pitch a Story
                </Link>
                <Link
                  to="/admin"
                  className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#C9A24B] hover:underline underline-offset-4 px-1 py-2"
                >
                  Editorial Desk →
                </Link>
              </div>
            </div>
          </section>
        </EchoReveal>
      )}

      {(continueReadingItem || savedShelfCount > 0 || articles.length > 1) && (
        <EchoReveal immediate distance={8}>
          <div
            className={`mb-4 sm:mb-6 nn-glass rounded-xl px-3.5 sm:px-5 py-2.5 sm:py-3 items-center justify-between gap-2.5 overflow-hidden min-w-0 ${
              continueReadingItem || savedShelfCount > 0 ? 'flex' : 'hidden sm:flex'
            }`}
          >
            {continueReadingItem ? (
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B] shrink-0 whitespace-nowrap">
                  Resume · {continueReadingItem.entry.percent}%
                </span>
                <Link
                  to={`/stories/${continueReadingItem.article.slug}?resume=1`}
                  className="font-display text-xs sm:text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#C9A24B] truncate"
                >
                  {continueReadingItem.article.title}
                </Link>
              </div>
            ) : (
              <div className="font-display text-xs font-semibold text-[#4E605D] dark:text-[#8FA6A2] truncate">
                Save dispatches or open an unexpected essay.
              </div>
            )}
            <div className="flex items-center gap-3 shrink-0">
              {continueReadingItem && (
                <>
                  <Link
                    to={`/stories/${continueReadingItem.article.slug}?resume=1`}
                    className="sm:hidden font-display text-[11px] font-bold uppercase tracking-[0.12em] editorial-link whitespace-nowrap"
                  >
                    Resume →
                  </Link>
                  <Link
                    to={`/stories/${continueReadingItem.article.slug}?resume=1`}
                    className="hidden sm:inline-flex font-display text-xs font-bold uppercase tracking-[0.12em] editorial-link whitespace-nowrap"
                  >
                    Resume Essay →
                  </Link>
                </>
              )}
              {savedShelfCount > 0 && (
                <Link
                  to="/stories?shelf=saved"
                  className="hidden sm:inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.12em] editorial-link whitespace-nowrap"
                >
                  <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  Sunday Shelf ({savedShelfCount})
                </Link>
              )}
              <RandomDispatchButton articles={articles} variant="subtle" label="Random Dispatch" />
            </div>
          </div>
        </EchoReveal>
      )}

      {/* 1. HERO: LEAD STORY (Compact Mobile First-Screen + Asymmetric Desktop Anchor) */}
      {leadArticle && (
        <EchoReveal immediate distance={12}>
        <section aria-labelledby="lead-story-heading" className="pb-6 sm:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-7 lg:gap-9 items-stretch">
            <div className="lg:col-span-7">
              <Link
                to={`/stories/${leadArticle.slug}`}
                className="block overflow-hidden rounded-xl border border-[#0C1F1E]/14 dark:border-[#E6EFEC]/14 bg-[#F6F2EA] dark:bg-[#102826] shadow-md aspect-[16/9] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[380px] lg:h-full"
              >
                <EditorialImage
                  src={leadArticle.heroImage}
                  alt={leadArticle.imageAlt || leadArticle.title}
                  width={1600}
                  height={900}
                  eager
                  className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                  fallbackLabel="Lead Story"
                />
              </Link>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between py-0.5 sm:py-1 min-w-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 pb-2.5 sm:pb-3.5 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 min-w-0">
                  <DepartmentLabel
                    department={deptBySlug[leadArticle.departmentSlug]}
                    slug={leadArticle.departmentSlug}
                    franchise={leadArticle.franchise}
                  />
                  <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] shrink-0">
                    <span aria-hidden="true" className="inline-block w-3.5 h-[2px] rounded-full bg-[#C9A24B]" />
                    Lead Story
                  </span>
                </div>

                <h1
                  id="lead-story-heading"
                  className="mt-3 sm:mt-4 font-display font-extrabold text-[1.65rem] sm:text-4xl lg:text-[2.6rem] leading-[1.08] tracking-[-0.025em] text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words"
                >
                  <Link
                    to={`/stories/${leadArticle.slug}`}
                    className="hover:text-[#DC3322] dark:hover:text-[#FF5A45] transition-colors"
                  >
                    {leadArticle.title}
                  </Link>
                </h1>

                <p className="mt-2 sm:mt-3.5 font-serif-body text-[15px] sm:text-lg text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed line-clamp-2 sm:line-clamp-3 lg:line-clamp-none break-words">
                  {leadArticle.deck}
                </p>
              </div>

              <div className="mt-3.5 sm:mt-5 pt-3 sm:pt-4 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 space-y-2.5 sm:space-y-3.5 min-w-0">
                <MetaLine
                  authorName={leadArticle.authorName}
                  authorSlug={leadArticle.authorSlug}
                  date={leadArticle.publishedAt}
                  readingTime={leadArticle.readingTimeMinutes}
                  issueNumber={leadArticle.issueNumber}
                />
                <Link
                  to={`/stories/${leadArticle.slug}`}
                  className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link"
                >
                  Read Full Essay <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
          {leadArticle.imageCredit && (
            <p className="hidden sm:block mt-2 font-display text-[11px] text-[#4E605D] dark:text-[#8FA6A2] break-words">
              Photograph: {leadArticle.imageCredit}
            </p>
          )}
        </section>
        </EchoReveal>
      )}

      {currentIssue && <EchoRule label="Curated Magazine Edition" />}

      {/* 2. CURRENT ISSUE FEATURE (Compact Thumbnail Lockup on Mobile, Full Cover on Desktop) */}
      {currentIssue && (
        <ScrollCard>
        <section
          aria-labelledby="current-issue-heading"
          className="my-6 sm:my-8 nn-glass-petrol rounded-xl text-[#F6F2EA] border-t-4 border-t-[#DC3322] p-4 sm:p-8 overflow-hidden min-w-0"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
            {/* Desktop full cover */}
            <div className="hidden lg:block lg:col-span-4 w-full">
              <Link
                to={`/issues/${currentIssue.number}`}
                className="block aspect-[3/4] overflow-hidden rounded-xl border border-[#F6F2EA]/25 bg-[#071716] shadow-lg"
              >
                <EditorialImage
                  src={currentIssue.coverImage}
                  alt={`Cover of Issue ${currentIssue.number}: ${currentIssue.title}`}
                  width={900}
                  height={1200}
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                  fallbackLabel={`Issue ${currentIssue.number}`}
                />
              </Link>
            </div>

            <div className="lg:col-span-8 space-y-4 sm:space-y-5 min-w-0">
              {/* Mobile/Tablet compact cover + header lockup */}
              <div className="flex lg:hidden items-start gap-3.5 sm:gap-4 min-w-0">
                <Link
                  to={`/issues/${currentIssue.number}`}
                  className="w-20 sm:w-28 shrink-0 aspect-[3/4] overflow-hidden rounded-xl border border-[#F6F2EA]/25 bg-[#071716] shadow-md"
                >
                  <EditorialImage
                    src={currentIssue.coverImage}
                    alt={`Cover of Issue ${currentIssue.number}: ${currentIssue.title}`}
                    width={900}
                    height={1200}
                    className="w-full h-full object-cover"
                    fallbackLabel={`Issue ${currentIssue.number}`}
                  />
                </Link>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <span className="inline-block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#C9A24B]">
                    {currentIssue.isInaugural
                      ? 'Inaugural Issue'
                      : `Issue ${String(currentIssue.number).padStart(2, '0')}`}
                  </span>
                  <h2
                    id="current-issue-heading-mobile"
                    className="font-display font-extrabold text-xl sm:text-3xl tracking-tight text-[#F6F2EA] leading-tight break-words"
                  >
                    <Link
                      to={`/issues/${currentIssue.number}`}
                      className="hover:text-[#C9A24B] transition-colors"
                    >
                      {currentIssue.title}
                    </Link>
                  </h2>
                  <p className="font-serif-body italic text-sm sm:text-base text-[#C9A24B] leading-snug break-words">
                    {currentIssue.theme}
                  </p>
                </div>
              </div>

              {/* Desktop header */}
              <div className="hidden lg:flex flex-wrap items-center justify-between gap-3">
                <PublicationStamp issueNumber={currentIssue.number} surface="petrol" />
                <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#C9A24B]">
                  {currentIssue.isInaugural
                    ? 'Inaugural Issue'
                    : `Issue ${String(currentIssue.number).padStart(2, '0')}`}
                </span>
              </div>

              <div className="hidden lg:block">
                <h2
                  id="current-issue-heading"
                  className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#F6F2EA] text-balance"
                >
                  <Link
                    to={`/issues/${currentIssue.number}`}
                    className="hover:text-[#C9A24B] transition-colors"
                  >
                    {currentIssue.title}
                  </Link>
                </h2>
                <p className="mt-1.5 font-serif-body italic text-lg text-[#C9A24B]">
                  {currentIssue.theme}
                </p>
              </div>

              <p className="font-serif-body text-sm sm:text-base text-[#F6F2EA]/90 leading-relaxed max-w-2xl line-clamp-2 sm:line-clamp-none break-words">
                {currentIssue.description}
              </p>

              {currentIssue.tableOfContents && currentIssue.tableOfContents.length > 0 && (
                <div className="pt-3 border-t border-[#F6F2EA]/20 min-w-0">
                  {/* Mobile collapsible TOC button */}
                  <button
                    type="button"
                    onClick={() => setIssueTocOpen((prev) => !prev)}
                    aria-expanded={issueTocOpen}
                    className="md:hidden w-full flex items-center justify-between gap-2 py-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#C9A24B] min-h-[40px]"
                  >
                    <span className="truncate">
                      {issueTocOpen ? 'Hide' : 'See'} Contents ({currentIssue.tableOfContents.slice(0, 6).length})
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        issueTocOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <h3 className="hidden md:block font-display text-xs font-bold uppercase tracking-[0.14em] text-[#8FA6A2] mb-3">
                    Inside This Edition
                  </h3>
                  <ul
                    className={`${
                      issueTocOpen ? 'grid' : 'hidden'
                    } md:grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pt-2 md:pt-0 text-xs font-display font-medium text-[#F6F2EA]`}
                  >
                    {currentIssue.tableOfContents.slice(0, 6).map((item, idx) => (
                      <li key={idx} className="leading-snug min-w-0 break-words">
                        <Link
                          to={resolveTocTarget(item, idx)}
                          className="hover:text-[#C9A24B] hover:underline underline-offset-4 transition-colors break-words"
                        >
                          {item}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-1 sm:pt-2 space-y-2 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:gap-3 min-w-0">
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 sm:gap-3 min-w-0">
                  <Link
                    to={`/issues/${currentIssue.number}/read`}
                    className="text-center rounded-xl px-3 sm:px-5 py-2.5 sm:py-3 bg-[#F6F2EA] text-[#0C1F1E] font-display text-[11px] sm:text-xs font-bold uppercase tracking-[0.11em] hover:bg-[#C9A24B] hover:text-[#0C1F1E] shadow-sm transition-all active:scale-[0.98] min-h-[42px] inline-flex items-center justify-center"
                  >
                    Digital Reader
                  </Link>
                  <IssuePdfButton
                    issue={currentIssue}
                    label="PDF Edition"
                    loadingLabel="Preparing PDF..."
                    className="rounded-xl inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 border border-[#F6F2EA]/45 bg-[#F6F2EA]/10 backdrop-blur-sm font-display text-[11px] sm:text-xs font-bold uppercase tracking-[0.11em] text-[#F6F2EA] hover:bg-[#F6F2EA] hover:text-[#0C1F1E] transition-all active:scale-[0.98] min-h-[42px] disabled:opacity-60"
                  />
                </div>
                <Link
                  to="/issues"
                  className="inline-block px-0 sm:px-3 py-1 sm:py-3 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#C9A24B] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Full Archive →
                </Link>
              </div>
            </div>
          </div>
        </section>
        </ScrollCard>
      )}

      {/* 3. LATEST STORIES (Moods/Places above Mobile Tabbed Latest / Circulation + Compact Desktop Grid) */}
      <section aria-labelledby="latest-stories-heading" className="py-5 sm:py-7">
        <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#0C1F1E] dark:border-[#E6EFEC]/35">
          <h2
            id="latest-stories-heading"
            className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC]"
          >
            Latest Dispatches
          </h2>
          <Link
            to="/stories"
            className="font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link whitespace-nowrap"
          >
            All Stories →
          </Link>
        </div>

        {articles.length === 0 ? (
          <div className="mt-5">
            <EditorialEmptyState
              compact
              mark="n"
              eyebrow="Dispatches"
              title="No dispatches published yet."
              description="Once stories are published, they will appear here sorted by latest arrivals, reading moods, and city datelines."
              actionTo="/submit?tab=pitch"
              actionLabel="Submit a Pitch"
            />
          </div>
        ) : (
          <>
            {/* Mobile (< md): Unified Mood | Place Tabbed Strip ABOVE Latest Dispatches */}
            <div className="md:hidden mt-3.5 pb-3.5 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                {cities.length > 0 ? (
                  <div
                    role="tablist"
                    aria-label="Browse by Reading Mood or Dispatches by Place"
                    className="inline-grid grid-cols-2 gap-1 p-1 nn-glass rounded-xl"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mobileBrowseTab === 'mood'}
                      onClick={() => setMobileBrowseTab('mood')}
                      className={`relative rounded-lg px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] transition-colors whitespace-nowrap min-h-[36px] ${
                        mobileBrowseTab === 'mood'
                          ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                          : 'text-[#4E605D] dark:text-[#8FA6A2]'
                      }`}
                    >
                      {mobileBrowseTab === 'mood' && (
                        <motion.span
                          layoutId="home-browse-tab"
                          transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-lg bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                        />
                      )}
                      <span className="relative z-10">Moods</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mobileBrowseTab === 'place'}
                      onClick={() => setMobileBrowseTab('place')}
                      className={`relative rounded-lg px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] transition-colors whitespace-nowrap min-h-[36px] ${
                        mobileBrowseTab === 'place'
                          ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                          : 'text-[#4E605D] dark:text-[#8FA6A2]'
                      }`}
                    >
                      {mobileBrowseTab === 'place' && (
                        <motion.span
                          layoutId="home-browse-tab"
                          transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-lg bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                        />
                      )}
                      <span className="relative z-10">Places</span>
                    </button>
                  </div>
                ) : (
                  <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                    Reading Moods
                  </span>
                )}
                <Link
                  to="/stories"
                  className="font-display text-[11px] font-bold uppercase tracking-[0.12em] editorial-link whitespace-nowrap"
                >
                  Browse All →
                </Link>
              </div>

              <div className="flex flex-nowrap overflow-x-auto no-scrollbar snap-x gap-2 -mx-4 px-4 pb-0.5">
                {(mobileBrowseTab === 'place' && cities.length > 0 ? cities : EDITORIAL_MOODS).map((item) => (
                  <Link
                    key={item}
                    to={
                      mobileBrowseTab === 'place' && cities.length > 0
                        ? `/stories?city=${encodeURIComponent(item)}`
                        : `/stories?mood=${encodeURIComponent(item)}`
                    }
                    className="nn-glass nn-card-interactive rounded-xl px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] whitespace-nowrap shrink-0 snap-start min-h-[36px] inline-flex items-center"
                  >
                    {item}
                  </Link>
                ))}
              </div>
            </div>

            {/* Tablet & Desktop: Browse by Reading Mood & Single-Line Dispatches by Place ABOVE Latest Dispatches */}
            <div className="hidden md:grid mt-4 pb-4 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 grid-cols-12 gap-5 items-center">
              <div className={cities.length > 0 ? 'col-span-6 lg:col-span-7 min-w-0' : 'col-span-12 min-w-0'}>
                <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-2">
                  Browse by Reading Mood
                </h3>
                <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-0.5">
                  {EDITORIAL_MOODS.map((mood) => (
                    <Link
                      key={mood}
                      to={`/stories?mood=${encodeURIComponent(mood)}`}
                      className="nn-glass nn-card-interactive rounded-xl px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] whitespace-nowrap shrink-0"
                    >
                      {mood}
                    </Link>
                  ))}
                </div>
              </div>

              {cities.length > 0 && (
                <div className="col-span-6 lg:col-span-5 border-l border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 pl-5 min-w-0">
                  <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-2">
                    Dispatches by Place
                  </h3>
                  <div className="flex flex-nowrap items-center overflow-x-auto no-scrollbar gap-2 pb-0.5">
                    {cities.map((city) => (
                      <Link
                        key={city}
                        to={`/stories?city=${encodeURIComponent(city)}`}
                        className="nn-glass nn-card-interactive rounded-xl px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] whitespace-nowrap shrink-0"
                      >
                        {city}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile (< md): Switcher between Latest Swipe Deck & In Circulation (2 stories + Read More) */}
            <div className="md:hidden mt-4 space-y-3.5">
              {compactList.length > 0 && (
                <div
                  role="tablist"
                  aria-label="Latest dispatches or stories in circulation"
                  className="grid grid-cols-2 gap-1 p-1 nn-glass rounded-xl"
                >
                  {(
                    [
                      { id: 'latest', label: 'Latest' },
                      { id: 'circulation', label: 'In Circulation' },
                    ] as const
                  ).map((tab) => {
                    const active = mobileStoriesTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMobileStoriesTab(tab.id)}
                        className={`relative rounded-lg py-2 px-2 font-display text-[11px] font-bold uppercase tracking-[0.12em] min-h-[38px] transition-colors ${
                          active
                            ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                            : 'text-[#4E605D] dark:text-[#8FA6A2]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="home-stories-tab"
                            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-lg bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {mobileStoriesTab === 'latest' || compactList.length === 0 ? (
                <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 -mx-4 px-4 pb-1">
                  {(secondaryArticles.length > 0 ? secondaryArticles : articles).slice(0, 4).map((article) => (
                    <div
                      key={article.id}
                      className="w-[82vw] max-w-[310px] snap-start shrink-0"
                    >
                      <StoryCard
                        article={{ ...article, isDemo: false }}
                        department={deptBySlug[article.departmentSlug]}
                        variant="feature"
                        compactTablet
                        savedProgress={savedProgressMap[article.slug]?.percent}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    {compactList.slice(0, 2).map((article) => (
                      <StoryCard
                        key={article.id}
                        article={{ ...article, isDemo: false }}
                        department={deptBySlug[article.departmentSlug]}
                        variant="list"
                        compactOnMobile
                        savedProgress={savedProgressMap[article.slug]?.percent}
                      />
                    ))}
                  </div>
                  <Link
                    to="/stories"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98]"
                  >
                    <span>Read More</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>

            {/* Tablet & Desktop: 2-Column Compact Latest Row + In Circulation (2 stories + Read More) */}
            {featurePair.length > 0 && (
              <div className="hidden md:grid mt-5 grid-cols-12 gap-5 lg:gap-8 items-start">
                <EchoStagger
                  groupReveal
                  className={`grid gap-3.5 lg:gap-4 ${
                    compactList.length > 0
                      ? 'md:col-span-7 md:grid-cols-1 lg:grid-cols-2'
                      : 'md:col-span-12 md:grid-cols-2 lg:grid-cols-4'
                  }`}
                >
                  {featurePair.map((article) => (
                    <EchoItem key={article.id}>
                      <StoryCard
                        article={{ ...article, isDemo: false }}
                        department={deptBySlug[article.departmentSlug]}
                        variant="feature"
                        compactTablet
                        savedProgress={savedProgressMap[article.slug]?.percent}
                      />
                    </EchoItem>
                  ))}
                </EchoStagger>

                {compactList.length > 0 && (
                  <EchoStagger className="md:col-span-5 md:border-l md:border-[#0C1F1E]/18 md:dark:border-[#E6EFEC]/18 md:pl-5 lg:pl-7">
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] pb-1">
                      In Circulation
                    </h3>
                    <div>
                      {compactList.slice(0, 2).map((article) => (
                        <EchoItem key={article.id}>
                          <StoryCard
                            article={{ ...article, isDemo: false }}
                            department={deptBySlug[article.departmentSlug]}
                            variant="list"
                            compactOnMobile
                            savedProgress={savedProgressMap[article.slug]?.percent}
                          />
                        </EchoItem>
                      ))}
                    </div>
                    <div className="pt-3">
                      <Link
                        to="/stories"
                        className="inline-flex items-center gap-2 rounded-xl px-4 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98]"
                      >
                        <span>Read More</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </EchoStagger>
                )}
              </div>
            )}
          </>
        )}
      </section>

      <EchoRule label="Six Permanent Desks" />

      {/* 4. SIX DEPARTMENT SHOWCASES (Collapsed Trigger on Mobile, Compact 3x2 Tiles on Tablet & Desktop) */}
      <section aria-labelledby="departments-heading" className="py-4 sm:py-6">
        <div className="hidden md:flex flex-row items-baseline justify-between gap-4 mb-4">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 min-w-0">
            <h2
              id="departments-heading"
              className="font-display font-extrabold text-2xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              The Editorial Desks
            </h2>
            <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2]">
              Six permanent rooms covering culture, infrastructure, sport, criticism, and interior life.
            </p>
          </div>
          <Link
            to="/departments"
            className="font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link whitespace-nowrap shrink-0"
          >
            Explore All Desks →
          </Link>
        </div>

        {/* Mobile Collapsed Accordion for Desks */}
        <ScrollCard className="md:hidden">
        <div className="nn-glass rounded-xl p-2 overflow-hidden min-w-0">
          <button
            type="button"
            onClick={() => setMobileDesksOpen((prev) => !prev)}
            aria-expanded={mobileDesksOpen}
            aria-controls="mobile-desks-panel"
            className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left min-h-[48px] transition-colors hover:bg-[#07524C]/8 dark:hover:bg-[#C9A24B]/10 min-w-0"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-extrabold text-xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  The Editorial Desks
                </h2>
                <span className="rounded-md px-1.5 py-0.5 bg-[#C9A24B] font-mono-tabular text-[11px] font-bold text-[#0C1F1E] shrink-0">
                  0{departments.length}
                </span>
              </div>
              <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] mt-0.5 break-words">
                {mobileDesksOpen
                  ? 'Tap any desk to open its room'
                  : 'Tap to browse all six editorial rooms'}
              </p>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-[#07524C] dark:text-[#C9A24B] shrink-0 transition-transform duration-200 ${
                mobileDesksOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence initial={false}>
            {mobileDesksOpen && (
              <motion.div
                id="mobile-desks-panel"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                className="overflow-hidden"
              >
                <div className="pt-1 pb-1.5 space-y-1">
                  {departments.map((dept, index) => (
                    <Link
                      key={dept.slug}
                      to={`/${dept.slug}`}
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 min-h-[48px] hover:bg-[#07524C]/8 dark:hover:bg-[#C9A24B]/10 transition-colors group min-w-0"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                          <span className="font-mono-tabular text-[11px] font-semibold text-[#4E605D] dark:text-[#8FA6A2] shrink-0">
                            0{index + 1}
                          </span>
                          <span className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#C9A24B] break-words">
                            {dept.name}
                          </span>
                          {dept.franchise && (
                            <span className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B] break-words">
                              · {dept.franchise}
                            </span>
                          )}
                        </div>
                        <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] line-clamp-2 break-words mt-0.5">
                          {dept.tagline}
                        </p>
                      </div>
                      <ArrowRight
                        className="w-4 h-4 text-[#4E605D] dark:text-[#8FA6A2] group-hover:text-[#07524C] dark:group-hover:text-[#C9A24B] shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                  <div className="px-3 pt-1.5">
                    <Link
                      to="/departments"
                      className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link py-1.5"
                    >
                      Explore All Desks →
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </ScrollCard>

        {/* Tablet & Desktop 3x2 Mini Desk Tiles */}
        <EchoStagger className="hidden md:grid md:grid-cols-3 md:gap-3 lg:gap-3.5">
          {departments.map((dept, index) => (
            <EchoItem key={dept.slug} className="min-w-0">
              <Link
                to={`/${dept.slug}`}
                className="group nn-glass nn-card-interactive rounded-xl p-3 lg:p-3.5 flex items-center justify-between gap-3 hover:border-[#07524C]/60 dark:hover:border-[#C9A24B]/60 overflow-hidden min-w-0 h-full"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-tabular text-[11px] font-semibold text-[#4E605D] dark:text-[#8FA6A2] shrink-0">
                      0{index + 1}
                    </span>
                    {dept.franchise && (
                      <span className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B] truncate">
                        · {dept.franchise}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 font-display text-[15px] lg:text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#C9A24B] transition-colors truncate">
                    {dept.name}
                  </h3>
                  <p className="mt-0.5 font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] line-clamp-1">
                    {dept.tagline}
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[#4E605D] dark:text-[#8FA6A2] group-hover:text-[#07524C] dark:group-hover:text-[#C9A24B] shrink-0 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </EchoItem>
          ))}
        </EchoStagger>
      </section>

      {/* 5. THE VERDICT + THE RANKINGS + READER PULSE (Only shown when reviews, rankings, or polls exist) */}
      {hasVerdictOrPulse && (
        <section aria-labelledby="verdict-rankings-heading" className="py-6 sm:py-8">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#0C1F1E] dark:border-[#E6EFEC]/35">
            <h2
              id="verdict-rankings-heading"
              className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              The Verdict &amp; The Rankings
            </h2>
            <Link
              to="/the-verdict"
              className="font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link whitespace-nowrap"
            >
              All Reviews →
            </Link>
          </div>

          {/* Mobile segmented tabs (< md) for Verdict / Rankings / Poll */}
          <div className="mt-5 md:hidden space-y-5">
            {availablePulseTabs.length > 1 && (
              <div
                role="tablist"
                aria-label="Verdict, Rankings, and Reader Poll"
                className="grid gap-1 p-1 nn-glass rounded-xl"
                style={{ gridTemplateColumns: `repeat(${availablePulseTabs.length}, minmax(0, 1fr))` }}
              >
                {availablePulseTabs.map((tab) => {
                  const active = activePulseTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMobilePulseTab(tab.id)}
                      className={`relative rounded-lg py-2.5 px-1.5 sm:px-3 font-display text-[11px] sm:text-xs font-bold uppercase tracking-wider min-h-[42px] leading-tight transition-colors ${
                        active
                          ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                          : 'text-[#4E605D] dark:text-[#8FA6A2]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="home-pulse-tab"
                          transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-lg bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <AnimatePresence mode="wait">
              <TabPanelTransition tabKey={activePulseTab}>
                {activePulseTab === 'verdict' && reviews.length > 0 && (
                  <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 -mx-4 px-4 pb-1">
                    {reviews.slice(0, 2).map((review) => (
                      <div key={review.id} className="w-[84vw] max-w-[330px] shrink-0 snap-start">
                        <VerdictScoreCard review={review} scrollReveal />
                      </div>
                    ))}
                  </div>
                )}
                {activePulseTab === 'rankings' && primaryRanking && (
                  <RankingListCard
                    ranking={{ ...primaryRanking, isDemo: false }}
                    previousRankings={previousRankings}
                    archiveLinkTo="/series/the-rankings"
                  />
                )}
                {activePulseTab === 'poll' && activePoll && (
                  <PollWidget
                    poll={{ ...activePoll, isDemo: false }}
                    previousPolls={previousPolls}
                    archiveLinkTo="/mailroom#poll"
                    onVoted={updateLocalPoll}
                  />
                )}
              </TabPanelTransition>
            </AnimatePresence>
          </div>

          {/* Tablet & Desktop: Verdict Reviews row + Aligned Reader Pulse & Ranking row */}
          <div className="hidden md:block mt-6 space-y-6">
            {reviews.length > 0 && (
              <div className="grid grid-cols-2 gap-5 lg:gap-6 items-stretch">
                {reviews.slice(0, 2).map((review) => (
                  <VerdictScoreCard key={review.id} review={review} scrollReveal />
                ))}
              </div>
            )}

            {(activePoll || primaryRanking) && (
              <div className="grid grid-cols-12 gap-6 lg:gap-8 items-stretch">
                {activePoll && (
                  <div className={primaryRanking ? 'col-span-6 lg:col-span-7 flex' : 'col-span-12 flex'}>
                    <PollWidget
                      poll={{ ...activePoll, isDemo: false }}
                      previousPolls={previousPolls}
                      archiveLinkTo="/mailroom#poll"
                      onVoted={updateLocalPoll}
                      fullHeight
                    />
                  </div>
                )}

                {primaryRanking && (
                  <div className={activePoll ? 'col-span-6 lg:col-span-5 flex' : 'col-span-12 flex'}>
                    <RankingListCard
                      ranking={{ ...primaryRanking, isDemo: false }}
                      previousRankings={previousRankings}
                      archiveLinkTo="/series/the-rankings"
                      compactTablet
                      fullHeight
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 6. THE REFLECTION & READER DILEMMA SPOTLIGHT (Only shown when reflection essay or dilemma exists) */}
      {(reflectionArticle || leadDilemma) && (
        <section
          aria-labelledby="reflection-heading"
          className="my-6 sm:my-8 border-y border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 py-6 sm:py-9"
        >
          {/* Mobile switcher (< md) */}
          <EchoReveal className="md:hidden">
          <div className="space-y-5 min-w-0">
            {reflectionArticle && leadDilemma && (
              <div
                role="tablist"
                aria-label="Reflection Essay or Reader Dilemma"
                className="grid grid-cols-2 gap-1 p-1 nn-glass rounded-xl"
              >
                {(
                  [
                    { id: 'essay', label: 'The Reflection' },
                    { id: 'dilemma', label: 'Reader Dilemma' },
                  ] as const
                ).map((tab) => {
                  const active = mobileReflectionTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMobileReflectionTab(tab.id)}
                      className={`relative rounded-lg py-2.5 px-2 sm:px-3 font-display text-[11px] sm:text-xs font-bold uppercase tracking-wider min-h-[42px] leading-tight transition-colors ${
                        active
                          ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                          : 'text-[#4E605D] dark:text-[#8FA6A2]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="home-reflection-tab"
                          transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-lg bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <AnimatePresence mode="wait">
              <TabPanelTransition tabKey={reflectionArticle && leadDilemma ? mobileReflectionTab : reflectionArticle ? 'essay' : 'dilemma'}>
                {(mobileReflectionTab === 'essay' || !leadDilemma) && reflectionArticle && (
                  <div className="space-y-3.5 min-w-0">
                    <div className="inline-flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                      <span aria-hidden="true" className="inline-block w-4 h-[2px] rounded-full bg-[#C9A24B]" />
                      <span>The Reflection · Personal Essay</span>
                    </div>
                    <h2
                      id="reflection-heading-mobile"
                      className="font-display font-extrabold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words"
                    >
                      <Link
                        to={`/stories/${reflectionArticle.slug}`}
                        className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                      >
                        {reflectionArticle.title}
                      </Link>
                    </h2>
                    <p className="font-serif-body text-sm sm:text-base text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                      {reflectionArticle.deck}
                    </p>
                    <MetaLine
                      authorName={reflectionArticle.authorName}
                      authorSlug={reflectionArticle.authorSlug}
                      readingTime={reflectionArticle.readingTimeMinutes}
                    />
                  </div>
                )}
                {(mobileReflectionTab === 'dilemma' || !reflectionArticle) && leadDilemma && (
                  <div className="space-y-3.5 min-w-0">
                    <div className="inline-flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] break-words">
                      <span aria-hidden="true" className="inline-block w-4 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
                      <span>Reader Dilemma · {leadDilemma.submittedByLabel}</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                      {leadDilemma.title}
                    </h3>
                    <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed line-clamp-3 break-words">
                      {leadDilemma.question}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-4">
                      <Link
                        to="/the-reflection"
                        className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#C9A24B]"
                      >
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        Read Advice &amp; Replies
                      </Link>
                      <Link
                        to="/submit?tab=dilemma"
                        className="font-display text-xs font-bold uppercase tracking-[0.12em] editorial-link"
                      >
                        Submit Your Dilemma →
                      </Link>
                    </div>
                  </div>
                )}
              </TabPanelTransition>
            </AnimatePresence>
          </div>
          </EchoReveal>

          {/* Tablet & Desktop side-by-side layout */}
          <EchoReveal className="hidden md:block">
          <div className="grid grid-cols-12 gap-6 lg:gap-10 items-start">
            {reflectionArticle && (
              <div className={`${leadDilemma ? 'col-span-6' : 'col-span-12'} space-y-4 min-w-0`}>
                <div className="inline-flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                  <span aria-hidden="true" className="inline-block w-4 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
                  <span>The Reflection · Personal Essay</span>
                </div>
                <h2
                  id="reflection-heading"
                  className="font-display font-extrabold text-2xl lg:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words"
                >
                  <Link
                    to={`/stories/${reflectionArticle.slug}`}
                    className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                  >
                    {reflectionArticle.title}
                  </Link>
                </h2>
                <p className="font-serif-body text-base text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                  {reflectionArticle.deck}
                </p>
                <MetaLine
                  authorName={reflectionArticle.authorName}
                  authorSlug={reflectionArticle.authorSlug}
                  readingTime={reflectionArticle.readingTimeMinutes}
                />
              </div>
            )}

            {leadDilemma && (
              <div
                className={`${
                  reflectionArticle
                    ? 'col-span-6 border-l border-[#C9D5D1] dark:border-[#1F3B38] pl-6 lg:pl-10'
                    : 'col-span-12'
                } min-w-0`}
              >
                <div className="inline-flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] break-words">
                  <span aria-hidden="true" className="inline-block w-4 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
                  <span>Reader Dilemma · {leadDilemma.submittedByLabel}</span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  {leadDilemma.title}
                </h3>
                <p className="mt-3 font-serif-body text-base text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed line-clamp-3 break-words">
                  {leadDilemma.question}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <Link
                    to="/the-reflection"
                    className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#C9A24B]"
                  >
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    Read Advice &amp; Replies
                  </Link>
                  <Link
                    to="/submit?tab=dilemma"
                    className="font-display text-xs font-bold uppercase tracking-[0.12em] editorial-link"
                  >
                    Submit Your Dilemma →
                  </Link>
                </div>
              </div>
            )}
          </div>
          </EchoReveal>
        </section>
      )}

      {/* 7. PROMINENT SUNDAY DISPATCH & CHANNELS + CONTRIBUTOR SPOTLIGHT */}
      <EchoReveal>
        <section
          aria-labelledby="newsletter-heading"
          className="py-5 sm:py-7"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            <div
              className={`${
                spotlightContributor ? 'md:col-span-7' : 'md:col-span-12'
              } nn-glass rounded-xl border-t-4 border-t-[#C9A24B] p-5 sm:p-6 shadow-md flex flex-col justify-between gap-4 overflow-hidden min-w-0`}
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#07524C] dark:text-[#C9A24B]">
                    <span aria-hidden="true" className="inline-block w-4 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
                    <span>The Sunday Dispatch</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-display font-bold uppercase tracking-[0.12em]">
                    <Link to="/dispatch" className="editorial-link whitespace-nowrap">
                      Dispatch Options →
                    </Link>
                    {settings.whatsappChannelUrl && (
                      <a
                        href={settings.whatsappChannelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors whitespace-nowrap"
                      >
                        WhatsApp Channel →
                      </a>
                    )}
                  </div>
                </div>
                <h2
                  id="newsletter-heading"
                  className="font-display font-extrabold text-xl sm:text-2xl lg:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words leading-tight"
                >
                  Read the Sunday dispatch before the week gets noisy.
                </h2>
                <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed max-w-xl break-words">
                  Weekly essays, Verdict scores, and new digital issues delivered straight to your
                  inbox—never algorithmic clutter.
                </p>
              </div>
              <NewsletterForm compact showCadenceSelector />
            </div>

            {spotlightContributor && (
              <div className="md:col-span-5 nn-glass rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                    <span aria-hidden="true" className="inline-block w-4 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
                    <span>Contributor Spotlight</span>
                  </span>
                  <h2
                    id="spotlight-heading"
                    className="mt-2 font-display text-xl sm:text-2xl font-extrabold text-[#0C1F1E] dark:text-[#E6EFEC] break-words"
                  >
                    <Link
                      to={`/contributors/${spotlightContributor.slug}`}
                      className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                    >
                      {spotlightContributor.name}
                    </Link>
                  </h2>
                  <p className="font-display text-[11px] font-semibold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] mt-0.5 break-words">
                    {spotlightContributor.roleTitle}
                  </p>
                  <p className="mt-2.5 font-serif-body text-sm text-[#0C1F1E]/85 dark:text-[#E6EFEC]/85 leading-relaxed line-clamp-3 break-words">
                    {spotlightContributor.bio}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <Link
                    to={`/contributors/${spotlightContributor.slug}`}
                    className="rounded-xl px-4 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98]"
                  >
                    View Profile
                  </Link>
                  <Link
                    to="/submit?tab=contributor"
                    className="nn-glass nn-card-interactive rounded-xl px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B]"
                  >
                    Pitch Us
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </EchoReveal>
    </div>
  );
}
