import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Copy, Share2 } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import { ArticleProse } from '../components/ArticleProse';
import { EchoRule } from '../components/BrandMarks';
import { EchoReveal, ScrollCard } from '../components/EditorialMotion';
import {
  EditorialEmptyState,
  EditorialImage,
  MetaLine,
  VerdictScoreCard,
} from '../components/EditorialPrimitives';
import { useHead } from '../components/SeoHead';

function scoreDescriptor(score: number): string {
  if (score >= 9.0) return 'Essential Benchmark';
  if (score >= 8.0) return 'Highly Recommended';
  if (score >= 7.0) return 'Sharp & Worth Your Time';
  if (score >= 6.0) return 'Uneven But Interesting';
  return 'Falls Short';
}

export function ReviewPage() {
  const { slug } = useParams<{ slug: string }>();
  const { reviews, contributors } = usePublicationData();
  const [copied, setCopied] = useState(false);

  const review = useMemo(() => reviews.find((r) => r.slug === slug), [reviews, slug]);
  const otherReviews = useMemo(
    () => (review ? reviews.filter((r) => r.id !== review.id) : []),
    [reviews, review]
  );
  const author = useMemo(
    () => (review ? contributors.find((c) => c.slug === review.authorSlug) : undefined),
    [contributors, review]
  );

  const wordCount = useMemo(() => {
    if (!review?.body) return 0;
    return review.body.trim().split(/\s+/).filter(Boolean).length;
  }, [review?.body]);
  const readMinutes = Math.max(2, Math.ceil(wordCount / 210));

  useHead({
    title: review ? `${review.title} (${review.score.toFixed(1)}/10) — The Verdict · Nervy Noise` : 'Review Not Found — Nervy Noise',
    description:
      review?.verdictSummary ||
      'Read full critical reviews and scored cultural assessments from Nervy Noise: The Verdict.',
    path: review ? `/reviews/${review.slug}` : '/the-verdict',
    type: review ? 'article' : 'website',
    noIndex: !review,
    jsonLd: review
      ? {
          '@context': 'https://schema.org',
          '@type': 'Review',
          name: review.title,
          reviewBody: review.verdictSummary,
          datePublished: review.publishedAt,
          author: { '@type': 'Person', name: review.authorName },
          itemReviewed: { '@type': 'Thing', name: `${review.title} (${review.creator})` },
          reviewRating: {
            '@type': 'Rating',
            ratingValue: review.score,
            bestRating: 10,
            worstRating: 0,
          },
        }
      : undefined,
  });

  if (!review) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <EditorialEmptyState
          mark="nn"
          eyebrow="404 · Review Unavailable"
          title="This Verdict review could not be found."
          description="It may have moved or been archived. Browse every scored review and cultural index in The Verdict."
          actionTo="/the-verdict"
          actionLabel="Open The Verdict"
        />
      </div>
    );
  }

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `${review.title} — ${review.score.toFixed(1)}/10 | Nervy Noise`,
        text: review.verdictSummary,
        url: shareUrl,
      });
    } catch {
      // ignore cancel
    }
  };

  const scorePercent = Math.max(0, Math.min(100, (review.score / 10) * 100));

  return (
    <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-14 sm:pb-20 space-y-6 sm:space-y-8">
      {/* Breadcrumb & Section Navigation */}
      <nav
        aria-label="Review breadcrumb"
        className="flex flex-wrap items-center justify-between gap-3 text-xs font-display font-bold uppercase tracking-[0.12em]"
      >
        <div className="flex flex-wrap items-center gap-2 text-[#4E605D] dark:text-[#8FA6A2] min-w-0">
          <Link
            to="/the-verdict"
            className="inline-flex items-center gap-1.5 text-[#07524C] dark:text-[#C9A24B] hover:underline underline-offset-4"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>The Verdict</span>
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            to="/series/media-reviews"
            className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
          >
            Media Reviews
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate text-[#0C1F1E] dark:text-[#E6EFEC]">{review.subjectType}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="nn-glass rounded-xl inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B] min-h-[38px]"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#07524C] dark:text-[#C9A24B]" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
          </button>
          {canNativeShare && (
            <button
              type="button"
              onClick={handleShare}
              className="nn-glass rounded-xl inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B] min-h-[38px]"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Share</span>
            </button>
          )}
        </div>
      </nav>

      {/* Hero Scorecard Header */}
      <EchoReveal immediate>
        <header className="nn-glass-petrol rounded-xl border-t-4 border-t-[#DC3322] p-5 sm:p-8 lg:p-10 text-[#E6EFEC] overflow-hidden min-w-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-8 space-y-3.5 sm:space-y-4 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg px-2.5 py-0.5 bg-[#DC3322] text-[#FFFFFF] font-display text-[10.5px] font-bold uppercase tracking-[0.14em]">
                  The Verdict · {review.subjectType}
                </span>
                <span className="inline-flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#C9A24B] break-words">
                  <span aria-hidden="true" className="inline-block w-4 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
                  <span>{review.creator}</span>
                </span>
              </div>

              <h1 className="font-display font-extrabold text-2xl sm:text-4xl lg:text-[2.65rem] leading-[1.08] tracking-[-0.025em] text-[#F6F2EA] text-balance break-words">
                {review.title}
              </h1>

              <p className="font-serif-body text-base sm:text-lg text-[#E6EFEC]/90 leading-relaxed break-words">
                {review.verdictSummary}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-display text-[#8FA6A2]">
                <Link
                  to={`/contributors/${review.authorSlug}`}
                  className="font-semibold text-[#F6F2EA] hover:text-[#C9A24B] underline decoration-[#C9A24B]/50 underline-offset-4 transition-colors"
                >
                  Reviewed by {review.authorName}
                </Link>
                {review.publishedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <time dateTime={review.publishedAt}>{review.publishedAt}</time>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{readMinutes} min read</span>
              </div>
            </div>

            {/* Score Card Module */}
            <aside className="lg:col-span-4 rounded-xl border border-[#1F3B38] bg-[#071716]/70 p-4 sm:p-5 space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#8FA6A2]">
                  Editorial Score
                </span>
                <span className="rounded-md px-2 py-0.5 bg-[#C9A24B] text-[#0C1F1E] font-display text-[10px] font-extrabold uppercase tracking-wider">
                  {scoreDescriptor(review.score)}
                </span>
              </div>

              <div className="flex items-baseline gap-1.5 font-mono-tabular">
                <span className="font-display font-extrabold text-4xl sm:text-5xl text-[#C9A24B]">
                  {review.score.toFixed(1)}
                </span>
                <span className="text-sm font-bold text-[#8FA6A2]">/ 10</span>
              </div>

              <div
                aria-label={`Score ${review.score.toFixed(1)} out of 10`}
                className="h-1.5 w-full rounded-full bg-[#1F3B38] overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-[#C9A24B]"
                  style={{ width: `${scorePercent}%` }}
                />
              </div>

              {review.standoutLine && (
                <p className="pt-2 border-t border-[#1F3B38] font-serif-body italic text-xs sm:text-sm text-[#E6EFEC]/90 leading-relaxed break-words">
                  <span className="not-italic font-display font-bold uppercase tracking-[0.12em] text-[10px] text-[#C9A24B] block mb-1">
                    Standout Detail
                  </span>
                  “{review.standoutLine}”
                </p>
              )}
            </aside>
          </div>
        </header>
      </EchoReveal>

      {/* Optional Hero Photograph */}
      {review.heroImage && (
        <ScrollCard>
          <figure className="overflow-hidden rounded-xl border border-[#C9D5D1] dark:border-[#1F3B38] bg-[#F6F2EA] dark:bg-[#102826] shadow-md aspect-[16/9] sm:aspect-[21/10]">
            <EditorialImage
              src={review.heroImage}
              alt={`${review.title} by ${review.creator}`}
              width={1600}
              height={900}
              eager
              className="w-full h-full object-cover"
              fallbackLabel={`${review.subjectType} · ${review.title}`}
            />
          </figure>
        </ScrollCard>
      )}

      {/* Full Critical Review Essay (Solid blur-free cream/night card for sustained reading) */}
      <ScrollCard>
        <div className="nn-card-solid rounded-xl p-5 sm:p-8 lg:p-12 overflow-hidden">
          <div className="max-w-[68ch] mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-[#C9D5D1] dark:border-[#1F3B38]">
              <div className="inline-flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#07524C] dark:text-[#C9A24B]">
                <span aria-hidden="true" className="inline-block w-5 h-[2px] rounded-full bg-[#C9A24B] shrink-0" />
                <span>Full Critical Review</span>
              </div>
              <MetaLine
                authorName={review.authorName}
                authorSlug={review.authorSlug}
                date={review.publishedAt}
                readingTime={readMinutes}
              />
            </div>

            <ArticleProse body={review.body} />

            {/* Final Verdict Callout */}
            <div className="mt-10 pt-6 border-t border-[#C9D5D1] dark:border-[#1F3B38]">
              <div className="rounded-xl border border-[#C9D5D1] dark:border-[#1F3B38] border-l-4 border-l-[#DC3322] dark:border-l-[#FF5A45] bg-[#E4ECE9]/55 dark:bg-[#071716]/65 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center gap-2 font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                    <span aria-hidden="true" className="inline-block w-4 h-[2px] rounded-full bg-[#C9A24B]" />
                    <span>Final Score · {scoreDescriptor(review.score)}</span>
                  </div>
                  <p className="font-serif-body text-sm text-[#0C1F1E] dark:text-[#E6EFEC] leading-relaxed break-words">
                    {review.verdictSummary}
                  </p>
                </div>
                <div className="shrink-0 rounded-xl px-3.5 py-2 bg-[#C9A24B] text-[#0C1F1E] font-mono-tabular text-center self-start sm:self-center">
                  <span className="font-display font-extrabold text-2xl">
                    {review.score.toFixed(1)}
                  </span>
                  <span className="text-xs font-bold opacity-85"> / 10</span>
                </div>
              </div>
            </div>

            {/* Critic Profile Credit */}
            {author && (
              <div className="mt-8 pt-6 border-t border-[#C9D5D1] dark:border-[#1F3B38] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                    Critic
                  </span>
                  <h2 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                    <Link
                      to={`/contributors/${author.slug}`}
                      className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                    >
                      {author.name}
                    </Link>
                  </h2>
                  <p className="font-serif-body text-xs sm:text-sm text-[#4E605D] dark:text-[#8FA6A2] line-clamp-2 mt-0.5 break-words">
                    {author.bio}
                  </p>
                </div>
                <Link
                  to={`/contributors/${author.slug}`}
                  className="shrink-0 rounded-xl px-4 py-2.5 border border-[#C9D5D1] dark:border-[#1F3B38] font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B] hover:border-[#07524C] dark:hover:border-[#C9A24B] transition-colors whitespace-nowrap self-start sm:self-center"
                >
                  All by {author.name.split(' ')[0]} →
                </Link>
              </div>
            )}
          </div>
        </div>
      </ScrollCard>

      {/* More Reviews from The Verdict */}
      {otherReviews.length > 0 && (
        <section aria-labelledby="more-verdict-heading" className="pt-4 space-y-5">
          <EchoRule label="More from The Verdict" />
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="more-verdict-heading"
              className="font-display font-extrabold text-xl sm:text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              Recent Scores &amp; Criticism
            </h2>
            <Link
              to="/the-verdict"
              className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] editorial-link whitespace-nowrap"
            >
              <span>All Reviews</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {otherReviews.slice(0, 2).map((rev) => (
              <VerdictScoreCard key={rev.id} review={rev} scrollReveal />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
