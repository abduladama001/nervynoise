import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Bookmark, ChevronDown, Download, MessageSquare } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  getAllSavedReadingProgress,
  getSavedShelfSlugs,
  READING_PROGRESS_EVENT,
} from '../services/editorialService';
import { EDITORIAL_MOODS } from '../types/editorial';
import { RandomDispatchButton } from '../components/ArticleHumanFeatures';
import { EchoRule, PublicationStamp, StackedWordmark } from '../components/BrandMarks';
import {
  EDITORIAL_EASE,
  EchoItem,
  EchoReveal,
  EchoStagger,
  ScrollCard,
  TabPanelTransition,
} from '../components/EditorialMotion';
import {
  DemoColophonStrip,
  DepartmentLabel,
  EditorialImage,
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
  const featurePair = secondaryArticles.slice(0, 4);
  const compactList = secondaryArticles.slice(4, 8);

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

  const hasDemoContent = Boolean(
    leadArticle?.isDemo || currentIssue?.isDemo || leadDilemma?.isDemo
  );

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

  useHead({
    title: 'Nervy Noise — Independent Nigerian Digital Publication',
    description:
      'Curious, conversational, opinionated journalism and curated digital issues rooted in Nigeria and relevant everywhere.',
    path: '/',
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-10">
      <DemoColophonStrip hasDemoContent={hasDemoContent} />

      {(continueReadingItem || savedShelfCount > 0 || articles.length > 1) && (
        <EchoReveal immediate distance={8}>
          <div className="mb-5 sm:mb-8 nn-glass rounded-xl px-3.5 sm:px-5 py-2.5 sm:py-3.5 flex items-center justify-between gap-2.5 overflow-hidden min-w-0">
            {continueReadingItem ? (
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#FFC45B] shrink-0 whitespace-nowrap">
                  Resume · {continueReadingItem.entry.percent}%
                </span>
                <Link
                  to={`/stories/${continueReadingItem.article.slug}?resume=1`}
                  className="font-display text-xs sm:text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#FFC45B] truncate"
                >
                  {continueReadingItem.article.title}
                </Link>
              </div>
            ) : (
              <div className="font-display text-xs font-semibold text-[#465653] dark:text-[#9CB2AC] truncate">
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
        <section aria-labelledby="lead-story-heading" className="pb-8 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7">
              <Link
                to={`/stories/${leadArticle.slug}`}
                className="block overflow-hidden rounded-xl border border-[#0C1F1E]/14 dark:border-[#E6EFEC]/14 bg-[#F6F2EA] dark:bg-[#102826] shadow-md aspect-[16/10] lg:aspect-auto lg:min-h-[420px] lg:h-full"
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
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 pb-3 sm:pb-4 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 min-w-0">
                  <DepartmentLabel
                    department={deptBySlug[leadArticle.departmentSlug]}
                    slug={leadArticle.departmentSlug}
                    franchise={leadArticle.franchise}
                  />
                  <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] shrink-0">
                    Lead Story
                  </span>
                </div>

                <h1
                  id="lead-story-heading"
                  className="mt-3.5 sm:mt-5 font-display font-extrabold text-[1.7rem] sm:text-4xl lg:text-[2.75rem] leading-[1.08] tracking-[-0.025em] text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words"
                >
                  <Link
                    to={`/stories/${leadArticle.slug}`}
                    className="hover:text-[#DC3322] dark:hover:text-[#FF5A45] transition-colors"
                  >
                    {leadArticle.title}
                  </Link>
                </h1>

                <p className="mt-2.5 sm:mt-4 font-serif-body text-[15px] sm:text-lg text-[#465653] dark:text-[#9CB2AC] leading-relaxed line-clamp-3 sm:line-clamp-none break-words">
                  {leadArticle.deck}
                </p>
              </div>

              <div className="mt-4 sm:mt-6 pt-3.5 sm:pt-5 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 space-y-3 sm:space-y-4 min-w-0">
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
            <p className="mt-2 font-display text-[11px] text-[#465653] dark:text-[#9CB2AC] break-words">
              Photograph: {leadArticle.imageCredit}
            </p>
          )}
        </section>
        </EchoReveal>
      )}

      <EchoRule label="Curated Magazine Edition" />

      {/* 2. CURRENT ISSUE FEATURE (Compact Thumbnail Lockup on Mobile, Full Cover on Desktop) */}
      {currentIssue && (
        <ScrollCard>
        <section
          aria-labelledby="current-issue-heading"
          className="my-8 sm:my-10 nn-glass-petrol rounded-xl text-[#F6F2EA] border-t-4 border-t-[#DC3322] p-4 sm:p-10 overflow-hidden min-w-0"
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
                  <span className="inline-block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFC45B]">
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
                      className="hover:text-[#FFC45B] transition-colors"
                    >
                      {currentIssue.title}
                    </Link>
                  </h2>
                  <p className="font-serif-body italic text-sm sm:text-base text-[#FFC45B] leading-snug break-words">
                    {currentIssue.theme}
                  </p>
                </div>
              </div>

              {/* Desktop header */}
              <div className="hidden lg:flex flex-wrap items-center justify-between gap-3">
                <PublicationStamp issueNumber={currentIssue.number} surface="petrol" />
                <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#FFC45B]">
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
                    className="hover:text-[#FFC45B] transition-colors"
                  >
                    {currentIssue.title}
                  </Link>
                </h2>
                <p className="mt-1.5 font-serif-body italic text-lg text-[#FFC45B]">
                  {currentIssue.theme}
                </p>
              </div>

              <p className="font-serif-body text-sm sm:text-base text-[#F6F2EA]/90 leading-relaxed max-w-2xl line-clamp-3 sm:line-clamp-none break-words">
                {currentIssue.description}
              </p>

              {currentIssue.tableOfContents && currentIssue.tableOfContents.length > 0 && (
                <div className="pt-3 border-t border-[#F6F2EA]/20 min-w-0">
                  {/* Mobile collapsible TOC button */}
                  <button
                    type="button"
                    onClick={() => setIssueTocOpen((prev) => !prev)}
                    aria-expanded={issueTocOpen}
                    className="md:hidden w-full flex items-center justify-between gap-2 py-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#FFC45B] min-h-[40px]"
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

                  <h3 className="hidden md:block font-display text-xs font-bold uppercase tracking-[0.14em] text-[#9CB2AC] mb-3">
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
                          className="hover:text-[#FFC45B] hover:underline underline-offset-4 transition-colors break-words"
                        >
                          {item}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-1 sm:pt-2 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 min-w-0">
                <Link
                  to={`/issues/${currentIssue.number}/read`}
                  className="w-full sm:w-auto text-center rounded-xl px-5 py-3 bg-[#F6F2EA] text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#FFC45B] hover:text-[#0C1F1E] shadow-sm transition-all active:scale-[0.98] min-h-[44px] inline-flex items-center justify-center"
                >
                  Open Digital Reader
                </Link>
                <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 sm:gap-2.5 min-w-0">
                  <a
                    href={currentIssue.pdfUrl || `/api/issues/${currentIssue.number}/pdf`}
                    download={currentIssue.pdfFileName || `nervy-noise-issue-${currentIssue.number}.pdf`}
                    className="rounded-xl inline-flex items-center justify-center gap-2 px-3.5 sm:px-5 py-3 border border-[#F6F2EA]/45 bg-[#F6F2EA]/10 backdrop-blur-sm font-display text-xs font-bold uppercase tracking-[0.12em] text-[#F6F2EA] hover:bg-[#F6F2EA] hover:text-[#0C1F1E] transition-all active:scale-[0.98] min-h-[44px]"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Download PDF
                  </a>
                  <Link
                    to="/issues"
                    className="px-2 sm:px-3 py-3 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#FFC45B] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    Full Archive →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
        </ScrollCard>
      )}

      {/* 3. LATEST STORIES (Shorter & Wider Horizontal Cards on Mobile + Circulation List) */}
      <section aria-labelledby="latest-stories-heading" className="py-6 sm:py-10">
        <div className="flex items-baseline justify-between gap-4 pb-3.5 sm:pb-4 border-b border-[#0C1F1E] dark:border-[#E6EFEC]/35">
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

        <div className="mt-5 sm:mt-8 grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10">
          <EchoStagger
            groupReveal
            className={`flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 -mx-4 px-4 pb-1 md:mx-0 md:px-0 md:pb-0 md:grid md:gap-3.5 lg:gap-5 ${
              compactList.length > 0
                ? 'md:col-span-7 md:grid-cols-1 lg:grid-cols-2'
                : 'md:col-span-12 md:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {featurePair.map((article) => (
              <EchoItem
                key={article.id}
                className="w-[86vw] max-w-[350px] sm:w-[340px] md:w-auto md:max-w-none snap-start shrink-0"
              >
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
            <EchoStagger className="md:col-span-5 md:border-l md:border-[#0C1F1E]/18 md:dark:border-[#E6EFEC]/18 md:pl-6 lg:pl-8">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] pb-1.5 sm:pb-2">
                In Circulation
              </h3>
              <div>
                {compactList.map((article, idx) => (
                  <EchoItem key={article.id} className={idx >= 3 ? 'hidden sm:block' : ''}>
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
            </EchoStagger>
          )}
        </div>

        {/* Mobile (< md): Unified Mood | Place Tabbed Strip */}
        <div className="md:hidden mt-6 pt-5 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 space-y-3">
          <div className="flex items-center justify-between gap-3">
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
                className={`relative rounded-lg px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] transition-colors whitespace-nowrap min-h-[38px] ${
                  mobileBrowseTab === 'mood'
                    ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                    : 'text-[#465653] dark:text-[#9CB2AC]'
                }`}
              >
                {mobileBrowseTab === 'mood' && (
                  <motion.span
                    layoutId="home-browse-tab"
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-[#07524C] dark:bg-[#FFC45B] shadow-sm z-0"
                  />
                )}
                <span className="relative z-10">Moods</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileBrowseTab === 'place'}
                onClick={() => setMobileBrowseTab('place')}
                className={`relative rounded-lg px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] transition-colors whitespace-nowrap min-h-[38px] ${
                  mobileBrowseTab === 'place'
                    ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                    : 'text-[#465653] dark:text-[#9CB2AC]'
                }`}
              >
                {mobileBrowseTab === 'place' && (
                  <motion.span
                    layoutId="home-browse-tab"
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-[#07524C] dark:bg-[#FFC45B] shadow-sm z-0"
                  />
                )}
                <span className="relative z-10">Places</span>
              </button>
            </div>
            <Link
              to="/stories"
              className="font-display text-[11px] font-bold uppercase tracking-[0.12em] editorial-link whitespace-nowrap"
            >
              Browse All →
            </Link>
          </div>

          <div className="flex flex-nowrap overflow-x-auto no-scrollbar snap-x gap-2 -mx-4 px-4 pb-1">
            {mobileBrowseTab === 'mood'
              ? EDITORIAL_MOODS.map((mood) => (
                  <Link
                    key={mood}
                    to={`/stories?mood=${encodeURIComponent(mood)}`}
                    className="nn-glass nn-card-interactive rounded-xl px-3.5 py-2 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] whitespace-nowrap shrink-0 snap-start min-h-[40px] inline-flex items-center"
                  >
                    {mood}
                  </Link>
                ))
              : cities.map((city) => (
                  <Link
                    key={city}
                    to={`/stories?city=${encodeURIComponent(city)}`}
                    className="nn-glass nn-card-interactive rounded-xl px-3.5 py-2 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] whitespace-nowrap shrink-0 snap-start min-h-[40px] inline-flex items-center"
                  >
                    {city}
                  </Link>
                ))}
          </div>
        </div>

        {/* Tablet & Desktop: 2-Column Mood & Place Strip */}
        <div className="hidden md:grid mt-10 pt-6 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 grid-cols-12 gap-6 items-start">
          <div className="col-span-7">
            <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-3">
              Browse by Reading Mood
            </h3>
            <div className="flex flex-wrap gap-2">
              {EDITORIAL_MOODS.map((mood) => (
                <Link
                  key={mood}
                  to={`/stories?mood=${encodeURIComponent(mood)}`}
                  className="nn-glass nn-card-interactive rounded-xl px-3.5 py-2 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] whitespace-nowrap"
                >
                  {mood}
                </Link>
              ))}
            </div>
          </div>

          {cities.length > 0 && (
            <div className="col-span-5 border-l border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 pl-6">
              <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-3">
                Dispatches by Place
              </h3>
              <div className="flex flex-wrap gap-2">
                {cities.map((city) => (
                  <Link
                    key={city}
                    to={`/stories?city=${encodeURIComponent(city)}`}
                    className="nn-glass nn-card-interactive rounded-xl px-3.5 py-2 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] whitespace-nowrap"
                  >
                    {city}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <EchoRule label="Six Permanent Desks" />

      {/* 4. SIX DEPARTMENT SHOWCASES (Collapsed Trigger on Mobile, 3-Column Grid on Desktop) */}
      <section aria-labelledby="departments-heading" className="py-5 sm:py-10">
        <div className="hidden md:flex flex-row items-end justify-between gap-4 mb-8">
          <div>
            <h2
              id="departments-heading"
              className="font-display font-extrabold text-3xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              The Editorial Desks
            </h2>
            <p className="mt-1.5 font-serif-body text-base text-[#465653] dark:text-[#9CB2AC] max-w-2xl">
              Six permanent rooms covering public argument, sound and style, infrastructure, sport,
              interior life, and unsentimental criticism.
            </p>
          </div>
          <Link
            to="/departments"
            className="font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link whitespace-nowrap"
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
            className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left min-h-[48px] transition-colors hover:bg-[#07524C]/8 dark:hover:bg-[#FFC45B]/10 min-w-0"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-extrabold text-xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  The Editorial Desks
                </h2>
                <span className="rounded-md px-1.5 py-0.5 bg-[#FFC45B] font-mono-tabular text-[11px] font-bold text-[#0C1F1E] shrink-0">
                  0{departments.length}
                </span>
              </div>
              <p className="font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC] mt-0.5 break-words">
                {mobileDesksOpen
                  ? 'Tap any desk to open its room'
                  : 'Tap to browse all six editorial rooms'}
              </p>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-[#07524C] dark:text-[#FFC45B] shrink-0 transition-transform duration-200 ${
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
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 min-h-[48px] hover:bg-[#07524C]/8 dark:hover:bg-[#FFC45B]/10 transition-colors group min-w-0"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                          <span className="font-mono-tabular text-[11px] font-semibold text-[#465653] dark:text-[#9CB2AC] shrink-0">
                            0{index + 1}
                          </span>
                          <span className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B] break-words">
                            {dept.name}
                          </span>
                          {dept.franchise && (
                            <span className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#FFC45B] break-words">
                              · {dept.franchise}
                            </span>
                          )}
                        </div>
                        <p className="font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC] line-clamp-2 break-words mt-0.5">
                          {dept.tagline}
                        </p>
                      </div>
                      <ArrowRight
                        className="w-4 h-4 text-[#465653] dark:text-[#9CB2AC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B] shrink-0"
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

        {/* Desktop 3-Column Desk Cards */}
        <EchoStagger className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6">
          {departments.map((dept, index) => {
            const latestInDept = articles.find((a) => a.departmentSlug === dept.slug);
            return (
              <EchoItem
                key={dept.slug}
                className="nn-glass nn-card-interactive rounded-xl p-6 flex flex-col justify-between hover:border-[#07524C]/60 dark:hover:border-[#FFC45B]/60 overflow-hidden min-w-0"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#0C1F1E]/14 dark:border-[#E6EFEC]/14">
                    <span className="font-mono-tabular text-xs font-semibold text-[#465653] dark:text-[#9CB2AC]">
                      0{index + 1}
                    </span>
                    {dept.franchise && (
                      <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B] break-words">
                        {dept.franchise}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    <Link
                      to={`/${dept.slug}`}
                      className="hover:text-[#07524C] dark:hover:text-[#FFC45B] transition-colors"
                    >
                      {dept.name}
                    </Link>
                  </h3>
                  <p className="mt-2 font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] leading-relaxed break-words">
                    {dept.tagline}
                  </p>
                </div>

                {latestInDept && (
                  <div className="mt-5 pt-4 border-t border-[#0C1F1E]/12 dark:border-[#E6EFEC]/12 min-w-0">
                    <span className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                      Latest Entry
                    </span>
                    <Link
                      to={`/stories/${latestInDept.slug}`}
                      className="mt-1 block font-display text-sm font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#FFC45B] line-clamp-2 break-words"
                    >
                      {latestInDept.title}
                    </Link>
                  </div>
                )}
              </EchoItem>
            );
          })}
        </EchoStagger>
      </section>

      {/* 5. THE VERDICT + THE RANKINGS + READER PULSE (Mobile Tabbed, Desktop 2-Column) */}
      <section aria-labelledby="verdict-rankings-heading" className="py-8 sm:py-10">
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
          <div
            role="tablist"
            aria-label="Verdict, Rankings, and Reader Poll"
            className="grid grid-cols-3 gap-1 p-1 nn-glass rounded-xl"
          >
            {(
              [
                { id: 'verdict', label: 'Verdict' },
                { id: 'rankings', label: 'Rankings' },
                { id: 'poll', label: 'Poll' },
              ] as const
            ).map((tab) => {
              const active = mobilePulseTab === tab.id;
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
                      : 'text-[#465653] dark:text-[#9CB2AC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-pulse-tab"
                      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#07524C] dark:bg-[#FFC45B] shadow-sm z-0"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <TabPanelTransition tabKey={mobilePulseTab}>
              {mobilePulseTab === 'verdict' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {reviews.slice(0, 2).map((review) => (
                    <VerdictScoreCard key={review.id} review={review} scrollReveal />
                  ))}
                </div>
              )}
              {mobilePulseTab === 'rankings' && primaryRanking && (
                <RankingListCard
                  ranking={{ ...primaryRanking, isDemo: false }}
                  previousRankings={previousRankings}
                  archiveLinkTo="/series/the-rankings"
                />
              )}
              {mobilePulseTab === 'poll' && activePoll && (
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

        {/* Tablet & Desktop 2-column grid */}
        <div className="hidden md:grid mt-8 grid-cols-12 gap-6 lg:gap-8">
          <div className="col-span-7 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6">
              {reviews.slice(0, 2).map((review) => (
                <VerdictScoreCard key={review.id} review={review} scrollReveal />
              ))}
            </div>
            {activePoll && (
              <PollWidget
                poll={{ ...activePoll, isDemo: false }}
                previousPolls={previousPolls}
                archiveLinkTo="/mailroom#poll"
                onVoted={updateLocalPoll}
              />
            )}
          </div>

          <div className="col-span-5">
            {primaryRanking && (
              <RankingListCard
                ranking={{ ...primaryRanking, isDemo: false }}
                previousRankings={previousRankings}
                archiveLinkTo="/series/the-rankings"
                compactTablet
              />
            )}
          </div>
        </div>
      </section>

      {/* 6. THE REFLECTION & READER DILEMMA SPOTLIGHT (Mobile Tabbed, Tablet/Desktop Split) */}
      <section
        aria-labelledby="reflection-heading"
        className="my-8 sm:my-10 border-y border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 py-8 sm:py-12"
      >
        {/* Mobile switcher (< md) */}
        <EchoReveal className="md:hidden">
        <div className="space-y-5 min-w-0">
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
                      : 'text-[#465653] dark:text-[#9CB2AC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-reflection-tab"
                      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#07524C] dark:bg-[#FFC45B] shadow-sm z-0"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <TabPanelTransition tabKey={mobileReflectionTab}>
              {mobileReflectionTab === 'essay' && reflectionArticle && (
                <div className="space-y-3.5 min-w-0">
                  <div className="text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                    The Reflection · Personal Essay
                  </div>
                  <h2
                    id="reflection-heading-mobile"
                    className="font-display font-extrabold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words"
                  >
                    <Link
                      to={`/stories/${reflectionArticle.slug}`}
                      className="hover:text-[#07524C] dark:hover:text-[#FFC45B] transition-colors"
                    >
                      {reflectionArticle.title}
                    </Link>
                  </h2>
                  <p className="font-serif-body text-sm sm:text-base text-[#465653] dark:text-[#9CB2AC] leading-relaxed break-words">
                    {reflectionArticle.deck}
                  </p>
                  <MetaLine
                    authorName={reflectionArticle.authorName}
                    authorSlug={reflectionArticle.authorSlug}
                    readingTime={reflectionArticle.readingTimeMinutes}
                  />
                </div>
              )}
              {mobileReflectionTab === 'dilemma' && leadDilemma && (
                <div className="space-y-3.5 min-w-0">
                  <div className="text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B] break-words">
                    Reader Dilemma · {leadDilemma.submittedByLabel}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    {leadDilemma.title}
                  </h3>
                  <p className="font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] leading-relaxed line-clamp-3 break-words">
                    {leadDilemma.question}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-4">
                    <Link
                      to="/the-reflection"
                      className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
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
            <div className="col-span-6 space-y-4 min-w-0">
              <div className="text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                The Reflection · Personal Essay
              </div>
              <h2
                id="reflection-heading"
                className="font-display font-extrabold text-2xl lg:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words"
              >
                <Link
                  to={`/stories/${reflectionArticle.slug}`}
                  className="hover:text-[#07524C] dark:hover:text-[#FFC45B] transition-colors"
                >
                  {reflectionArticle.title}
                </Link>
              </h2>
              <p className="font-serif-body text-base text-[#465653] dark:text-[#9CB2AC] leading-relaxed break-words">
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
            <div className="col-span-6 border-l border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 pl-6 lg:pl-10 min-w-0">
              <div className="text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B] break-words">
                Reader Dilemma · {leadDilemma.submittedByLabel}
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {leadDilemma.title}
              </h3>
              <p className="mt-3 font-serif-body text-base text-[#465653] dark:text-[#9CB2AC] leading-relaxed line-clamp-3 break-words">
                {leadDilemma.question}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Link
                  to="/the-reflection"
                  className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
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

      {/* 7. CONTRIBUTOR SPOTLIGHT */}
      {spotlightContributor && (
        <EchoReveal>
        <section aria-labelledby="spotlight-heading" className="py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 pb-10 min-w-0">
            <div className="max-w-2xl min-w-0">
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                Contributor Spotlight
              </span>
              <h2
                id="spotlight-heading"
                className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-[#0C1F1E] dark:text-[#E6EFEC] break-words"
              >
                <Link
                  to={`/contributors/${spotlightContributor.slug}`}
                  className="hover:text-[#07524C] dark:hover:text-[#FFC45B] transition-colors"
                >
                  {spotlightContributor.name}
                </Link>
              </h2>
              <p className="font-display text-xs font-semibold uppercase tracking-wider text-[#465653] dark:text-[#9CB2AC] mt-0.5 break-words">
                {spotlightContributor.roleTitle}
              </p>
              <p className="mt-3 font-serif-body text-sm sm:text-base text-[#0C1F1E]/85 dark:text-[#E6EFEC]/85 leading-relaxed break-words">
                {spotlightContributor.bio}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to={`/contributors/${spotlightContributor.slug}`}
                className="rounded-xl px-5 py-3 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98]"
              >
                View Profile
              </Link>
              <Link
                to="/submit?tab=contributor"
                className="nn-glass nn-card-interactive rounded-xl px-5 py-3 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B]"
              >
                Pitch Us
              </Link>
            </div>
          </div>
        </section>
        </EchoReveal>
      )}

      {/* 8. NEWSLETTER & WHATSAPP CHANNEL INVITATION */}
      <ScrollCard>
      <section aria-labelledby="newsletter-heading" className="py-5 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 nn-glass rounded-xl p-4 sm:p-8 lg:p-10 overflow-hidden min-w-0">
          <div className="lg:col-span-6 space-y-2.5 sm:space-y-4 min-w-0">
            <div className="hidden sm:block">
              <StackedWordmark size="md" withEcho />
            </div>
            <div className="sm:hidden font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#07524C] dark:text-[#FFC45B]">
              The Sunday Dispatch
            </div>
            <h2
              id="newsletter-heading"
              className="font-display font-extrabold text-xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words"
            >
              Read the Sunday dispatch before the week gets noisy.
            </h2>
            <p className="font-serif-body text-sm sm:text-base text-[#465653] dark:text-[#9CB2AC] leading-relaxed break-words">
              New issues, sharp essays, Verdict scores, and reader dilemmas—delivered cleanly
              without clutter.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                to="/dispatch"
                className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link"
              >
                <span className="sm:hidden">Dispatch Options →</span>
                <span className="hidden sm:inline">
                  Explore Sunday Dispatch &amp; Frequency Options →
                </span>
              </Link>
              {settings.whatsappChannelUrl && (
                <a
                  href={settings.whatsappChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link"
                >
                  <span className="sm:hidden">WhatsApp Channel →</span>
                  <span className="hidden sm:inline">Join the Nervy Noise WhatsApp Channel →</span>
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center min-w-0">
            <NewsletterForm compactOnMobile showCadenceSelector />
          </div>
        </div>
      </section>
      </ScrollCard>
    </div>
  );
}
