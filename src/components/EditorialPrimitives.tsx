import React, { Component, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Bookmark, Check, Copy, Download, FileText, History, Loader2, Mail, Search, Volume2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  saveLocalQuoteHighlight,
  subscribeNewsletter,
  voteOnPoll,
} from '../services/editorialService';
import { downloadDesignedIssuePdf } from '../services/issuePdfClient';
import {
  slugify,
  type Article,
  type Department,
  type Issue,
  type LocalNewsletterSubscriber,
  type NewsletterCadence,
  type Poll,
  type Ranking,
  type Review,
} from '../types/editorial';
import { SaveForSundayButton } from './ArticleHumanFeatures';
import { NNMonogram, PublicationStamp, SingleNMark } from './BrandMarks';
import { EDITORIAL_EASE, ScrollCard } from './EditorialMotion';

// ---------- Error Boundary ----------
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-4 sm:px-6 py-16 bg-[#E4ECE9] dark:bg-[#071716]">
          <div className="w-full max-w-lg nn-glass rounded-xl p-5 sm:p-8 overflow-hidden break-words">
            <p className="inline-block rounded-lg px-2.5 py-0.5 bg-[#DC3322] text-[#FFFFFF] font-display text-xs uppercase tracking-[0.14em] font-bold">
              Editorial Desk Notice
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold mt-2 text-[#0C1F1E] dark:text-[#E6EFEC]">
              Unable to render this section cleanly
            </h2>
            <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] mt-3 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-xl px-5 py-2.5 bg-[#07524C] text-[#F6F2EA] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:bg-[#C9A24B] dark:text-[#0C1F1E] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] font-display text-xs font-semibold uppercase tracking-wider shadow-sm transition-colors min-h-[44px]"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------- Resilient Image (CLS-Safe with Intrinsic Dimensions) ----------
export function EditorialImage({
  src,
  alt,
  className = '',
  eager = false,
  fallbackLabel,
  width = 1200,
  height = 800,
}: {
  src?: string;
  alt: string;
  className?: string;
  eager?: boolean;
  fallbackLabel?: string;
  width?: number;
  height?: number;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl nn-glass p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <FileText className="w-6 h-6 text-[#4E605D] dark:text-[#8FA6A2] mb-2" aria-hidden="true" />
        <span className="font-display text-xs uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
          {fallbackLabel || 'Nervy Noise Archive'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

// ---------- Bone & Petrol Section Accent Helper ----------
const RED_SECTION_SLUGS = new Set(['opinion-desk', 'the-touchline', 'the-interface']);

// ---------- Typographic Metadata & Section Labels ----------
export function DepartmentLabel({
  department,
  slug,
  franchise,
}: {
  department?: Department;
  slug: string;
  franchise?: string;
}) {
  const name = department?.name || slug.replace(/-/g, ' ');
  const isRedSection = RED_SECTION_SLUGS.has(slug);

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 max-w-full text-[11px] font-display font-bold uppercase tracking-[0.12em] sm:tracking-[0.14em]">
      <Link
        to={`/departments/${slug}`}
        className={`inline-block max-w-full truncate rounded-lg px-2.5 py-0.5 transition-colors ${
          isRedSection
            ? 'bg-[#DC3322] text-[#FFFFFF] hover:bg-[#07524C] hover:text-[#F6F2EA] dark:hover:bg-[#C9A24B] dark:hover:text-[#0C1F1E]'
            : 'bg-[#07524C] text-[#F6F2EA] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:bg-[#102826] dark:text-[#C9A24B] dark:border dark:border-[#C9A24B]/40 dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF]'
        }`}
      >
        {name}
      </Link>
      {franchise && (
        <>
          <span className="text-[#4E605D] dark:text-[#8FA6A2] shrink-0" aria-hidden="true">
            /
          </span>
          <Link
            to={`/series/${slugify(franchise)}`}
            className="min-w-0 max-w-full truncate text-[#07524C] dark:text-[#C9A24B] underline decoration-[#07524C]/45 dark:decoration-[#C9A24B]/45 underline-offset-4 hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 font-medium transition-colors"
          >
            {franchise}
          </Link>
        </>
      )}
    </div>
  );
}

export function MetaLine({
  authorName,
  authorSlug,
  date,
  readingTime,
  issueNumber,
  isDemo,
}: {
  authorName: string;
  authorSlug?: string;
  date?: string;
  readingTime?: number;
  issueNumber?: number | null;
  isDemo?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 max-w-full text-xs font-display text-[#4E605D] dark:text-[#8FA6A2] break-words">
      {authorSlug ? (
        <Link
          to={`/contributors/${authorSlug}`}
          className="font-medium text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#C9A24B] underline decoration-[#0C1F1E]/25 dark:decoration-[#E6EFEC]/25 hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 underline-offset-4 transition-colors break-words"
        >
          {authorName}
        </Link>
      ) : (
        <span className="font-medium text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
          {authorName}
        </span>
      )}
      {date && (
        <>
          <span aria-hidden="true">·</span>
          <time dateTime={date}>{date}</time>
        </>
      )}
      {readingTime && (
        <>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular whitespace-nowrap">{readingTime} min read</span>
        </>
      )}
      {issueNumber ? (
        <>
          <span aria-hidden="true">·</span>
          <Link
            to={`/issues/${issueNumber}`}
            className="text-[#07524C] dark:text-[#C9A24B] underline decoration-[#07524C]/40 dark:decoration-[#C9A24B]/40 hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 underline-offset-4 transition-colors font-mono-tabular whitespace-nowrap"
          >
            Issue {String(issueNumber).padStart(2, '0')}
          </Link>
        </>
      ) : null}
      {isDemo && (
        <>
          <span aria-hidden="true">·</span>
          <span className="uppercase tracking-[0.12em] text-[10px] text-[#07524C] dark:text-[#C9A24B] font-semibold whitespace-nowrap">
            Archive Preview
          </span>
        </>
      )}
    </div>
  );
}

// ---------- Story Card ----------
export function StoryCard({
  article,
  department,
  variant = 'feature',
  savedProgress,
  denseOnMobile = false,
  horizontalMobile = false,
  compactTablet = false,
  compactOnMobile = false,
  scrollReveal = false,
}: {
  article: Article;
  department?: Department;
  variant?: 'feature' | 'compact' | 'list';
  savedProgress?: number;
  denseOnMobile?: boolean;
  horizontalMobile?: boolean;
  compactTablet?: boolean;
  compactOnMobile?: boolean;
  scrollReveal?: boolean;
}) {
  const showProgressBar = typeof savedProgress === 'number' && savedProgress >= 5;

  const cardContent =
    variant === 'list' ? (
      <article
        className={`${
          compactOnMobile ? 'py-2.5 sm:py-3' : 'py-5'
        } px-3 -mx-3 sm:px-4 sm:-mx-4 rounded-xl border-b border-[#0C1F1E]/14 dark:border-[#E6EFEC]/14 hover:bg-[#F6F2EA]/75 dark:hover:bg-[#102826]/75 transition-colors group overflow-hidden`}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-w-0">
          <DepartmentLabel
            department={department}
            slug={article.departmentSlug}
            franchise={article.franchise}
          />
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            {article.accessTier === 'members' && (
              <span className="rounded-md px-2 py-0.5 bg-[#C9A24B] text-[#0C1F1E] font-display text-[10px] font-bold uppercase tracking-[0.12em]">
                Members Only
              </span>
            )}
            {article.voiceNote && (
              <span className="inline-flex items-center gap-1 font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#4E605D] dark:text-[#8FA6A2]">
                <Volume2 className="w-3 h-3 text-[#07524C] dark:text-[#C9A24B]" aria-hidden="true" />
                Audio Note
              </span>
            )}
          </div>
        </div>
        <h3
          className={`font-display font-bold leading-snug text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#C9A24B] transition-colors text-balance break-words ${
            compactOnMobile ? 'mt-1.5 text-base sm:text-[17px]' : 'mt-2 text-base sm:text-xl'
          }`}
        >
          <Link to={`/stories/${article.slug}`}>{article.title}</Link>
        </h3>
        <p
          className={`${
            compactOnMobile ? 'hidden sm:line-clamp-1 mt-1' : 'line-clamp-2 mt-1.5'
          } font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words`}
        >
          {article.deck}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <MetaLine
              authorName={article.authorName}
              authorSlug={article.authorSlug}
              date={article.publishedAt}
              readingTime={article.readingTimeMinutes}
              isDemo={article.isDemo}
            />
            {article.city && (
              <span className="text-xs font-display text-[#4E605D] dark:text-[#8FA6A2] break-words">
                <span aria-hidden="true">· </span>
                {article.city}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {showProgressBar && (
              <span className="font-mono-tabular text-[11px] font-semibold text-[#07524C] dark:text-[#C9A24B]">
                {savedProgress >= 95 ? 'Read' : `${savedProgress}% read`}
              </span>
            )}
            <SaveForSundayButton slug={article.slug} compact />
          </div>
        </div>
      </article>
    ) : (
      <article
        className={`group flex nn-glass nn-card-interactive rounded-xl overflow-hidden ${
          compactTablet
            ? 'flex-row lg:flex-col items-stretch gap-3 md:gap-3.5 lg:gap-0 p-2.5 md:p-3 lg:p-3.5 h-full'
            : horizontalMobile
              ? 'flex-row md:flex-col items-stretch gap-3.5 md:gap-0 p-3 md:p-5 h-full'
              : denseOnMobile
                ? 'flex-col p-3.5 md:p-5'
                : 'flex-col p-4 sm:p-5'
        }`}
      >
        {article.heroImage && (
          <Link
            to={`/stories/${article.slug}`}
            className={`relative block overflow-hidden rounded-xl bg-[#E4ECE9] dark:bg-[#071716] shrink-0 ${
              compactTablet
                ? 'w-[88px] min-h-[78px] sm:w-[100px] md:w-[116px] md:min-h-[88px] lg:w-full lg:min-h-0 lg:aspect-[2/1] mb-0 lg:mb-2'
                : horizontalMobile
                  ? 'w-[100px] min-h-[92px] sm:w-[116px] md:w-full md:min-h-0 md:aspect-[4/3] mb-0 md:mb-4'
                  : denseOnMobile
                    ? 'aspect-[16/10] md:aspect-[4/3] mb-2.5 md:mb-4'
                    : 'aspect-[4/3] mb-4'
            }`}
          >
            <EditorialImage
              src={article.heroImage}
              alt={article.imageAlt || article.title}
              width={1200}
              height={900}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              fallbackLabel={department?.name}
            />
            {showProgressBar && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-1 bg-[#C9D5D1] dark:bg-[#1F3B38]"
              >
                <span
                  className="block h-full bg-[#C9A24B] rounded-r-full"
                  style={{ width: `${Math.min(100, savedProgress)}%` }}
                />
              </span>
            )}
          </Link>
        )}
        <div
          className={
            compactTablet || horizontalMobile
              ? 'min-w-0 flex-1 flex flex-col justify-between'
              : 'min-w-0 w-full flex-1 flex flex-col justify-between'
          }
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-w-0">
              <DepartmentLabel
                department={department}
                slug={article.departmentSlug}
                franchise={article.franchise}
              />
              {(article.city || article.voiceNote || article.accessTier === 'members') && (
                <span className="inline-flex flex-wrap items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#4E605D] dark:text-[#8FA6A2] max-w-full">
                  {article.accessTier === 'members' && (
                    <span className="rounded-md px-1.5 py-0.5 bg-[#C9A24B] text-[#0C1F1E] font-extrabold">
                      Members
                    </span>
                  )}
                  {article.voiceNote && (
                    <Volume2 className="w-3 h-3 text-[#07524C] dark:text-[#C9A24B]" aria-hidden="true" />
                  )}
                  {article.city && (
                    <span
                      className={
                        compactTablet
                          ? 'hidden lg:inline truncate max-w-[140px]'
                          : horizontalMobile
                            ? 'hidden sm:inline truncate max-w-[140px]'
                            : 'truncate max-w-[160px]'
                      }
                    >
                      {article.city}
                    </span>
                  )}
                </span>
              )}
            </div>
            <h3
              className={`font-display font-bold leading-[1.16] text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#C9A24B] transition-colors text-balance break-words ${
                compactTablet
                  ? 'mt-1 lg:mt-1.5 text-sm md:text-[15px] lg:text-base line-clamp-2'
                  : horizontalMobile
                    ? 'mt-1.5 md:mt-2.5 text-[15px] md:text-xl line-clamp-2 md:line-clamp-none'
                    : denseOnMobile
                      ? 'mt-2 md:mt-2.5 text-[15px] md:text-xl'
                      : `mt-2.5 ${variant === 'feature' ? 'text-xl sm:text-2xl' : 'text-lg'}`
              }`}
            >
              <Link to={`/stories/${article.slug}`}>{article.title}</Link>
            </h3>
            <p
              className={`font-serif-body text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words ${
                compactTablet
                  ? 'hidden md:block mt-1 text-xs md:line-clamp-1'
                  : horizontalMobile
                    ? 'hidden md:block mt-2 text-[15px] line-clamp-3'
                    : denseOnMobile
                      ? 'mt-1.5 md:mt-2 text-[13px] md:text-[15px] line-clamp-2 md:line-clamp-3'
                      : 'mt-2 text-[15px] line-clamp-3'
              }`}
            >
              {article.deck}
            </p>
          </div>
          <div
            className={`flex flex-wrap items-center justify-between gap-2 min-w-0 ${
              compactTablet
                ? 'mt-1.5 lg:mt-2 lg:pt-1.5'
                : horizontalMobile
                  ? 'mt-2 md:mt-3 md:pt-2'
                  : 'mt-3 pt-2'
            }`}
          >
            <MetaLine
              authorName={article.authorName}
              authorSlug={article.authorSlug}
              date={article.publishedAt}
              readingTime={article.readingTimeMinutes}
              issueNumber={compactTablet || horizontalMobile ? undefined : article.issueNumber}
              isDemo={article.isDemo}
            />
            <div className="flex items-center gap-2 shrink-0">
              {showProgressBar && (
                <span className="font-mono-tabular text-[11px] font-semibold text-[#07524C] dark:text-[#C9A24B]">
                  {savedProgress >= 95 ? 'Read' : `${savedProgress}% read`}
                </span>
              )}
              <SaveForSundayButton slug={article.slug} compact />
            </div>
          </div>
        </div>
      </article>
    );

  if (scrollReveal) {
    return <ScrollCard className="h-full">{cardContent}</ScrollCard>;
  }

  return cardContent;
}

// ---------- Pull Quote (Mango Highlight + Ink Text, works on any background) ----------
export function PullQuote({
  quote,
  articleSlug,
  articleTitle,
}: {
  quote: string;
  articleSlug?: string;
  articleTitle?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [savedLine, setSavedLine] = useState(false);

  const handleCopy = async () => {
    try {
      const credit = articleTitle ? ` — ${articleTitle} (Nervy Noise)` : ' — Nervy Noise';
      await navigator.clipboard.writeText(`“${quote}”${credit}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSave = () => {
    if (!articleSlug) return;
    saveLocalQuoteHighlight({
      slug: articleSlug,
      title: articleTitle || 'Nervy Noise Essay',
      quote,
    });
    setSavedLine(true);
    window.setTimeout(() => setSavedLine(false), 2000);
  };

  return (
    <ScrollCard>
      <figure className="my-10 nn-card-solid border border-[#C9D5D1] dark:border-[#1F3B38] border-l-4 border-l-[#DC3322] dark:border-l-[#FF5A45] rounded-xl p-5 sm:p-7 relative overflow-hidden">
        <div className="flex items-center gap-2 mb-3">
          <span aria-hidden="true" className="inline-block w-5 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
          <span className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#4E605D] dark:text-[#8FA6A2]">
            Highlighted Line
          </span>
        </div>
        <blockquote className="font-serif-body italic text-lg sm:text-2xl leading-[1.55] text-[#0C1F1E] text-balance break-words">
          <span className="rounded-md bg-[#C9A24B] text-[#0C1F1E] px-2 py-0.5 box-decoration-clone">
            {quote}
          </span>
        </blockquote>
        <div className="no-print mt-4 flex flex-wrap items-center gap-4 text-[11px] font-display font-bold uppercase tracking-[0.12em] text-[#4E605D] dark:text-[#8FA6A2]">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-[#07524C] dark:text-[#C9A24B] hover:underline decoration-[#DC3322] dark:hover:decoration-[#FF5A45] decoration-2 underline-offset-4 transition-colors"
          >
            {copied ? <Check className="w-3 h-3" aria-hidden="true" /> : <Copy className="w-3 h-3" aria-hidden="true" />}
            <span>{copied ? 'Quote Copied' : 'Copy Quote'}</span>
          </button>
          {articleSlug && (
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 text-[#07524C] dark:text-[#C9A24B] hover:underline decoration-[#DC3322] dark:hover:decoration-[#FF5A45] decoration-2 underline-offset-4 transition-colors"
            >
              <Bookmark className="w-3 h-3" aria-hidden="true" />
              <span>{savedLine ? 'Saved to Marginalia' : 'Save Line to Shelf'}</span>
            </button>
          )}
        </div>
      </figure>
    </ScrollCard>
  );
}

// ---------- Verdict Score Card (Petrol section accent + Antique Gold /10 score badge + Full Review CTA) ----------
export function VerdictScoreCard({
  review,
  scrollReveal = false,
}: {
  review: Review;
  scrollReveal?: boolean;
}) {
  const reviewPath = `/reviews/${review.slug}`;
  const card = (
    <article className="nn-glass nn-card-interactive rounded-xl p-4 sm:p-6 flex flex-col justify-between overflow-hidden h-full">
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 text-[11px] font-display font-bold uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] break-words">
            {review.subjectType} · {review.creator}
          </div>
          <div className="shrink-0 rounded-xl px-2.5 py-1 bg-[#C9A24B] text-[#0C1F1E] font-mono-tabular shadow-sm">
            <span className="font-display font-extrabold text-xl sm:text-2xl">
              {review.score.toFixed(1)}
            </span>
            <span className="text-xs font-bold opacity-85"> / 10</span>
          </div>
        </div>
        <h3 className="mt-2.5 sm:mt-3 font-display text-base sm:text-lg font-bold leading-snug text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
          <Link
            to={reviewPath}
            className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
          >
            {review.title}
          </Link>
        </h3>
        <p className="mt-1.5 sm:mt-2 font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed line-clamp-3 sm:line-clamp-none break-words">
          {review.verdictSummary}
        </p>
      </div>
      <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-[#C9D5D1] dark:border-[#1F3B38] space-y-3 min-w-0">
        {review.standoutLine && (
          <p className="font-serif-body italic text-xs text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            Standout: {review.standoutLine}
          </p>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-[11px] font-medium text-[#4E605D] dark:text-[#8FA6A2] truncate">
            {review.authorName}
          </span>
          <Link
            to={reviewPath}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-[11px] font-bold uppercase tracking-[0.12em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <span>Read Full Review</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );

  if (scrollReveal) {
    return <ScrollCard className="h-full">{card}</ScrollCard>;
  }

  return card;
}

// ---------- Ranking List (Red Section Color + Previous Rankings Archive) ----------
export function RankingListCard({
  ranking,
  previousRankings = [],
  archiveLinkTo,
  compactTablet = false,
  compactRows = false,
  scrollReveal = true,
  fullHeight = false,
}: {
  ranking: Ranking;
  previousRankings?: Ranking[];
  archiveLinkTo?: string;
  compactTablet?: boolean;
  compactRows?: boolean;
  scrollReveal?: boolean;
  fullHeight?: boolean;
}) {
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [showAllOnTablet, setShowAllOnTablet] = useState(false);

  const activeRanking =
    previousRankings.find((r) => r.id === selectedArchiveId) || ranking;
  const isViewingArchive = activeRanking.id !== ranking.id;
  const hasCollapsedTabletEntries = (compactTablet || compactRows) && activeRanking.entries.length > 3;
  const denseMode = compactTablet || compactRows;

  const rankingCard = (
    <div
      className={`nn-glass rounded-xl overflow-hidden ${
        denseMode ? 'p-4 md:p-4 lg:p-5' : 'p-4 sm:p-7'
      } ${fullHeight ? 'h-full flex flex-col justify-between' : ''}`}
    >
      <div>
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="inline-block max-w-full rounded-lg px-2.5 py-0.5 bg-[#DC3322] text-[#FFFFFF] text-[10.5px] sm:text-[11px] font-display font-bold uppercase tracking-[0.12em] sm:tracking-[0.14em] break-words">
          {isViewingArchive ? 'Previous Ranking' : 'The Rankings'}
        </div>
        {(previousRankings.length > 0 || archiveLinkTo) && (
          <div className="flex flex-wrap items-center gap-2 max-w-full">
            {isViewingArchive && (
              <button
                type="button"
                onClick={() => setSelectedArchiveId(null)}
                className="rounded-lg px-2.5 sm:px-3 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider min-h-[40px] whitespace-nowrap"
              >
                ← Current
              </button>
            )}
            {previousRankings.length > 0 ? (
              <button
                type="button"
                aria-expanded={archiveOpen}
                onClick={() => setArchiveOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-2 bg-[#F6F2EA]/75 dark:bg-[#102826]/75 text-[#07524C] dark:text-[#C9A24B] hover:underline decoration-[#DC3322] dark:hover:decoration-[#FF5A45] decoration-2 underline-offset-4 font-display text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider transition-colors min-h-[40px] whitespace-nowrap"
              >
                <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Previous Rankings ({previousRankings.length})</span>
              </button>
            ) : archiveLinkTo ? (
              <Link
                to={archiveLinkTo}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-2 bg-[#F6F2EA]/75 dark:bg-[#102826]/75 text-[#07524C] dark:text-[#C9A24B] hover:underline decoration-[#DC3322] dark:hover:decoration-[#FF5A45] decoration-2 underline-offset-4 font-display text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider transition-colors min-h-[40px] whitespace-nowrap"
              >
                <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Previous Rankings</span>
              </Link>
            ) : null}
          </div>
        )}
      </div>

      {archiveOpen && previousRankings.length > 0 && (
        <div className="mt-3 p-3 rounded-xl bg-[#F6F2EA]/85 dark:bg-[#071716]/75 space-y-1.5 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
              Select an archived list
            </span>
            {archiveLinkTo && (
              <Link
                to={archiveLinkTo}
                className="font-display text-[10px] font-bold uppercase tracking-[0.12em] editorial-link whitespace-nowrap"
              >
                All Rankings →
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedArchiveId(null);
              setArchiveOpen(false);
            }}
            className={`w-full text-left rounded-lg px-3 py-2 font-display text-xs font-semibold transition-colors min-h-[40px] flex items-center justify-between gap-2 overflow-hidden ${
              !isViewingArchive
                ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E]'
                : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#E4ECE9]/70 dark:hover:bg-[#102826]/70'
            }`}
          >
            <span className="min-w-0 truncate">{ranking.title}</span>
            <span className="text-[10px] uppercase tracking-wider shrink-0 opacity-85">Current</span>
          </button>
          {previousRankings.map((prev) => {
            const active = prev.id === activeRanking.id;
            return (
              <button
                key={prev.id}
                type="button"
                onClick={() => {
                  setSelectedArchiveId(prev.id);
                  setArchiveOpen(false);
                }}
                className={`w-full text-left rounded-lg px-3 py-2 font-display text-xs font-semibold transition-colors min-h-[40px] flex items-center justify-between gap-2 overflow-hidden ${
                  active
                    ? 'bg-[#DC3322] text-[#FFFFFF]'
                    : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#E4ECE9]/70 dark:hover:bg-[#102826]/70'
                }`}
              >
                <span className="min-w-0 truncate">{prev.title}</span>
                <span className="font-mono-tabular text-[10px] shrink-0 opacity-85">
                  {prev.publishedAt}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <h3
        className={`mt-2.5 font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words ${
          denseMode ? 'text-lg sm:text-xl leading-snug' : 'text-xl sm:text-2xl'
        }`}
      >
        {activeRanking.title}
      </h3>
      <p
        className={`mt-1 font-serif-body text-[#4E605D] dark:text-[#8FA6A2] break-words ${
          compactRows
            ? 'text-xs sm:text-sm line-clamp-1'
            : compactTablet
              ? 'text-xs lg:text-sm md:line-clamp-2 lg:line-clamp-none'
              : 'sm:mt-2 text-sm'
        }`}
      >
        {activeRanking.deck}
      </p>
      <ol
        className={`${
          denseMode ? 'mt-2.5 sm:mt-3' : 'mt-4 sm:mt-6'
        } divide-y divide-[#0C1F1E]/12 dark:divide-[#E6EFEC]/12`}
      >
        {activeRanking.entries.map((entry, idx) => (
          <li
            key={entry.rank}
            className={`${
              hasCollapsedTabletEntries && !showAllOnTablet && idx >= 3
                ? compactRows
                  ? 'hidden'
                  : 'hidden lg:flex'
                : 'flex'
            } ${
              denseMode ? 'py-2 lg:py-2.5 gap-2.5 sm:gap-3' : 'py-3 sm:py-4 gap-3 sm:gap-4'
            } px-1.5 -mx-1.5 sm:px-2 sm:-mx-2 rounded-xl hover:bg-[#E4ECE9]/60 dark:hover:bg-[#071716]/45 transition-colors items-start`}
          >
            <span
              className={`font-mono-tabular font-extrabold text-[#DC3322] dark:text-[#FF5A45] shrink-0 ${
                denseMode ? 'text-lg w-6 sm:w-7' : 'text-xl sm:text-2xl w-7 sm:w-8'
              }`}
            >
              {String(entry.rank).padStart(2, '0')}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-1.5 sm:gap-2 min-w-0">
                <h4
                  className={`font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words min-w-0 ${
                    denseMode ? 'text-sm leading-snug' : 'text-[15px] sm:text-base'
                  }`}
                >
                  {entry.title}
                </h4>
                <span className="text-[10px] sm:text-[11px] font-display uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] break-words">
                  {entry.subtitle}
                </span>
              </div>
              <p
                className={`mt-0.5 font-serif-body text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words ${
                  compactRows
                    ? 'text-xs line-clamp-1'
                    : compactTablet
                      ? 'text-xs lg:text-sm md:line-clamp-1 lg:line-clamp-none'
                      : 'text-xs sm:text-sm'
                }`}
              >
                {entry.note}
              </p>
            </div>
          </li>
        ))}
      </ol>

      {hasCollapsedTabletEntries && (
        <div
          className={`${
            compactRows ? 'flex' : 'hidden md:flex lg:hidden'
          } items-center justify-between gap-3 mt-2.5 pt-2 border-t border-[#0C1F1E]/14 dark:border-[#E6EFEC]/14`}
        >
          <button
            type="button"
            aria-expanded={showAllOnTablet}
            onClick={() => setShowAllOnTablet((prev) => !prev)}
            className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B] hover:underline decoration-[#DC3322] dark:hover:decoration-[#FF5A45] transition-colors min-h-[36px] inline-flex items-center"
          >
            {showAllOnTablet
              ? 'Show top 3 ↑'
              : `Show all ${activeRanking.entries.length} entries ↓`}
          </button>
          {archiveLinkTo && (
            <Link
              to={archiveLinkTo}
              className="editorial-link font-display text-[11px] font-bold uppercase tracking-[0.12em] whitespace-nowrap"
            >
              Full Index →
            </Link>
          )}
        </div>
      )}
      </div>
    </div>
  );

  if (scrollReveal) {
    return <ScrollCard className={fullHeight ? 'h-full w-full' : ''}>{rankingCard}</ScrollCard>;
  }

  return rankingCard;
}

// ---------- Interactive Poll Widget (Marigold Highlight Bar + Previous Polls Archive) ----------
export function PollWidget({
  poll,
  onVoted,
  previousPolls = [],
  archiveLinkTo,
  fullHeight = false,
}: {
  poll: Poll;
  onVoted: (updated: Poll) => void;
  previousPolls?: Poll[];
  archiveLinkTo?: string;
  fullHeight?: boolean;
}) {
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const activePoll = previousPolls.find((p) => p.id === selectedArchiveId) || poll;
  const isViewingArchive = activePoll.id !== poll.id;

  const [votedMap, setVotedMap] = useState<Record<string, string | null>>({});
  const selected = useMemo(() => {
    if (activePoll.id in votedMap) return votedMap[activePoll.id];
    try {
      return window.localStorage.getItem(`nn-poll-${activePoll.id}`);
    } catch {
      return null;
    }
  }, [activePoll.id, votedMap]);
  const [submitting, setSubmitting] = useState(false);

  const totalVotes = activePoll.options.reduce((sum, opt) => sum + opt.votes, 0);
  const showResults = Boolean(selected) || activePoll.status !== 'active';

  const handleVote = async (optionId: string) => {
    if (selected || submitting || activePoll.status !== 'active') return;
    setSubmitting(true);
    try {
      const updated = await voteOnPoll(activePoll, optionId);
      setVotedMap((prev) => ({ ...prev, [activePoll.id]: optionId }));
      try {
        window.localStorage.setItem(`nn-poll-${activePoll.id}`, optionId);
      } catch {
        // ignore
      }
      onVoted(updated);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollCard className={fullHeight ? 'h-full w-full' : ''}>
      <div className={`nn-glass rounded-xl p-4 sm:p-6 overflow-hidden ${fullHeight ? 'h-full flex flex-col justify-between' : ''}`}>
        <div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] min-w-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span>{isViewingArchive ? 'Previous Poll' : 'Reader Pulse'}</span>
            {activePoll.isDemo && (
              <span className="rounded-md px-2 py-0.5 bg-[#C9A24B] text-[#0C1F1E]">Archive Poll</span>
            )}
          </div>
          {(previousPolls.length > 0 || archiveLinkTo) && (
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {isViewingArchive && (
                <button
                  type="button"
                  onClick={() => setSelectedArchiveId(null)}
                  className="rounded-lg px-2.5 sm:px-3 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] text-[10px] sm:text-[10.5px] font-bold uppercase tracking-wider min-h-[40px] whitespace-nowrap"
                >
                  ← Live Poll
                </button>
              )}
              {previousPolls.length > 0 ? (
                <button
                  type="button"
                  aria-expanded={archiveOpen}
                  onClick={() => setArchiveOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-2 bg-[#F6F2EA]/75 dark:bg-[#102826]/75 text-[#07524C] dark:text-[#C9A24B] hover:underline decoration-[#DC3322] dark:hover:decoration-[#FF5A45] decoration-2 underline-offset-4 text-[10px] sm:text-[10.5px] font-bold uppercase tracking-wider transition-colors min-h-[40px] whitespace-nowrap"
                >
                  <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Previous Polls ({previousPolls.length})</span>
                </button>
              ) : archiveLinkTo ? (
                <Link
                  to={archiveLinkTo}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-2 bg-[#F6F2EA]/75 dark:bg-[#102826]/75 text-[#07524C] dark:text-[#C9A24B] hover:underline decoration-[#DC3322] dark:hover:decoration-[#FF5A45] decoration-2 underline-offset-4 text-[10px] sm:text-[10.5px] font-bold uppercase tracking-wider transition-colors min-h-[40px] whitespace-nowrap"
                >
                  <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Previous Polls</span>
                </Link>
              ) : null}
            </div>
          )}
        </div>

        {archiveOpen && previousPolls.length > 0 && (
          <div className="mt-3 p-3 rounded-xl bg-[#F6F2EA]/85 dark:bg-[#071716]/75 space-y-1.5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                Previous Poll Archive
              </span>
              {archiveLinkTo && (
                <Link
                  to={archiveLinkTo}
                  className="font-display text-[10px] font-bold uppercase tracking-[0.12em] editorial-link whitespace-nowrap"
                >
                  Open Mailroom →
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedArchiveId(null);
                setArchiveOpen(false);
              }}
              className={`w-full text-left rounded-lg px-3 py-2 font-display text-xs font-semibold transition-colors min-h-[40px] flex items-center justify-between gap-2 overflow-hidden ${
                !isViewingArchive
                  ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E]'
                  : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#E4ECE9]/70 dark:hover:bg-[#102826]/70'
              }`}
            >
              <span className="min-w-0 truncate">{poll.question}</span>
              <span className="text-[10px] uppercase tracking-wider shrink-0 opacity-85">Live</span>
            </button>
            {previousPolls.map((prev) => {
              const active = prev.id === activePoll.id;
              return (
                <button
                  key={prev.id}
                  type="button"
                  onClick={() => {
                    setSelectedArchiveId(prev.id);
                    setArchiveOpen(false);
                  }}
                  className={`w-full text-left rounded-lg px-3 py-2 font-display text-xs font-semibold transition-colors min-h-[40px] flex items-center justify-between gap-2 overflow-hidden ${
                    active
                      ? 'bg-[#DC3322] text-[#FFFFFF]'
                      : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#E4ECE9]/70 dark:hover:bg-[#102826]/70'
                  }`}
                >
                  <span className="min-w-0 truncate">{prev.question}</span>
                  <span className="text-[10px] uppercase tracking-wider shrink-0 opacity-85">
                    {prev.status}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <h3 className="mt-2 font-display text-base sm:text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words">
          {activePoll.question}
        </h3>
        <div className="mt-3.5 sm:mt-4 space-y-2 sm:space-y-2.5" role="group" aria-label={`Poll: ${activePoll.question}`}>
          {activePoll.options.map((opt) => {
            const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
            const isChosen = selected === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isChosen}
                disabled={Boolean(selected) || submitting || activePoll.status !== 'active'}
                onClick={() => handleVote(opt.id)}
                className={`w-full text-left relative overflow-hidden rounded-xl border px-3.5 sm:px-4 py-2.5 sm:py-3 transition-all duration-150 min-h-[44px] ${
                  isChosen
                    ? 'border-[#07524C] dark:border-[#C9A24B] bg-[#F6F2EA]/90 dark:bg-[#071716]/85 shadow-sm'
                    : 'border-[#0C1F1E]/24 dark:border-[#E6EFEC]/22 hover:border-[#07524C] dark:hover:border-[#C9A24B] bg-[#F6F2EA]/75 dark:bg-[#071716]/65'
                }`}
              >
                {showResults && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: pct / 100 }}
                    transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                    style={{ originX: 0 }}
                    className="absolute inset-0 rounded-xl bg-[#C9A24B]/55 dark:bg-[#C9A24B]/35"
                  />
                )}
                <div className="relative flex items-center justify-between gap-2.5 min-w-0">
                  <span className="min-w-0 flex-1 font-display text-sm font-medium text-[#0C1F1E] dark:text-[#E6EFEC] flex items-center gap-2 text-left leading-snug break-words">
                    {isChosen && (
                      <Check
                        className="w-3.5 h-3.5 shrink-0 text-[#07524C] dark:text-[#C9A24B]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="min-w-0 break-words">{opt.label}</span>
                  </span>
                  {showResults && (
                    <span className="rounded-md px-1.5 py-0.5 bg-[#C9A24B] text-[#0C1F1E] font-mono-tabular text-xs font-bold shrink-0">
                      {pct}%
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
        </div>
        <p className="mt-4 pt-3 border-t border-[#0C1F1E]/10 dark:border-[#E6EFEC]/10 font-mono-tabular text-xs text-[#4E605D] dark:text-[#8FA6A2]">
          {showResults
            ? `${totalVotes} recorded ${totalVotes === 1 ? 'response' : 'responses'}${
                activePoll.status !== 'active' ? ' · Closed Poll' : ''
              }`
            : 'Select an option to view live results'}
        </p>
      </div>
    </ScrollCard>
  );
}

// ---------- Newsletter Form ----------
const CADENCE_LABELS: Record<NewsletterCadence, string> = {
  sunday_dispatch: 'Sunday Dispatch (Weekly)',
  fiction_drops: 'Fiction Drops & Serials',
  issue_alerts: 'Issue Alerts Only',
};

export function NewsletterForm({
  compact = false,
  compactOnMobile = false,
  showCadenceSelector = false,
  defaultCadence = 'sunday_dispatch',
  onSubscribed,
}: {
  compact?: boolean;
  compactOnMobile?: boolean;
  showCadenceSelector?: boolean;
  defaultCadence?: LocalNewsletterSubscriber['cadence'];
  onSubscribed?: (subscriber: LocalNewsletterSubscriber) => void;
}) {
  const { user } = useAuth();
  const baseId = useId();
  const nameId = `${baseId}-name`;
  const emailId = `${baseId}-email`;
  const cadenceId = `${baseId}-cadence`;

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [cadence, setCadence] = useState<NewsletterCadence>(defaultCadence);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [confirmedSubscriber, setConfirmedSubscriber] =
    useState<LocalNewsletterSubscriber | null>(null);
  const didPrefillRef = useRef(false);

  useEffect(() => {
    setCadence(defaultCadence);
  }, [defaultCadence]);

  useEffect(() => {
    if (didPrefillRef.current || !user?.email) return;
    setEmail((prev) => prev || user.email || '');
    setName((prev) => prev || user.displayName || '');
    didPrefillRef.current = true;
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    if (!email.trim()) {
      setStatus('error');
      setMessage('Please enter your email address.');
      return;
    }
    if (!consent) {
      setStatus('error');
      setMessage('Please tick the editorial dispatch consent checkbox.');
      return;
    }
    setStatus('submitting');
    try {
      const activeCadence = showCadenceSelector ? cadence : defaultCadence;
      const result = await subscribeNewsletter({
        email,
        name,
        consentAccepted: consent,
        honeypot,
        cadence: activeCadence,
        uid: user?.uid,
      });
      setStatus('success');
      setConfirmedSubscriber(result.subscriber);
      setMessage(
        result.provider === 'webhook'
          ? 'Subscribed to Nervy Noise dispatches and synced with our mail provider.'
          : result.firestoreSaved
            ? 'Subscribed to Nervy Noise dispatches and saved to the editorial list.'
            : 'Subscription saved locally in your browser dispatch list.'
      );
      setEmail('');
      setName('');
      setConsent(false);
      onSubscribed?.(result.subscriber);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Subscription failed. Try again.');
    }
  };

  if (status === 'success' && confirmedSubscriber) {
    return (
      <div
        role="status"
        className="rounded-xl border border-[#07524C]/35 dark:border-[#C9A24B]/40 bg-[#F6F2EA]/85 dark:bg-[#071716]/75 p-4 sm:p-5 space-y-3 overflow-hidden min-w-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-[10px] font-bold uppercase tracking-[0.14em]">
            <Check className="w-3 h-3" aria-hidden="true" />
            Dispatch Confirmed
          </span>
          <span className="font-mono-tabular text-[11px] font-semibold text-[#07524C] dark:text-[#C9A24B]">
            {CADENCE_LABELS[confirmedSubscriber.cadence]}
          </span>
        </div>

        <div className="space-y-1 min-w-0">
          <p className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-all">
            {confirmedSubscriber.email}
          </p>
          <p className="font-serif-body text-xs sm:text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
            {message}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-display">
          <button
            type="button"
            onClick={() => {
              setStatus('idle');
              setConfirmedSubscriber(null);
              setMessage('');
            }}
            className="editorial-link font-bold uppercase tracking-wider min-h-[36px]"
          >
            Subscribe Another Email
          </button>
          <Link
            to={user ? '/account?tab=newsletter' : '/dispatch'}
            className="font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B] min-h-[36px] inline-flex items-center"
          >
            {user ? 'Manage in Account →' : 'Dispatch Preview →'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      {/* Hidden anti-spam honeypot */}
      <input
        type="text"
        name="website_url"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />
      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {!compact && (
          <div className={compactOnMobile ? 'hidden sm:block' : ''}>
            <label htmlFor={nameId} className="sr-only">
              Your name
            </label>
            <input
              id={nameId}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name (optional)"
              maxLength={120}
              className="nn-input w-full px-4 py-3 font-display text-sm text-[#0C1F1E] dark:text-[#E6EFEC] placeholder:text-[#4E605D] dark:placeholder:text-[#8FA6A2]"
            />
          </div>
        )}
        <div className={compact ? '' : 'sm:col-span-1'}>
          <label htmlFor={emailId} className="sr-only">
            Email address
          </label>
          <input
            id={emailId}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            maxLength={200}
            className="nn-input w-full px-4 py-3 font-display text-sm text-[#0C1F1E] dark:text-[#E6EFEC] placeholder:text-[#4E605D] dark:placeholder:text-[#8FA6A2]"
          />
        </div>
      </div>

      {showCadenceSelector && (
        <div className="min-w-0">
          <label
            htmlFor={cadenceId}
            className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2] mb-1"
          >
            Dispatch Frequency
          </label>
          <select
            id={cadenceId}
            value={cadence}
            onChange={(e) => setCadence(e.target.value as NewsletterCadence)}
            className="nn-input w-full rounded-xl px-3.5 py-2.5 font-display text-xs font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[42px]"
          >
            <option value="sunday_dispatch">Sunday Dispatch (Weekly)</option>
            <option value="fiction_drops">Fiction Drops &amp; Serials</option>
            <option value="issue_alerts">Issue Alerts Only</option>
          </select>
        </div>
      )}

      <label className="flex items-start gap-2.5 cursor-pointer text-xs font-serif-body text-[#4E605D] dark:text-[#8FA6A2]">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 accent-[#DC3322] dark:accent-[#FF5A45] w-4 h-4 rounded shrink-0"
        />
        <span>
          Send me new essays, curated issues, and editorial notes from Nervy Noise. Unsubscribe
          anytime.
        </span>
      </label>

      <button
        type="submit"
        disabled={status === 'submitting'}
        className={`rounded-xl inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#07524C] hover:text-[#F6F2EA] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm hover:shadow-md transition-all active:scale-[0.98] disabled:opacity-50 min-h-[44px] ${
          compactOnMobile ? 'w-full sm:w-auto' : ''
        }`}
      >
        <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status === 'submitting' ? 'Subscribing...' : 'Subscribe to Dispatch'}</span>
        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      </button>

      {message && status === 'error' && (
        <p
          role="alert"
          className="text-xs font-display font-semibold break-words max-w-full inline-block rounded-lg px-2.5 py-1 bg-[#DC3322] text-[#FFFFFF]"
        >
          {message}
        </p>
      )}
    </form>
  );
}

// ---------- Interactive Designed Magazine PDF Button ----------
export function IssuePdfButton({
  issue,
  label = 'Download PDF',
  loadingLabel = 'Preparing PDF...',
  className = '',
  showIcon = true,
}: {
  issue: Issue;
  label?: string;
  loadingLabel?: string;
  className?: string;
  showIcon?: boolean;
}) {
  const { articles, departments, reviews, rankings } = usePublicationData();
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadDesignedIssuePdf({
        issue,
        articles,
        departments,
        reviews,
        rankings,
      });
    } catch (err) {
      console.error('Issue PDF download failed:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={downloading}
      aria-busy={downloading}
      className={className}
    >
      {showIcon &&
        (downloading ? (
          <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ))}
      <span>{downloading ? loadingLabel : label}</span>
    </button>
  );
}

// ---------- Issue Cover Card (Opens Continuous Flowing Web Magazine + Full Designed PDF) ----------
export function IssueCoverCard({
  issue,
  scrollReveal = false,
}: {
  issue: Issue;
  scrollReveal?: boolean;
}) {
  const card = (
    <div className="group nn-glass nn-card-interactive rounded-xl p-3 sm:p-5 flex flex-row sm:flex-col items-stretch gap-3.5 sm:gap-0 overflow-hidden h-full">
      <Link
        to={`/issues/${issue.number}/read`}
        aria-label={`Open Issue ${issue.number}: ${issue.title} web magazine`}
        className="block w-[92px] sm:w-full shrink-0 aspect-[3/4] overflow-hidden rounded-xl bg-[#E4ECE9] dark:bg-[#071716]"
      >
        <EditorialImage
          src={issue.coverImage}
          alt={`Cover artwork for Issue ${issue.number}: ${issue.title}`}
          width={900}
          height={1200}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          fallbackLabel={`Issue ${issue.number}`}
        />
      </Link>
      <div className="min-w-0 flex-1 flex flex-col justify-between sm:block">
        <div className="min-w-0">
          <div className="sm:mt-4 flex flex-wrap items-center justify-between gap-1.5 min-w-0">
            <PublicationStamp issueNumber={issue.number} />
            {issue.isDemo && (
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B]">
                Preview Edition
              </span>
            )}
          </div>
          <h3 className="mt-2 sm:mt-3 font-display text-base sm:text-xl font-bold leading-snug text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            <Link
              to={`/issues/${issue.number}/read`}
              className="hover:text-[#07524C] dark:hover:text-[#C9A24B] hover:underline decoration-[#DC3322] dark:hover:decoration-[#FF5A45] decoration-2 underline-offset-4 transition-colors"
            >
              {issue.title}
            </Link>
          </h3>
          <p className="mt-1 font-serif-body italic text-xs sm:text-sm text-[#4E605D] dark:text-[#8FA6A2] line-clamp-2 sm:line-clamp-none break-words">
            {issue.theme}
          </p>
        </div>
        <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-2 sm:gap-2.5 min-w-0">
          <Link
            to={`/issues/${issue.number}/read`}
            className="rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-[11px] sm:text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] min-h-[40px] inline-flex items-center whitespace-nowrap"
          >
            Read Magazine
          </Link>
          <IssuePdfButton
            issue={issue}
            label="PDF"
            loadingLabel="PDF..."
            className="rounded-xl px-3 sm:px-3.5 py-2 sm:py-2.5 border border-[#0C1F1E]/25 dark:border-[#E6EFEC]/22 bg-[#F6F2EA]/70 dark:bg-[#071716]/65 font-display text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B] hover:border-[#DC3322] hover:text-[#DC3322] dark:hover:border-[#FF5A45] dark:hover:text-[#FF5A45] transition-colors min-h-[40px] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
          />
          <Link
            to={`/issues/${issue.number}`}
            className="px-1.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors whitespace-nowrap"
          >
            Index
          </Link>
        </div>
      </div>
    </div>
  );

  if (scrollReveal) {
    return <ScrollCard className="h-full">{card}</ScrollCard>;
  }

  return card;
}

// ---------- Empty State with Nervy Noise Mark ----------
export function EditorialEmptyState({
  eyebrow = 'Nothing in This Frequency',
  title,
  description,
  mark = 'n',
  onReset,
  resetLabel = 'Reset Filters',
  actionTo,
  actionLabel,
  compact = false,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  mark?: 'n' | 'nn';
  onReset?: () => void;
  resetLabel?: string;
  actionTo?: string;
  actionLabel?: string;
  compact?: boolean;
}) {
  return (
    <ScrollCard>
      <div
        role="status"
        aria-live="polite"
        className={`nn-glass rounded-xl text-center flex flex-col items-center justify-center overflow-hidden ${
          compact ? 'px-4 sm:px-5 py-7 sm:py-8' : 'px-5 sm:px-6 py-12 sm:py-16'
        }`}
      >
        <div className="mb-4 inline-flex items-center justify-center p-3 rounded-xl border border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 bg-[#F6F2EA]/85 dark:bg-[#071716]/75 shadow-sm">
          {mark === 'nn' ? (
            <NNMonogram className="w-11 h-7" />
          ) : (
            <SingleNMark className="w-7 h-7" />
          )}
        </div>
        <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#07524C] dark:text-[#C9A24B] break-words max-w-full">
          {eyebrow}
        </p>
        <h3
          className={`mt-2 font-display font-extrabold text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words max-w-full ${
            compact ? 'text-lg' : 'text-xl sm:text-2xl'
          }`}
        >
          {title}
        </h3>
        <p className="mt-2 font-serif-body text-sm sm:text-base text-[#4E605D] dark:text-[#8FA6A2] max-w-md leading-relaxed break-words">
          {description}
        </p>
        {(onReset || (actionTo && actionLabel)) && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="rounded-xl px-5 py-2.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] min-h-[44px]"
              >
                {resetLabel}
              </button>
            )}
            {actionTo && actionLabel && (
              <Link
                to={actionTo}
                className="rounded-xl px-5 py-2.5 border border-[#0C1F1E]/25 dark:border-[#E6EFEC]/22 bg-[#F6F2EA]/75 dark:bg-[#071716]/65 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B] underline decoration-[#07524C]/45 dark:decoration-[#C9A24B]/45 underline-offset-4 hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 transition-colors min-h-[44px] inline-flex items-center"
              >
                {actionLabel}
              </Link>
            )}
          </div>
        )}
      </div>
    </ScrollCard>
  );
}

// ---------- Consistent Clearable Search Input ----------
export function ClearableSearchInput({
  id,
  label,
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  inputClassName = '',
  compact = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        className={`w-4 h-4 text-[#4E605D] dark:text-[#8FA6A2] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
          compact ? 'left-3' : 'left-3.5'
        }`}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="searchbox"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`nn-input w-full font-display text-[#0C1F1E] dark:text-[#E6EFEC] placeholder:text-[#4E605D] dark:placeholder:text-[#8FA6A2] ${
          compact
            ? 'pl-9 pr-9 py-2 text-xs font-medium min-h-[40px]'
            : 'pl-10 pr-10 py-3 text-sm font-medium min-h-[44px]'
        } ${inputClassName}`}
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          aria-label={`Clear ${label.toLowerCase()}`}
          className="rounded-lg absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

// ---------- Dismissible Publication Demo Colophon Strip ----------
export function DemoColophonStrip(_props: { hasDemoContent?: boolean }) {
  return null;
}

// ---------- Keyboard-Accessible Filter Button Group (Roving TabIndex + Shared Indicator) ----------
export interface FilterOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

export function AccessibleFilterBar<T extends string = string>({
  label,
  options,
  value,
  onChange,
  accent = 'petrol',
  compact = false,
}: {
  label: string;
  options: readonly FilterOption<T>[];
  value: T;
  onChange: (nextValue: T) => void;
  accent?: 'red' | 'petrol' | 'violet' | 'ink';
  compact?: boolean;
}) {
  const barId = useId();
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hasSelectedMatch = options.some((o) => o.value === value);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const lastIdx = options.length - 1;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIdx = idx === lastIdx ? 0 : idx + 1;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIdx = idx === 0 ? lastIdx : idx - 1;
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIdx = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIdx = lastIdx;
    }
    if (nextIdx !== null && options[nextIdx]) {
      onChange(options[nextIdx].value);
      btnRefs.current[nextIdx]?.focus();
    }
  };

  const activePillColor =
    accent === 'red'
      ? 'bg-[#DC3322] shadow-sm'
      : accent === 'ink'
        ? 'bg-[#0C1F1E] dark:bg-[#E6EFEC] shadow-sm'
        : 'bg-[#07524C] dark:bg-[#C9A24B] shadow-sm';

  const activeTextColor =
    accent === 'red'
      ? 'text-[#FFFFFF] border-transparent'
      : accent === 'ink'
        ? 'text-[#F6F2EA] dark:text-[#071716] border-transparent'
        : 'text-[#F6F2EA] dark:text-[#0C1F1E] border-transparent';

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="min-w-0 max-w-full flex flex-nowrap overflow-x-auto no-scrollbar snap-x items-center gap-2 -mx-1 px-1 pb-0.5 md:mx-0 md:px-0 md:pb-0 md:flex-wrap"
    >
      {options.map((opt, idx) => {
        const isActive = opt.value === value;
        const isFocusable = isActive || (!hasSelectedMatch && idx === 0);
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isFocusable ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative overflow-hidden rounded-xl border font-display font-bold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 snap-start active:scale-[0.98] ${
              compact ? 'px-3 py-1.5 text-[11px] min-h-[38px]' : 'px-3.5 py-2 text-xs min-h-[44px]'
            } ${
              isActive
                ? activeTextColor
                : 'bg-[#F6F2EA]/65 dark:bg-[#102826]/65 border-[#0C1F1E]/22 dark:border-[#E6EFEC]/22 text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={`filter-active-${barId}`}
                transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                aria-hidden="true"
                className={`absolute inset-0 rounded-xl z-0 ${activePillColor}`}
              />
            )}
            <span className="relative z-10">{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={`relative z-10 ml-1.5 font-mono-tabular text-[10px] ${
                  isActive ? 'opacity-95' : 'opacity-85'
                }`}
              >
                ({opt.count})
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
