import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, Copy, Lock, Printer, RotateCcw, Share2, ShieldCheck, Type } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePublicationData } from '../context/PublicationDataContext';
import { useTheme } from '../context/ThemeContext';
import { DEMO_ARTICLE_BODIES } from '../data/demoSeedData';
import {
  clearReadingProgressForSlug,
  fetchArticleMemberBody,
  getAllSavedReadingProgress,
  getRelatedArticles,
  getSavedReadingProgress,
  markArticleCompleted,
  READING_PROGRESS_EVENT,
  saveReadingProgress,
} from '../services/editorialService';
import {
  BehindTheDeskNotes,
  DidThisLandReactions,
  ListeningPairingBox,
  RandomDispatchButton,
  SaveForSundayButton,
  SelectionQuoteToolbar,
  VoiceNotePlayer,
} from '../components/ArticleHumanFeatures';
import { ArticleProse } from '../components/ArticleProse';
import { EDITORIAL_EASE, EchoItem, EchoReveal, EchoStagger, ScrollCard } from '../components/EditorialMotion';
import { ArticleBodySkeleton } from '../components/EditorialSkeletons';
import {
  DepartmentLabel,
  EditorialEmptyState,
  EditorialImage,
  MetaLine,
  NewsletterForm,
  StoryCard,
} from '../components/EditorialPrimitives';
import { useHead } from '../components/SeoHead';

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isActiveMember, isStaff, signInWithGoogle } = useAuth();
  const { articles, departments, contributors } = usePublicationData();
  const { readingSize, setReadingSize, readingMeasure, setReadingMeasure } = useTheme();
  const [copied, setCopied] = useState(false);
  const [textMenuOpen, setTextMenuOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [savedNoticePct, setSavedNoticePct] = useState<number | null>(null);
  const [savedProgressMap, setSavedProgressMap] = useState(() => getAllSavedReadingProgress());
  const [memberBody, setMemberBody] = useState<string | null>(null);
  const [loadingMemberBody, setLoadingMemberBody] = useState(false);
  const bodyEndRef = useRef<HTMLDivElement | null>(null);
  const proseContainerRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const autoResumedRef = useRef(false);

  const index = useMemo(() => articles.findIndex((a) => a.slug === slug), [articles, slug]);
  const article = index >= 0 ? articles[index] : undefined;

  const isPaywalled = article?.accessTier === 'members';
  const canReadFullArticle =
    !isPaywalled ||
    isActiveMember ||
    isStaff ||
    (Boolean(user) && article?.authorUid === user?.uid);

  useHead(
    article
      ? {
          title: article.seoTitle || `${article.title} — Nervy Noise`,
          description: article.seoDescription || article.deck,
          path: `/stories/${article.slug}`,
          type: 'article',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: article.title,
            description: article.deck,
            author: {
              '@type': 'Person',
              name: article.authorName,
            },
            publisher: {
              '@type': 'Organization',
              name: 'Nervy Noise',
            },
            datePublished: article.publishedAt,
          },
        }
      : {
          title: 'Story Not Found — Nervy Noise',
          description: 'This piece may have been moved or archived.',
          path: slug ? `/stories/${slug}` : '/stories',
          noIndex: true,
        }
  );

  useEffect(() => {
    autoResumedRef.current = false;
    if (searchParams.get('resume') !== '1') {
      window.scrollTo({ top: 0 });
    }
    setProgress(0);
    setMemberBody(null);
    if (slug) {
      const prior = getSavedReadingProgress(slug);
      setSavedNoticePct(prior && prior.percent >= 8 ? prior.percent : null);
    } else {
      setSavedNoticePct(null);
    }
  }, [slug]);

  useEffect(() => {
    const syncProgress = () => setSavedProgressMap(getAllSavedReadingProgress());
    window.addEventListener(READING_PROGRESS_EVENT, syncProgress);
    return () => window.removeEventListener(READING_PROGRESS_EVENT, syncProgress);
  }, []);

  useEffect(() => {
    let active = true;
    if (!article || !isPaywalled || !canReadFullArticle) {
      setMemberBody(null);
      setLoadingMemberBody(false);
      return;
    }

    setLoadingMemberBody(true);
    fetchArticleMemberBody(article.id)
      .then((remoteBody) => {
        if (!active) return;
        if (remoteBody) {
          setMemberBody(remoteBody);
        } else if (article.isDemo && DEMO_ARTICLE_BODIES[article.id]) {
          setMemberBody(DEMO_ARTICLE_BODIES[article.id]);
        } else {
          setMemberBody(null);
        }
      })
      .finally(() => {
        if (active) setLoadingMemberBody(false);
      });

    return () => {
      active = false;
    };
  }, [article, isPaywalled, canReadFullArticle]);

  const scrollToSavedProgress = (targetPct: number) => {
    const clamped = Math.max(0, Math.min(100, targetPct));
    const startEl = headerRef.current;
    const endEl = bodyEndRef.current;
    if (!startEl || !endEl) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        window.scrollTo({ top: Math.round((clamped / 100) * docHeight), behavior: 'smooth' });
      }
      return;
    }
    const startTop = startEl.getBoundingClientRect().top + window.scrollY;
    const endBottom = endEl.getBoundingClientRect().top + window.scrollY;
    const totalSpan = Math.max(1, endBottom - window.innerHeight * 0.7 - startTop);
    const targetY = Math.max(0, Math.round(startTop + (clamped / 100) * totalSpan));
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  useEffect(() => {
    if (
      searchParams.get('resume') === '1' &&
      !autoResumedRef.current &&
      savedNoticePct !== null &&
      savedNoticePct >= 8 &&
      savedNoticePct < 95 &&
      !loadingMemberBody &&
      article
    ) {
      autoResumedRef.current = true;
      const pctToResume = savedNoticePct;
      const timer = window.setTimeout(() => {
        scrollToSavedProgress(pctToResume);
        const next = new URLSearchParams(searchParams);
        next.delete('resume');
        setSearchParams(next, { replace: true });
      }, 180);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams, setSearchParams, savedNoticePct, loadingMemberBody, article]);

  useEffect(() => {
    const onScroll = () => {
      const startEl = headerRef.current;
      const endEl = bodyEndRef.current;
      let nextProgress = 0;

      if (!startEl || !endEl) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (docHeight > 0) {
          nextProgress = Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100)));
        }
      } else {
        const startTop = startEl.getBoundingClientRect().top + window.scrollY;
        const endBottom = endEl.getBoundingClientRect().top + window.scrollY;
        const totalSpan = Math.max(1, endBottom - window.innerHeight * 0.7 - startTop);
        const current = window.scrollY - startTop;
        nextProgress = Math.min(100, Math.max(0, Math.round((current / totalSpan) * 100)));
      }

      setProgress(nextProgress);
      if (slug && nextProgress >= 4) {
        saveReadingProgress(slug, nextProgress);
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [slug]);

  const relatedMatches = useMemo(
    () => (article ? getRelatedArticles(article, articles, 3) : []),
    [article, articles]
  );

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EditorialEmptyState
          mark="nn"
          eyebrow="404 · Dispatch Unavailable"
          title="Story Not Found"
          description="This piece may have been moved or archived. Browse our published dispatches or search the archive."
          actionTo="/stories"
          actionLabel="Browse All Stories"
        />
      </div>
    );
  }

  const department = departments.find((d) => d.slug === article.departmentSlug);
  const contributor = contributors.find((c) => c.slug === article.authorSlug);
  const prevArticle = index > 0 ? articles[index - 1] : undefined;
  const nextArticle = index < articles.length - 1 ? articles[index + 1] : undefined;

  const totalMinutes = article.readingTimeMinutes || 5;
  const minutesLeft = Math.max(1, Math.ceil(totalMinutes * (1 - progress / 100)));
  const isFinished = progress >= 98;

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: article.title,
        text: article.deck,
        url: shareUrl,
      });
    } catch {
      // ignore user cancel
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deptBySlug = Object.fromEntries(departments.map((d) => [d.slug, d]));

  return (
    <article className="pb-16">
      {/* Print-only colophon masthead */}
      <div className="print-colophon hidden">
        <span>NERVY NOISE · LAGOS</span>
        <span>
          {department?.name || article.departmentSlug} · /stories/{article.slug}
        </span>
      </div>

      {/* Accessible Top Reading Progress Bar */}
      <div
        role="progressbar"
        aria-label="Article reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="no-print fixed top-0 left-0 right-0 h-[3px] z-50 bg-[#0C1F1E]/10 dark:bg-[#E6EFEC]/10 pointer-events-none"
      >
        <div
          className="h-full w-full bg-[#DC3322] dark:bg-[#FF5A45] origin-left transition-transform duration-150 ease-out"
          style={{ transform: `scaleX(${progress / 100})` }}
        />
      </div>

      {/* Distraction-Free Editorial Reading Progress Dock */}
      <AnimatePresence>
        {progress >= 12 && (
          <motion.aside
            key="article-progress-dock"
            aria-label="Reading progress indicator"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="no-print fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] right-3 md:bottom-6 md:right-6 z-30 nn-glass-strong rounded-xl px-3 py-2 md:px-4 md:py-2.5 flex items-center gap-2.5 md:gap-3 shadow-md"
          >
            {/* Compact Mobile Indicator */}
            <div className="md:hidden flex items-center gap-2 font-mono-tabular text-[11px]">
              <span className="font-bold text-[#07524C] dark:text-[#FFC45B]">
                {isFinished ? 'Done' : `${progress}%`}
              </span>
            </div>

            {/* Full Tablet/Desktop Progress Bar */}
            <div className="hidden md:block min-w-[116px]">
              <div className="flex items-baseline justify-between gap-3 font-mono-tabular text-[11px]">
                <span className="font-bold text-[#07524C] dark:text-[#FFC45B]">
                  {isFinished ? 'Finished' : `${progress}% read`}
                </span>
                <span className="text-[#465653] dark:text-[#9CB2AC]">
                  {isFinished ? `${totalMinutes} min` : `~${minutesLeft} min left`}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1.5 h-1 w-full rounded-full bg-[#0C1F1E]/18 dark:bg-[#E6EFEC]/18 overflow-hidden"
              >
                <div
                  className="h-full w-full rounded-full bg-[#07524C] dark:bg-[#FFC45B] origin-left transition-transform duration-150"
                  style={{ transform: `scaleX(${progress / 100})` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Return to top of article"
              className="border-l border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 pl-2.5 md:pl-3 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#FFC45B] inline-flex items-center gap-1 min-h-[34px]"
            >
              Top <ArrowUp className="w-3 h-3" aria-hidden="true" />
            </button>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Article Header */}
      <header ref={headerRef} className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 sm:pt-14">
        <EchoReveal immediate distance={10}>
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <DepartmentLabel
              department={department}
              slug={article.departmentSlug}
              franchise={article.franchise}
            />
            <div className="flex flex-wrap items-center gap-3">
              {isPaywalled && (
                <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 bg-[#FFC45B] text-[#0C1F1E] font-display text-[11px] font-bold uppercase tracking-[0.14em]">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  {canReadFullArticle ? 'Member Edition · Unlocked' : 'Fiction Desk · Members Only'}
                </span>
              )}
              {savedNoticePct !== null && progress < 8 && (
                <span className="no-print font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#FFC45B]">
                  {savedNoticePct >= 95
                    ? 'Previously Completed'
                    : `Previously Read · ${savedNoticePct}%`}
                </span>
              )}
              {article.isDemo && (
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                  Demonstration Article
                </span>
              )}
            </div>
          </div>

          <h1 className="mt-3 sm:mt-4 font-display font-extrabold text-2xl sm:text-5xl leading-[1.08] tracking-[-0.025em] text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words">
            {article.title}
          </h1>

          <p className="mt-2.5 sm:mt-4 font-serif-body text-base sm:text-2xl text-[#465653] dark:text-[#9CB2AC] leading-snug break-words">
            {article.deck}
          </p>

          <div className="mt-4 sm:mt-6 pt-4 sm:pt-5 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <MetaLine
              authorName={article.authorName}
              authorSlug={article.authorSlug}
              date={article.publishedAt}
              readingTime={article.readingTimeMinutes}
              issueNumber={article.issueNumber}
            />

            <div className="no-print flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-0.5 sm:pb-0">
              <div className="shrink-0">
                <SaveForSundayButton slug={article.slug} />
              </div>
              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="nn-glass rounded-xl inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-colors min-h-[40px] whitespace-nowrap shrink-0"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" /> Share
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="nn-glass rounded-xl inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-colors min-h-[40px] whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check
                      className="w-3.5 h-3.5 text-[#07524C] dark:text-[#FFC45B]"
                      aria-hidden="true"
                    />{' '}
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Copy Link
                  </>
                )}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${article.title} — ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Share via WhatsApp"
                className="nn-glass rounded-xl inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-colors min-h-[40px] whitespace-nowrap shrink-0"
              >
                WhatsApp
              </a>
              <button
                type="button"
                aria-expanded={textMenuOpen}
                aria-controls="article-text-prefs-panel"
                onClick={() => setTextMenuOpen((v) => !v)}
                className={`rounded-xl inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap shrink-0 ${
                  textMenuOpen
                    ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E]'
                    : 'nn-glass text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B]'
                }`}
              >
                <Type className="w-3.5 h-3.5" aria-hidden="true" /> Aa Text
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="nn-glass rounded-xl inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-colors min-h-[40px] whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" /> Print
              </button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {textMenuOpen && (
              <motion.div
                id="article-text-prefs-panel"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                className="no-print overflow-hidden"
              >
                <div className="mt-3 p-3.5 sm:p-4 nn-glass rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mr-1">
                        Size
                      </span>
                      {(['compact', 'standard', 'large'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          aria-pressed={readingSize === sz}
                          onClick={() => setReadingSize(sz)}
                          className={`rounded-lg px-2.5 py-1.5 font-display text-xs font-semibold capitalize min-h-[36px] transition-colors ${
                            readingSize === sz
                              ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E]'
                              : 'bg-[#F6F2EA]/75 dark:bg-[#102826]/75 text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#FFC45B]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mr-1">
                        Measure
                      </span>
                      {(['classic', 'wide'] as const).map((measure) => (
                        <button
                          key={measure}
                          type="button"
                          aria-pressed={readingMeasure === measure}
                          onClick={() => setReadingMeasure(measure)}
                          className={`rounded-lg px-2.5 py-1.5 font-display text-xs font-semibold capitalize min-h-[36px] transition-colors ${
                            readingMeasure === measure
                              ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E]'
                              : 'bg-[#F6F2EA]/75 dark:bg-[#102826]/75 text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#FFC45B]'
                          }`}
                        >
                          {measure}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Link
                    to="/settings"
                    className="editorial-link font-display text-[11px] font-bold uppercase tracking-[0.12em] whitespace-nowrap"
                  >
                    More Reading Settings →
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {(article.city || (article.moods && article.moods.length > 0)) && (
            <div className="no-print mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-display text-[#465653] dark:text-[#9CB2AC]">
              {article.city && (
                <Link
                  to={`/stories?city=${encodeURIComponent(article.city)}`}
                  className="editorial-link font-semibold"
                >
                  Filed from {article.city}
                </Link>
              )}
              {article.moods && article.moods.length > 0 && (
                <>
                  {article.city && <span aria-hidden="true">·</span>}
                  <span>Mood:</span>
                  {article.moods.map((m, idx) => (
                    <React.Fragment key={m}>
                      {idx > 0 && <span aria-hidden="true">/</span>}
                      <Link
                        to={`/stories?mood=${encodeURIComponent(m)}`}
                        className="editorial-link"
                      >
                        {m}
                      </Link>
                    </React.Fragment>
                  ))}
                </>
              )}
            </div>
          )}
        </EchoReveal>
      </header>

      {/* Hero Image */}
      {article.heroImage && (
        <figure className="max-w-5xl mx-auto px-4 sm:px-6 mt-5 sm:mt-10">
          <div className="aspect-[16/9] overflow-hidden rounded-xl border border-[#0C1F1E]/14 dark:border-[#E6EFEC]/14 bg-[#F6F2EA] dark:bg-[#102826] shadow-md">
            <EditorialImage
              src={article.heroImage}
              alt={article.imageAlt || article.title}
              width={1600}
              height={900}
              eager
              className="w-full h-full object-cover"
              fallbackLabel={department?.name}
            />
          </div>
          {(article.imageCredit || article.imageAlt) && (
            <figcaption className="mt-2.5 flex flex-wrap justify-between gap-2 font-display text-xs text-[#465653] dark:text-[#9CB2AC] break-words">
              <span>{article.imageAlt}</span>
              {article.imageCredit && <span>Credit: {article.imageCredit}</span>}
            </figcaption>
          )}
        </figure>
      )}

      {/* Long-Form Body Prose (65-76ch Measure) */}
      <div
        className={`${
          readingMeasure === 'wide' ? 'max-w-[78ch]' : 'max-w-[68ch]'
        } mx-auto px-4 sm:px-6 mt-7 sm:mt-12 min-w-0`}
      >
        {savedNoticePct !== null && savedNoticePct >= 8 && progress < 8 && (
          <div className="no-print mb-5 nn-glass rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <BookOpen className="w-4 h-4 text-[#07524C] dark:text-[#FFC45B] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#FFC45B]">
                  {savedNoticePct >= 95 ? 'Previously Completed' : `Previously Read · ${savedNoticePct}%`}
                </p>
                <p className="font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC] break-words">
                  {savedNoticePct >= 95
                    ? 'You finished this dispatch earlier. Re-read from the top or clear it from your history.'
                    : 'Jump straight back to where you paused or manage your reading progress.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {savedNoticePct < 95 && (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToSavedProgress(savedNoticePct)}
                    className="rounded-xl px-3.5 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-[11px] font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-colors min-h-[36px] whitespace-nowrap"
                  >
                    Resume at {savedNoticePct}% →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      markArticleCompleted(article.slug);
                      setSavedNoticePct(100);
                    }}
                    className="nn-glass rounded-xl px-3 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-colors min-h-[36px] whitespace-nowrap"
                  >
                    Mark Read
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  clearReadingProgressForSlug(article.slug);
                  setSavedNoticePct(null);
                }}
                className="nn-glass rounded-xl inline-flex items-center gap-1 px-3 py-2 font-display text-[11px] font-semibold text-[#465653] dark:text-[#9CB2AC] hover:text-[#DC3322] dark:hover:text-[#FF5A45] transition-colors min-h-[36px] whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>
        )}

        {article.voiceNote && <VoiceNotePlayer voiceNote={article.voiceNote} />}

        <div className="nn-card-solid rounded-xl p-4 sm:p-8 border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0">
          {article.correctionNote && (
            <ScrollCard>
              <div className="mb-8 p-4 nn-glass rounded-xl border-[#DC3322]/45 text-sm font-serif-body text-[#0C1F1E] dark:text-[#E6EFEC] overflow-hidden min-w-0 break-words">
                <strong className="inline-block rounded-lg px-2 py-0.5 bg-[#DC3322] text-[#FFFFFF] font-display text-[10px] uppercase tracking-wider mb-1.5">
                  Correction / Editor’s Note
                </strong>
                <div>{article.correctionNote}</div>
              </div>
            </ScrollCard>
          )}

          <div ref={proseContainerRef} className={isPaywalled && !canReadFullArticle ? 'relative' : ''}>
            <ArticleProse
              body={isPaywalled && canReadFullArticle && memberBody ? memberBody : article.body}
              pullQuotes={canReadFullArticle ? article.pullQuotes : undefined}
              articleSlug={article.slug}
              articleTitle={article.title}
            />
            {isPaywalled && canReadFullArticle && loadingMemberBody && <ArticleBodySkeleton />}
            {isPaywalled && !canReadFullArticle && (
              <div
                aria-hidden="true"
                className="pointer-events-none h-24 -mt-24 relative z-10 bg-gradient-to-b from-transparent to-[#F6F2EA] dark:to-[#102826]"
              />
            )}
          </div>

          <SelectionQuoteToolbar
            containerRef={proseContainerRef}
            slug={article.slug}
            title={article.title}
          />

          <div ref={bodyEndRef} aria-hidden="true" />

          {/* References */}
          {article.references && article.references.length > 0 && (
            <section className="mt-8 pt-6 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20">
              <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC] mb-3">
                Notes &amp; References
              </h2>
              <ol className="list-decimal list-inside space-y-1.5 font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] break-words">
                {article.references.map((ref, idx) => (
                  <li key={idx}>{ref}</li>
                ))}
              </ol>
            </section>
          )}
        </div>

        {isPaywalled && !canReadFullArticle && (
          <ScrollCard>
          <section
            aria-label="Fiction Desk membership paywall"
            className="no-print mt-6 nn-glass rounded-xl border-2 border-[#07524C] dark:border-[#FFC45B] p-4 sm:p-9 space-y-4 sm:space-y-5 shadow-lg overflow-hidden min-w-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 pb-3">
              <span className="inline-flex items-center gap-2 rounded-lg px-2.5 py-0.5 bg-[#FFC45B] text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.14em]">
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Fiction Desk · Member Edition
              </span>
              <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#465653] dark:text-[#9CB2AC]">
                Full Story Protected
              </span>
            </div>

            <div className="space-y-2 min-w-0">
              <h2 className="font-display font-extrabold text-xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] leading-tight break-words">
                Read the rest of this story with a Fiction Desk membership.
              </h2>
              <p className="font-serif-body text-sm sm:text-base text-[#465653] dark:text-[#9CB2AC] leading-relaxed break-words">
                Our reporting and cultural criticism remain free to read. Original Nigerian short
                stories and serialized fiction are funded directly by member subscriptions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 min-w-0">
              {!user ? (
                <>
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="rounded-xl px-5 py-3 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#0C1F1E] hover:text-[#F6F2EA] dark:hover:bg-[#E6EFEC] dark:hover:text-[#0C1F1E] shadow-sm transition-all active:scale-[0.98] min-h-[44px]"
                  >
                    Sign In with Google
                  </button>
                  <Link
                    to="/account"
                    className="rounded-xl px-5 py-3 bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#07524C] hover:text-[#F6F2EA] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] min-h-[44px] inline-flex items-center"
                  >
                    Join Fiction Desk · From ₦3,500/mo
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/account"
                    className="rounded-xl px-5 py-3 bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#07524C] hover:text-[#F6F2EA] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] min-h-[44px] inline-flex items-center"
                  >
                    Unlock Fiction Membership →
                  </Link>
                  <span className="font-display text-xs text-[#465653] dark:text-[#9CB2AC] break-all max-w-full">
                    Signed in as {user.email} (Free Reader)
                  </span>
                </>
              )}
            </div>

            <div className="pt-3 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 flex items-start sm:items-center gap-2 text-xs font-display text-[#465653] dark:text-[#9CB2AC] min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#07524C] dark:text-[#FFC45B] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <span className="min-w-0 break-words">
                Already subscribed?{' '}
                <Link to="/account" className="editorial-link font-bold">
                  Verify status on your Reader Account
                </Link>
                .
              </span>
            </div>
          </section>
          </ScrollCard>
        )}

        {article.fieldNotes && article.fieldNotes.length > 0 && (
          <BehindTheDeskNotes notes={article.fieldNotes} />
        )}

        {article.listeningPairing && (
          <ListeningPairingBox pairing={article.listeningPairing} />
        )}

        <DidThisLandReactions slug={article.slug} title={article.title} />

        {/* Tags */}
        {article.tags && article.tags.length > 0 && (
          <div className="no-print mt-10 pt-6 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-display text-[#465653] dark:text-[#9CB2AC]">
            <span className="uppercase tracking-[0.14em] font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
              Topics:
            </span>
            {article.tags.map((tag) => (
              <Link
                key={tag}
                to={`/search?q=${encodeURIComponent(tag)}`}
                className="editorial-link"
              >
                {tag}
              </Link>
            ))}
          </div>
        )}

        {/* End-of-Article Share Prompt */}
        <div className="no-print mt-8 pt-6 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC]">
            Pass This Essay On
          </span>
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-0.5 sm:pb-0">
            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-colors min-h-[40px] whitespace-nowrap shrink-0"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" /> Share
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="nn-glass rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-colors min-h-[40px] whitespace-nowrap shrink-0"
            >
              {copied ? 'Link Copied' : 'Copy Link'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${article.title} — ${shareUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="nn-glass rounded-xl inline-flex items-center px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-colors min-h-[40px] whitespace-nowrap shrink-0"
            >
              WhatsApp
            </a>
            <a
              href={`https://x.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="nn-glass rounded-xl inline-flex items-center px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#FFC45B] dark:hover:text-[#FFC45B] transition-colors min-h-[40px] whitespace-nowrap shrink-0"
            >
              Share on X
            </a>
          </div>
        </div>

        {/* Contributor Card */}
        {contributor && (
          <ScrollCard>
            <div className="mt-8 sm:mt-10 p-4 sm:p-6 nn-card-solid nn-card-interactive rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                About the Writer
              </span>
              <h3 className="mt-1 font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                <Link
                  to={`/contributors/${contributor.slug}`}
                  className="hover:text-[#07524C] dark:hover:text-[#FFC45B]"
                >
                  {contributor.name}
                </Link>
              </h3>
              <p className="text-xs font-display text-[#465653] dark:text-[#9CB2AC] break-words">
                {contributor.roleTitle}
              </p>
              <p className="mt-2 font-serif-body text-sm text-[#0C1F1E]/85 dark:text-[#E6EFEC]/85 break-words">
                {contributor.bio}
              </p>
            </div>
          </ScrollCard>
        )}

        {/* Previous / Next Navigation */}
        <nav
          aria-label="Article navigation"
          className="no-print mt-8 sm:mt-10 pt-6 sm:pt-8 border-t border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
        >
          <div className="min-w-0">
            {prevArticle && (
              <ScrollCard className="h-full">
                <Link
                  to={`/stories/${prevArticle.slug}`}
                  className="group block h-full nn-glass nn-card-interactive rounded-xl p-4 overflow-hidden min-w-0"
                >
                  <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC]">
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> Previous Story
                  </span>
                  <p className="mt-1.5 font-display font-bold text-sm sm:text-base text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B] break-words">
                    {prevArticle.title}
                  </p>
                </Link>
              </ScrollCard>
            )}
          </div>
          <div className="sm:text-right min-w-0">
            {nextArticle && (
              <ScrollCard className="h-full">
                <Link
                  to={`/stories/${nextArticle.slug}`}
                  className="group block h-full nn-glass nn-card-interactive rounded-xl p-4 overflow-hidden min-w-0"
                >
                  <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#465653] dark:text-[#9CB2AC]">
                    Next Story <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </span>
                  <p className="mt-1.5 font-display font-bold text-sm sm:text-base text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B] break-words">
                    {nextArticle.title}
                  </p>
                </Link>
              </ScrollCard>
            )}
          </div>
        </nav>

        {/* Inline Newsletter */}
        <ScrollCard>
          <div className="no-print mt-8 sm:mt-12 p-4 sm:p-8 nn-glass rounded-xl overflow-hidden min-w-0">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              Get Nervy Noise in your inbox
            </h3>
            <p className="mt-1 mb-4 font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] break-words">
              New essays, cultural criticism, and curated magazine editions.
            </p>
            <NewsletterForm compact compactOnMobile showCadenceSelector />
          </div>
        </ScrollCard>
      </div>

      {/* Related Stories (Cross-Desk Affinity Matching — Swipe Rail on Mobile) */}
      {relatedMatches.length > 0 && (
        <section
          aria-labelledby="related-dispatches-heading"
          className="no-print max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 sm:mt-16 pt-8 sm:pt-10 border-t border-[#0C1F1E] dark:border-[#E6EFEC]/35"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
            <div>
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                Keep Reading
              </p>
              <h2
                id="related-dispatches-heading"
                className="mt-1 font-display font-extrabold text-xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]"
              >
                Related Dispatches
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <RandomDispatchButton
                articles={articles}
                excludeSlug={article.slug}
                variant="subtle"
                label="Surprise Dispatch"
              />
              <Link
                to="/stories"
                className="editorial-link font-display text-xs font-bold uppercase tracking-[0.14em] whitespace-nowrap"
              >
                All Stories →
              </Link>
            </div>
          </div>
          <EchoStagger groupReveal className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 -mx-4 px-4 pb-1 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-8">
            {relatedMatches.map(({ article: rel, reason }) => (
              <EchoItem
                key={rel.id}
                className="w-[86vw] max-w-[350px] sm:w-[340px] md:w-auto md:max-w-none snap-start shrink-0 flex flex-col"
              >
                <span className="mb-2 pb-1 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                  {reason}
                </span>
                <StoryCard
                  article={rel}
                  department={deptBySlug[rel.departmentSlug]}
                  variant="feature"
                  horizontalMobile
                  savedProgress={savedProgressMap[rel.slug]?.percent}
                />
              </EchoItem>
            ))}
          </EchoStagger>
        </section>
      )}
    </article>
  );
}
