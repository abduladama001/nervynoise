import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, ChevronDown, Mail, MessageCircle, Trash2 } from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  clearLocalDispatchSubscribers,
  getLocalDispatchSubscribers,
  NEWSLETTER_UPDATED_EVENT,
} from '../services/editorialService';
import type { LocalNewsletterSubscriber, NewsletterCadence } from '../types/editorial';
import { PublicationStamp, StackedWordmark } from '../components/BrandMarks';
import {
  AccessibleFilterBar,
  EditorialEmptyState,
  NewsletterForm,
} from '../components/EditorialPrimitives';
import { EDITORIAL_EASE, EchoItem, EchoReveal, EchoStagger } from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';

export function DispatchPage() {
  const { articles, issues, reviews, settings } = usePublicationData();
  const [cadence, setCadence] = useState<NewsletterCadence>('sunday_dispatch');
  const [subscribers, setSubscribers] = useState<LocalNewsletterSubscriber[]>(() =>
    getLocalDispatchSubscribers()
  );
  const [mobileTab, setMobileTab] = useState<'subscribe' | 'preview'>('subscribe');
  const [localSignupsOpen, setLocalSignupsOpen] = useState(false);

  useEffect(() => {
    const syncSubscribers = () => setSubscribers(getLocalDispatchSubscribers());
    window.addEventListener(NEWSLETTER_UPDATED_EVENT, syncSubscribers);
    return () => window.removeEventListener(NEWSLETTER_UPDATED_EVENT, syncSubscribers);
  }, []);

  useHead({
    title: 'The Sunday Dispatch — Newsletter | Nervy Noise',
    description:
      'Subscribe to Nervy Noise’s weekly Sunday Dispatch, Fiction Drops, and numbered issue alerts.',
    path: '/dispatch',
  });

  const leadArticle = articles.find((a) => a.featured) || articles[0];
  const latestIssue = issues[0];
  const latestReview = reviews[0];

  const cadenceOptions = useMemo(
    () => [
      { value: 'sunday_dispatch' as const, label: 'Sunday Dispatch (Weekly)' },
      { value: 'fiction_drops' as const, label: 'Fiction Drops & Serials' },
      { value: 'issue_alerts' as const, label: 'Issue Alerts Only' },
    ],
    []
  );

  const handleSubscribed = (sub: LocalNewsletterSubscriber) => {
    setSubscribers((prev) => [sub, ...prev.filter((item) => item.email !== sub.email)]);
  };

  const handleClear = () => {
    clearLocalDispatchSubscribers();
    setSubscribers([]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-7 sm:space-y-12">
      <EchoReveal immediate>
        <header className="pb-5 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Editorial Newsletter
            </p>
            <span className="hidden sm:inline font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Direct Dispatch · Syncs with Reader Account
            </span>
          </div>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC]">
            The Sunday Dispatch
          </h1>
          <p className="mt-2 sm:mt-3 font-serif-body text-base sm:text-lg text-[#4E605D] dark:text-[#8FA6A2] max-w-2xl leading-relaxed">
            One sharp letter every Sunday morning: new reported essays, one score from The Verdict,
            open Reader Dilemmas, and immediate notice when numbered magazine issues drop.
          </p>
        </header>
      </EchoReveal>

      {/* Mobile Segmented Switcher (< md): Subscribe vs Inside a Sunday Note */}
      <div className="md:hidden">
        <div
          role="tablist"
          aria-label="Sunday Dispatch sections"
          className="nn-glass rounded-xl p-1.5 grid grid-cols-2 gap-1.5"
        >
          {(
            [
              { id: 'subscribe' as const, label: 'Subscribe' },
              { id: 'preview' as const, label: 'Inside a Sunday Note' },
            ]
          ).map((t) => {
            const active = mobileTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileTab(t.id)}
                className={`relative rounded-xl px-3 py-2.5 font-display text-xs font-bold uppercase tracking-wider min-h-[44px] whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                    : 'text-[#0C1F1E]/80 dark:text-[#E6EFEC]/80'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dispatch-mobile-tab"
                    transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Dispatch Layout */}
      <EchoReveal delay={0.05} immediate>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Left: Signup Panel */}
          <section
            aria-labelledby="dispatch-signup-heading"
            className={`${
              mobileTab === 'subscribe' ? 'block' : 'hidden md:block'
            } md:col-span-7 nn-glass rounded-xl p-5 sm:p-8 lg:p-10 space-y-5 sm:space-y-6 overflow-hidden min-w-0`}
          >
            <div className="hidden sm:flex flex-wrap items-center justify-between gap-4">
              <StackedWordmark size="md" withEcho />
              <PublicationStamp />
            </div>

            <div className="space-y-1.5 sm:space-y-2">
              <h2
                id="dispatch-signup-heading"
                className="font-display font-extrabold text-xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] text-balance break-words"
              >
                Get the Sunday note before the noise starts.
              </h2>
              <p className="font-serif-body text-sm sm:text-base text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                Choose how often you want to hear from the desk. Zero ad trackers, zero third-party
                list sharing.
              </p>
            </div>

            <div className="space-y-2 pt-0.5">
              <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC]">
                Preferred Frequency
              </p>
              <AccessibleFilterBar
                label="Choose newsletter dispatch frequency"
                options={cadenceOptions}
                value={cadence}
                onChange={setCadence}
                accent="petrol"
              />
            </div>

            <NewsletterForm
              compactOnMobile
              defaultCadence={cadence}
              onSubscribed={handleSubscribed}
            />

            <div className="pt-4 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-display">
              <Link
                to="/account"
                className="editorial-link font-bold uppercase tracking-wider min-h-[36px] inline-flex items-center"
              >
                Manage Cadence in Reader Account →
              </Link>
              {settings.whatsappChannelUrl && (
                <a
                  href={settings.whatsappChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-link inline-flex items-center gap-1.5 font-bold uppercase tracking-wider whitespace-nowrap min-h-[36px]"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  WhatsApp Channel →
                </a>
              )}
            </div>
          </section>

          {/* Right: Sample Sunday Edition Anatomy */}
          <aside
            aria-labelledby="sample-dispatch-heading"
            className={`${
              mobileTab === 'preview' ? 'block' : 'hidden md:block'
            } md:col-span-5 nn-glass rounded-xl p-5 sm:p-7 lg:p-8 space-y-5 sm:space-y-6 overflow-hidden min-w-0`}
          >
            <div className="flex items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
              <span className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                <Mail className="w-3.5 h-3.5" aria-hidden="true" /> Inside a Sunday Note
              </span>
              <span className="font-mono-tabular text-xs text-[#4E605D] dark:text-[#8FA6A2]">
                Sunday · 8:00 AM WAT
              </span>
            </div>

            <h2
              id="sample-dispatch-heading"
              className="font-display font-bold text-lg sm:text-xl text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              What arrives at 8:00 AM WAT
            </h2>

            <ol className="space-y-4 sm:space-y-5 divide-y divide-[#0C1F1E]/18 dark:divide-[#E6EFEC]/18">
              {leadArticle && (
                <li className="pt-1 sm:pt-2 space-y-1 min-w-0">
                  <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                    01 · Lead Essay
                  </span>
                  <h3 className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    <Link
                      to={`/stories/${leadArticle.slug}`}
                      className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                    >
                      {leadArticle.title}
                    </Link>
                  </h3>
                  <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed line-clamp-2 sm:line-clamp-none break-words">
                    {leadArticle.deck}
                  </p>
                </li>
              )}

              {latestReview && (
                <li className="pt-3.5 sm:pt-4 space-y-1 min-w-0">
                  <span className="inline-block font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] px-2 py-0.5 rounded-md bg-[#C9A24B] text-[#0C1F1E]">
                    02 · The Verdict Score ({latestReview.score.toFixed(1)}/10)
                  </span>
                  <h3 className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    <Link
                      to={`/reviews/${latestReview.slug}`}
                      className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                    >
                      {latestReview.title}
                    </Link>
                  </h3>
                  <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed line-clamp-2 sm:line-clamp-none break-words">
                    {latestReview.verdictSummary}
                  </p>
                </li>
              )}

              {latestIssue && (
                <li className="pt-3.5 sm:pt-4 space-y-1 min-w-0">
                  <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                    03 · Magazine Shelf
                  </span>
                  <h3 className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    <Link
                      to={`/issues/${latestIssue.number}`}
                      className="hover:text-[#07524C] dark:hover:text-[#C9A24B] transition-colors"
                    >
                      Issue {String(latestIssue.number).padStart(2, '0')}: {latestIssue.title}
                    </Link>
                  </h3>
                  <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                    {latestIssue.theme} — available in the online reader and as a downloadable PDF.
                  </p>
                </li>
              )}
            </ol>

            <Link
              to="/issues"
              className="editorial-link inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] min-h-[36px]"
            >
              Browse All Issues <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </EchoReveal>

      {/* Browser Dispatch Receipts Inspection (collapsible on mobile) */}
      <section
        aria-labelledby="mock-subscribers-heading"
        className="pt-6 sm:pt-8 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 space-y-4 sm:space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            aria-expanded={localSignupsOpen}
            onClick={() => setLocalSignupsOpen((v) => !v)}
            className="md:hidden w-full flex items-center justify-between gap-3 nn-glass rounded-xl px-4 py-3 text-left min-h-[48px]"
          >
            <div>
              <span className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                Dispatch Receipts · Saved in This Browser
              </span>
              <span className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC]">
                Recent Dispatch Signups ({subscribers.length})
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#07524C] dark:text-[#C9A24B] transition-transform duration-200 ${
                localSignupsOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <div className="hidden md:block">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Dispatch Receipts · Saved in This Browser
            </p>
            <h2
              id="mock-subscribers-heading"
              className="mt-1 font-display font-bold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              Recent Dispatch Signups ({subscribers.length})
            </h2>
          </div>

          {subscribers.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className={`${
                localSignupsOpen ? 'inline-flex' : 'hidden md:inline-flex'
              } nn-glass nn-card-interactive rounded-xl items-center gap-1.5 px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#DC3322] hover:text-[#07524C] dark:hover:border-[#FF5A45] dark:hover:text-[#FF5A45] min-h-[40px]`}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear Browser Receipts
            </button>
          )}
        </div>

        <div className={localSignupsOpen ? 'block' : 'hidden md:block'}>
          {subscribers.length === 0 ? (
            <EditorialEmptyState
              compact
              mark="n"
              eyebrow="Dispatch Ready"
              title="No newsletter signups recorded on this device yet."
              description="Submit the form above to confirm your email, choose your dispatch cadence, and sync your subscription with the Nervy Noise editorial list."
            />
          ) : (
            <EchoStagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {subscribers.map((sub) => (
                <EchoItem key={sub.id}>
                  <div className="nn-glass rounded-xl p-4 sm:p-5 space-y-1.5 h-full overflow-hidden min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold uppercase tracking-[0.14em]">
                      <span className="text-[#07524C] dark:text-[#C9A24B]">
                        {sub.cadence === 'issue_alerts'
                          ? 'Issue Alerts Only'
                          : sub.cadence === 'fiction_drops'
                            ? 'Fiction Drops'
                            : 'Sunday Dispatch'}
                      </span>
                      <span className="text-[#4E605D] dark:text-[#8FA6A2]">
                        {sub.provider === 'webhook'
                          ? 'Provider Synced'
                          : sub.firestoreSaved
                            ? 'Editorial List'
                            : 'Browser Saved'}
                      </span>
                    </div>
                    <p className="font-display font-bold text-sm text-[#0C1F1E] dark:text-[#E6EFEC] break-all">
                      {sub.email}
                    </p>
                    {sub.name && (
                      <p className="font-display text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                        {sub.name}
                      </p>
                    )}
                    <p className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2]">
                      Confirmed {sub.createdAt.slice(0, 10)}
                    </p>
                  </div>
                </EchoItem>
              ))}
            </EchoStagger>
          )}
        </div>
      </section>
    </div>
  );
}
