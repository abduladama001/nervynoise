import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  CreditCard,
  Download,
  Lock,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Quote,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  Type,
  User,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  type ReadingMeasure,
  type ReadingSize,
  type ThemePreference,
  useTheme,
} from '../context/ThemeContext';
import { AccountSettingsSkeleton } from '../components/EditorialSkeletons';
import {
  clearAllReadingProgressLocal,
  clearReadingProgressForSlug,
  clearSavedQuotes,
  fetchMyNewsletterSubscriptions,
  fetchPaymentStatus,
  fetchReaderLibrary,
  getAllSavedReadingProgress,
  getSavedQuotes,
  getSavedShelfSlugs,
  markArticleCompleted,
  NEWSLETTER_UPDATED_EVENT,
  READING_PROGRESS_EVENT,
  removeSavedQuote,
  saveReaderLibrary,
  startMembershipCheckout,
  subscribeNewsletter,
  toggleSavedShelfSlug,
  updateMyNewsletterSubscription,
  updateReaderDisplayName,
  verifyMembershipPayment,
  type SavedQuoteEntry,
} from '../services/editorialService';
import type {
  NewsletterCadence,
  NewsletterSubscriber,
  PaymentPlanSpec,
  ReaderLibrary,
} from '../types/editorial';
import {
  EDITORIAL_EASE,
  EchoItem,
  EchoReveal,
  EchoStagger,
  TabPanelTransition,
} from '../components/EditorialMotion';
import { AccessibleFilterBar, EditorialEmptyState } from '../components/EditorialPrimitives';
import { useHead } from '../components/SeoHead';

export type AccountSettingsTab =
  | 'appearance'
  | 'profile'
  | 'membership'
  | 'newsletter'
  | 'shelf';

const VALID_TABS: AccountSettingsTab[] = [
  'appearance',
  'profile',
  'membership',
  'newsletter',
  'shelf',
];

export function AccountPage({
  defaultTab = 'profile',
}: {
  defaultTab?: AccountSettingsTab;
}) {
  const {
    user,
    role,
    membership,
    isActiveMember,
    isStaff,
    authReady,
    authError,
    isSigningIn,
    clearAuthError,
    signInWithGoogle,
    logout,
    refreshMembership,
    getIdToken,
  } = useAuth();
  const {
    theme,
    themePreference,
    setThemePreference,
    readingSize,
    setReadingSize,
    readingMeasure,
    setReadingMeasure,
    reduceMotion,
    setReduceMotion,
    resetPreferences,
  } = useTheme();
  const { articles } = usePublicationData();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromQuery = searchParams.get('tab') as AccountSettingsTab | null;
  const activeTab: AccountSettingsTab =
    tabFromQuery && VALID_TABS.includes(tabFromQuery) ? tabFromQuery : defaultTab;

  const setActiveTab = (nextTab: AccountSettingsTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  useHead({
    title:
      activeTab === 'appearance'
        ? 'Settings & Appearance — Nervy Noise'
        : 'Account & Settings — Nervy Noise',
    description:
      'Customize dark mode and reading typography, manage your Nervy Noise reader account, Fiction Desk membership, newsletter cadence, and synced reading shelf.',
    path: defaultTab === 'appearance' ? '/settings' : '/account',
    noIndex: true,
  });

  const [displayNameInput, setDisplayNameInput] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  const [paymentConfig, setPaymentConfig] = useState<{
    paystackConfigured: boolean;
    stripeConfigured: boolean;
    plans: PaymentPlanSpec[];
  } | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<PaymentPlanSpec['id']>('fiction_monthly');
  const [checkoutBusy, setCheckoutBusy] = useState<'paystack' | 'stripe' | null>(null);
  const [checkoutMsg, setCheckoutMsg] = useState('');
  const [checkoutError, setCheckoutError] = useState('');

  const [library, setLibrary] = useState<ReaderLibrary | null>(null);
  const [subscriptions, setSubscriptions] = useState<NewsletterSubscriber[]>([]);
  const [cadence, setCadence] = useState<NewsletterCadence>('sunday_dispatch');
  const [newsletterOptIn, setNewsletterOptIn] = useState(true);
  const [prefSaving, setPrefSaving] = useState(false);
  const [prefMsg, setPrefMsg] = useState('');

  const [shelfSlugs, setShelfSlugs] = useState<string[]>(() => getSavedShelfSlugs());
  const [savedQuotes, setSavedQuotes] = useState<SavedQuoteEntry[]>(() => getSavedQuotes());
  const [copiedQuoteId, setCopiedQuoteId] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState(() => getAllSavedReadingProgress());

  useEffect(() => {
    const syncLocalShelf = () => {
      setShelfSlugs(getSavedShelfSlugs());
      setSavedQuotes(getSavedQuotes());
    };
    const syncLocalProgress = () => {
      setProgressMap(getAllSavedReadingProgress());
    };
    window.addEventListener('nn-shelf-updated', syncLocalShelf);
    window.addEventListener(READING_PROGRESS_EVENT, syncLocalProgress);
    return () => {
      window.removeEventListener('nn-shelf-updated', syncLocalShelf);
      window.removeEventListener(READING_PROGRESS_EVENT, syncLocalProgress);
    };
  }, []);

  const [settingsMsg, setSettingsMsg] = useState('');
  const [confirmClearLocal, setConfirmClearLocal] = useState(false);
  const [tiersExpanded, setTiersExpanded] = useState(false);
  const [fictionDrawerOpen, setFictionDrawerOpen] = useState(false);

  useEffect(() => {
    fetchPaymentStatus()
      .then((data) => setPaymentConfig(data))
      .catch(() => null);
  }, []);

  useEffect(() => {
    if (user?.displayName) {
      setDisplayNameInput(user.displayName);
    } else if (user?.email) {
      setDisplayNameInput(user.email.split('@')[0]);
    }
  }, [user]);

  const loadAccountData = useCallback(async () => {
    if (!user) return;
    const [lib, subs] = await Promise.all([
      fetchReaderLibrary(user.uid),
      fetchMyNewsletterSubscriptions(user.uid),
    ]);
    setLibrary(lib);
    setSubscriptions(subs);

    const activeSub = subs[0];
    if (activeSub) {
      setCadence(activeSub.cadence || lib?.newsletterCadence || 'sunday_dispatch');
      setNewsletterOptIn(activeSub.status === 'active');
    } else if (lib) {
      setCadence(lib.newsletterCadence || 'sunday_dispatch');
      setNewsletterOptIn(Boolean(lib.newsletterOptIn));
    }

    const merged = Array.from(
      new Set([...getSavedShelfSlugs(), ...(lib?.savedSlugs || [])])
    ).slice(0, 100);
    setShelfSlugs(merged);
    setProgressMap(getAllSavedReadingProgress());
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      void loadAccountData();
    }
  }, [authReady, user, loadAccountData]);

  useEffect(() => {
    if (!authReady || !user) return;
    const onNewsletterUpdated = () => {
      void loadAccountData();
    };
    window.addEventListener(NEWSLETTER_UPDATED_EVENT, onNewsletterUpdated);
    return () => window.removeEventListener(NEWSLETTER_UPDATED_EVENT, onNewsletterUpdated);
  }, [authReady, user, loadAccountData]);

  // Verify redirect return from Paystack/Stripe checkout if query params are present
  useEffect(() => {
    const checkoutState = searchParams.get('checkout');
    if (!checkoutState || !authReady) return;

    if (checkoutState === 'cancelled') {
      setCheckoutMsg('Checkout was cancelled. No charge was applied.');
      setSearchParams({ tab: 'membership' }, { replace: true });
      return;
    }

    if (checkoutState === 'return' && user) {
      const providerParam = searchParams.get('provider');
      const planParam = searchParams.get('plan') as PaymentPlanSpec['id'] | null;
      const refParam =
        searchParams.get('reference') ||
        searchParams.get('trxref') ||
        searchParams.get('session_id');

      if (
        (providerParam === 'paystack' || providerParam === 'stripe') &&
        planParam &&
        refParam
      ) {
        (async () => {
          setCheckoutError('');
          setCheckoutMsg('Verifying payment with gateway...');
          try {
            const token = await getIdToken(true);
            if (!token) throw new Error('Unable to verify user session.');
            const verified = await verifyMembershipPayment(token, {
              provider: providerParam,
              reference: refParam,
              planId: planParam,
            });
            await refreshMembership();
            setCheckoutMsg(
              `Payment reference ${verified.reference || refParam} verified for ${
                verified.planLabel || planParam
              }. If your tier does not update immediately via webhook, an editor can finalize activation.`
            );
          } catch (err) {
            setCheckoutMsg('');
            setCheckoutError(
              err instanceof Error ? err.message : 'Unable to verify returned transaction.'
            );
          } finally {
            setSearchParams({ tab: 'membership' }, { replace: true });
          }
        })();
      }
    }
  }, [authReady, user, searchParams, setSearchParams, getIdToken, refreshMembership]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileSaving(true);
    setProfileMsg('');
    try {
      await updateReaderDisplayName(user.uid, displayNameInput);
      setProfileMsg('Reader display name saved.');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Unable to update display name.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleCheckout = async (provider: 'paystack' | 'stripe') => {
    if (!user) return;
    setCheckoutError('');
    setCheckoutMsg('');
    setCheckoutBusy(provider);
    try {
      const token = await getIdToken(true);
      if (!token) {
        throw new Error('Please sign in with a verified Google account to continue.');
      }
      const res = await startMembershipCheckout(token, {
        planId: selectedPlanId,
        provider,
      });
      if (!res.configured) {
        setCheckoutMsg(
          res.message ||
            'Card checkout is not configured on this server yet. An editor can grant your Fiction Desk pass directly in the Admin Console.'
        );
        return;
      }
      if (res.checkoutUrl && res.checkoutUrl.startsWith('https://')) {
        window.location.assign(res.checkoutUrl);
        return;
      }
      throw new Error('Payment gateway did not return a valid checkout URL.');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setCheckoutBusy(null);
    }
  };

  const handleSaveNewsletterPreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;
    setPrefSaving(true);
    setPrefMsg('');
    try {
      const updatedLib = await saveReaderLibrary(user.uid, {
        savedSlugs: shelfSlugs,
        readingProgress: progressMap,
        newsletterCadence: cadence,
        newsletterOptIn,
      });
      setLibrary(updatedLib);

      const primarySub = subscriptions[0];
      if (primarySub) {
        await updateMyNewsletterSubscription(primarySub.id, {
          status: newsletterOptIn ? 'active' : 'unsubscribed',
          cadence,
          name: displayNameInput.trim() || undefined,
        });
      } else if (newsletterOptIn) {
        await subscribeNewsletter({
          email: user.email,
          name: displayNameInput.trim() || user.displayName || undefined,
          consentAccepted: true,
          cadence,
          uid: user.uid,
        });
      }

      const refreshedSubs = await fetchMyNewsletterSubscriptions(user.uid);
      setSubscriptions(refreshedSubs);
      setPrefMsg(
        newsletterOptIn
          ? 'Dispatch preferences saved to your reader profile.'
          : 'You are unsubscribed from future email dispatches.'
      );
    } catch (err) {
      setPrefMsg(err instanceof Error ? err.message : 'Unable to save newsletter preferences.');
    } finally {
      setPrefSaving(false);
    }
  };

  const handleRemoveBookmark = async (slug: string) => {
    const result = toggleSavedShelfSlug(slug);
    setShelfSlugs(result.slugs);
    if (user) {
      try {
        const updatedLib = await saveReaderLibrary(user.uid, {
          savedSlugs: result.slugs,
          newsletterCadence: cadence,
          newsletterOptIn,
        });
        setLibrary(updatedLib);
      } catch {
        // non-blocking
      }
    }
  };

  const handleRemoveQuote = (id: string) => {
    const next = removeSavedQuote(id);
    setSavedQuotes(next);
  };

  const handleCopyQuote = async (entry: SavedQuoteEntry) => {
    try {
      await navigator.clipboard.writeText(`“${entry.quote}” — ${entry.title} (Nervy Noise)`);
      setCopiedQuoteId(entry.id);
      window.setTimeout(() => setCopiedQuoteId((cur) => (cur === entry.id ? null : cur)), 1400);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleExportReaderData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: user ? { uid: user.uid, email: user.email, displayName: displayNameInput } : null,
      preferences: { themePreference, readingSize, readingMeasure, reduceMotion },
      savedSlugs: shelfSlugs,
      savedQuotes,
      readingProgress: progressMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nervy-noise-reader-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSettingsMsg('Exported your saved shelf, marginalia quotes, reading progress, and preferences.');
  };

  const handleClearLocalReadingCache = () => {
    try {
      clearAllReadingProgressLocal();
      setProgressMap({});
      window.localStorage.removeItem('nn-article-reaction-counts');
      window.localStorage.removeItem('nn-article-reactions');
      clearSavedQuotes();
      setSavedQuotes([]);
      if (!user) {
        window.localStorage.removeItem('nn-reading-shelf');
        setShelfSlugs([]);
      } else if (user.emailVerified) {
        void saveReaderLibrary(user.uid, {
          savedSlugs: shelfSlugs,
          readingProgress: {},
          newsletterCadence: cadence,
          newsletterOptIn,
        }).then((updatedLib) => setLibrary(updatedLib)).catch(() => undefined);
      }
      window.dispatchEvent(new CustomEvent('nn-shelf-updated'));
      setConfirmClearLocal(false);
      setSettingsMsg('Reading history, saved quotes, and reaction cache cleared.');
    } catch {
      setSettingsMsg('Unable to clear local browser storage.');
    }
  };

  const cadenceOptions = useMemo(
    () => [
      { value: 'sunday_dispatch' as const, label: 'Sunday Dispatch (Weekly)' },
      { value: 'fiction_drops' as const, label: 'Fiction Drops & Serials' },
      { value: 'issue_alerts' as const, label: 'Issue Alerts Only' },
    ],
    []
  );

  const savedArticles = useMemo(
    () =>
      shelfSlugs
        .map((s) => articles.find((a) => a.slug === s))
        .filter((a): a is NonNullable<typeof a> => Boolean(a)),
    [shelfSlugs, articles]
  );

  const readingHistoryItems = useMemo(
    () =>
      Object.entries(progressMap)
        .map(([slug, entry]) => {
          const article = articles.find((a) => a.slug === slug);
          return article ? { article, entry } : null;
        })
        .filter((x): x is { article: (typeof articles)[number]; entry: (typeof progressMap)[string] } =>
          Boolean(x && x.entry.percent >= 4)
        )
        .sort((a, b) => (b.entry.updatedAt || '').localeCompare(a.entry.updatedAt || '')),
    [progressMap, articles]
  );

  const fictionStories = useMemo(
    () => articles.filter((a) => a.accessTier === 'members' || a.isFiction),
    [articles]
  );

  const plans = paymentConfig?.plans || [];

  const tabItems: Array<{
    id: AccountSettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  }> = [
    { id: 'appearance', label: 'Appearance & Reading', icon: SlidersHorizontal },
    { id: 'profile', label: 'Account & Profile', icon: User },
    { id: 'membership', label: 'Membership', icon: CreditCard },
    { id: 'newsletter', label: 'Dispatches', icon: Mail },
    { id: 'shelf', label: `Shelf & Data (${savedArticles.length})`, icon: Bookmark },
  ];

  const themeOptions: Array<{
    id: ThemePreference;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
    previewBg: string;
    previewInk: string;
    previewAccent: string;
  }> = [
    {
      id: 'light',
      label: 'Light (Petrol Mist)',
      subtitle: 'Soft #E4ECE9 mist canvas with #F6F2EA cream cards and #07524C petrol accents.',
      icon: Sun,
      previewBg: 'bg-[#E4ECE9] border-[#0C1F1E]/20',
      previewInk: 'text-[#0C1F1E]',
      previewAccent: 'bg-[#07524C] text-[#F6F2EA]',
    },
    {
      id: 'dark',
      label: 'Dark (Deep Petrol)',
      subtitle: 'Low-glare #071716 night canvas with #102826 cards and #C9A24B marigold links.',
      icon: Moon,
      previewBg: 'bg-[#071716] border-[#E6EFEC]/20',
      previewInk: 'text-[#E6EFEC]',
      previewAccent: 'bg-[#C9A24B] text-[#0C1F1E]',
    },
    {
      id: 'system',
      label: 'Match System',
      subtitle: 'Automatically follows your device appearance schedule.',
      icon: Monitor,
      previewBg:
        theme === 'dark'
          ? 'bg-[#102826] border-[#C9A24B]/30'
          : 'bg-[#F6F2EA] border-[#07524C]/30',
      previewInk: theme === 'dark' ? 'text-[#E6EFEC]' : 'text-[#0C1F1E]',
      previewAccent: 'bg-[#DC3322] text-[#FFFFFF]',
    },
  ];

  const renderSignInGate = (contextCopy: string) => (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8 items-start">
      <section className="md:col-span-6 nn-glass rounded-xl p-5 sm:p-8 space-y-5 sm:space-y-6 overflow-hidden min-w-0">
        <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B]">
          <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          Verified Google Reader Sign-In
        </div>
        <h2 className="font-display font-extrabold text-xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
          {contextCopy}
        </h2>
        <ul className="space-y-2 sm:space-y-2.5 font-serif-body text-sm text-[#0C1F1E]/85 dark:text-[#E6EFEC]/85">
          <li>· Public journalism, reviews, and opening fiction teasers stay open to everyone.</li>
          <li>· Sign in to sync saved essays across devices and adjust email cadence anytime.</li>
          <li>· Unlock complete member-only short stories and serialized fiction dispatches.</li>
        </ul>
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={isSigningIn}
          className="w-full rounded-xl py-3.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px]"
        >
          {isSigningIn ? 'Opening Google Sign-In...' : 'Sign In with Google'}
        </button>
        {authError && (
          <div
            role="alert"
            className="rounded-xl px-3 py-2 bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold break-words flex items-start justify-between gap-2"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              aria-label="Dismiss sign-in error"
              className="shrink-0 underline underline-offset-2 opacity-90 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      <aside className="md:col-span-6 nn-glass-strong rounded-xl p-4 sm:p-8 overflow-hidden min-w-0">
        <button
          type="button"
          aria-expanded={tiersExpanded}
          onClick={() => setTiersExpanded((v) => !v)}
          className="md:hidden w-full flex items-center justify-between gap-2 text-left min-h-[44px]"
        >
          <span className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B] min-w-0">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Fiction Desk Membership Tiers ({plans.length})</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 text-[#07524C] dark:text-[#C9A24B] transition-transform duration-200 ${
              tiersExpanded ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <div className={`${tiersExpanded ? 'block mt-4' : 'hidden md:block'} space-y-5 sm:space-y-6`}>
          <div className="hidden md:flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B]">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            Fiction Desk Membership Tiers
          </div>
          <div className="divide-y divide-[#0C1F1E]/18 dark:divide-white/10">
            {plans.map((p) => (
              <div key={p.id} className="py-3.5 sm:py-4 first:pt-0 last:pb-0 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC]">
                    {p.label}
                  </h3>
                  <span className="font-mono-tabular text-xs font-bold text-[#07524C] dark:text-[#C9A24B]">
                    {p.ngnDisplay} · {p.usdDisplay}
                  </span>
                </div>
                <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
                  {p.description}
                </p>
              </div>
            ))}
          </div>
          <div className="pt-4 border-t border-[#0C1F1E]/18 dark:border-white/10 flex items-start gap-2.5 text-xs font-serif-body text-[#4E605D] dark:text-[#8FA6A2]">
            <ShieldCheck
              className="w-4 h-4 text-[#07524C] dark:text-[#C9A24B] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              {paymentConfig?.paystackConfigured || paymentConfig?.stripeConfigured
                ? 'Card payments are processed directly through verified Paystack and Stripe hosted sessions. Nervy Noise never sees or stores raw card numbers, and member-only story bodies are protected in Firestore.'
                : 'Fiction Desk passes are currently issued directly by our Editors upon sign-in, and member-only story bodies stay protected in Firestore until your account tier is active.'}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );

  if (!authReady && activeTab !== 'appearance' && activeTab !== 'shelf') {
    return <AccountSettingsSkeleton />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <EchoReveal immediate distance={10}>
        <header className="pb-5 sm:pb-6 border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/20 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5 sm:space-y-2 min-w-0">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Settings &amp; Reader Account
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              {user
                ? `${user.displayName?.split(' ')[0] || 'Your'} Desk & Preferences`
                : 'Settings & Reader Desk'}
            </h1>
            <p className="font-serif-body text-sm sm:text-lg text-[#4E605D] dark:text-[#8FA6A2] max-w-2xl leading-relaxed">
              Adjust light or dark theme, reading typography, Fiction Desk membership, newsletter
              cadence, and your synced reading shelf.
            </p>
          </div>

          {user ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {isStaff && (
                <Link
                  to="/admin"
                  className="nn-glass nn-card-interactive rounded-xl px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] min-h-[42px] inline-flex items-center"
                >
                  Editorial Console
                </Link>
              )}
              <button
                type="button"
                onClick={logout}
                className="nn-glass nn-card-interactive rounded-xl inline-flex items-center gap-1.5 px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#DC3322] hover:text-[#07524C] dark:hover:border-[#FF5A45] dark:hover:text-[#FF5A45] min-h-[42px]"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={isSigningIn}
              className="rounded-xl inline-flex items-center gap-2 px-5 py-2.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed min-h-[42px]"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              {isSigningIn ? 'Opening Google Sign-In...' : 'Sign In with Google'}
            </button>
          )}
        </header>
      </EchoReveal>

      {/* Unified Settings & Account Navigation Tabs */}
      <nav
        aria-label="Settings and Account sections"
        className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2"
      >
        {tabItems.map((item, idx) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 sm:px-4 py-2.5 font-display text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 min-h-[44px] transition-colors ${
                idx === tabItems.length - 1 ? 'col-span-2 sm:col-span-1' : ''
              } ${
                active
                  ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                  : 'nn-glass text-[#0C1F1E]/85 dark:text-[#E6EFEC]/85 hover:text-[#07524C] dark:hover:text-[#C9A24B]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="settings-active-tab"
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                  aria-hidden="true"
                  className="absolute inset-0 z-0 rounded-xl bg-[#07524C] dark:bg-[#C9A24B] shadow-sm"
                />
              )}
              <Icon className="relative z-10 w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="relative z-10 truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Tab Content Area */}
      <AnimatePresence mode="wait">
        <TabPanelTransition tabKey={activeTab}>
          {/* 1. APPEARANCE & READING SETTINGS */}
          {activeTab === 'appearance' && (
            <div className="space-y-6 sm:space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
                {/* Color Mode Selector */}
                <section
                  aria-labelledby="settings-theme-heading"
                  className="lg:col-span-7 nn-glass-strong rounded-xl p-5 sm:p-8 space-y-5 sm:space-y-6 overflow-hidden min-w-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#0C1F1E]/15 dark:border-white/10">
                    <div>
                      <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B]">
                        Color Mode
                      </p>
                      <h2
                        id="settings-theme-heading"
                        className="mt-1 font-display font-extrabold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
                      >
                        Display Theme
                      </h2>
                    </div>
                    <span className="font-display text-xs font-semibold text-[#4E605D] dark:text-[#8FA6A2]">
                      Active: {theme === 'dark' ? 'Deep Petrol' : 'Petrol Mist'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {themeOptions.map((opt) => {
                      const Icon = opt.icon;
                      const selected = themePreference === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setThemePreference(opt.id)}
                          aria-pressed={selected}
                          className={`text-left rounded-xl p-4 border-2 transition-all active:scale-[0.98] space-y-3 overflow-hidden min-w-0 ${
                            selected
                              ? 'border-[#07524C] dark:border-[#C9A24B] bg-[#E7EEEB]/90 dark:bg-[#102826]/90 shadow-md'
                              : 'border-[#0C1F1E]/18 dark:border-white/10 bg-[#F6F2EA]/75 dark:bg-[#102826]/55 hover:border-[#07524C]/55 dark:hover:border-[#C9A24B]/55'
                          }`}
                        >
                          <div
                            className={`rounded-xl border p-3 flex items-center justify-between ${opt.previewBg}`}
                          >
                            <Icon className={`w-4 h-4 ${opt.previewInk}`} aria-hidden="true" />
                            <span
                              className={`rounded-md px-2 py-0.5 font-display text-[10px] font-bold uppercase ${opt.previewAccent}`}
                            >
                              Aa
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                                {opt.label}
                              </span>
                              {selected && (
                                <Check
                                  className="w-4 h-4 text-[#07524C] dark:text-[#C9A24B] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <p className="mt-1 font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] leading-snug break-words">
                              {opt.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Motion Preference */}
                  <div className="pt-4 border-t border-[#0C1F1E]/15 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-0.5 max-w-md min-w-0">
                      <p className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                        Reduce Interface Motion
                      </p>
                      <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2]">
                        Simplifies page transitions, drawer slides, and scroll reveal animations.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={reduceMotion}
                      onClick={() => setReduceMotion(!reduceMotion)}
                      className={`rounded-xl px-4 py-2 font-display text-xs font-bold uppercase tracking-wider border transition-all min-h-[40px] ${
                        reduceMotion
                          ? 'bg-[#07524C] text-[#F6F2EA] border-[#07524C] dark:bg-[#C9A24B] dark:text-[#0C1F1E] dark:border-[#C9A24B]'
                          : 'nn-glass text-[#0C1F1E] dark:text-[#E6EFEC]'
                      }`}
                    >
                      {reduceMotion ? 'Reduced Motion On' : 'Standard Motion'}
                    </button>
                  </div>
                </section>

                {/* Typography & Reading Room Comfort */}
                <section
                  aria-labelledby="settings-reading-heading"
                  className="lg:col-span-5 nn-glass rounded-xl p-5 sm:p-8 space-y-5 sm:space-y-6 overflow-hidden min-w-0"
                >
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#0C1F1E]/15 dark:border-white/10">
                    <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#C9A24B]">
                      <Type className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <h2 id="settings-reading-heading">Reading Typography</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        resetPreferences();
                        setSettingsMsg('Display and reading settings restored to Petrol Mist defaults.');
                      }}
                      className="inline-flex items-center gap-1 font-display text-xs font-semibold text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#07524C] dark:hover:text-[#C9A24B]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Reset
                    </button>
                  </div>

                  <div className="space-y-3">
                    <p className="font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]">
                      Article Text Size
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'compact', label: 'Compact', px: '16px' },
                          { id: 'standard', label: 'Standard', px: '18px' },
                          { id: 'large', label: 'Large', px: '20px' },
                        ] as Array<{ id: ReadingSize; label: string; px: string }>
                      ).map((sz) => {
                        const active = readingSize === sz.id;
                        return (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => setReadingSize(sz.id)}
                            aria-pressed={active}
                            className={`rounded-xl px-3 py-2.5 text-center border transition-all min-h-[44px] ${
                              active
                                ? 'bg-[#07524C] text-[#F6F2EA] border-[#07524C] dark:bg-[#C9A24B] dark:text-[#0C1F1E] dark:border-[#C9A24B]'
                                : 'border-[#0C1F1E]/20 dark:border-white/15 bg-[#F6F2EA]/75 dark:bg-[#102826]/65 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B]'
                            }`}
                          >
                            <span className="block font-display text-xs font-bold">{sz.label}</span>
                            <span className="block font-mono-tabular text-[11px] opacity-80">
                              {sz.px}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]">
                      Column Measure
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'classic', label: 'Classic Column (65ch)' },
                          { id: 'wide', label: 'Wide Column (76ch)' },
                        ] as Array<{ id: ReadingMeasure; label: string }>
                      ).map((m) => {
                        const active = readingMeasure === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setReadingMeasure(m.id)}
                            aria-pressed={active}
                            className={`rounded-xl px-3 py-2.5 font-display text-xs font-bold border transition-all min-h-[44px] ${
                              active
                                ? 'bg-[#07524C] text-[#F6F2EA] border-[#07524C] dark:bg-[#C9A24B] dark:text-[#0C1F1E] dark:border-[#C9A24B]'
                                : 'border-[#0C1F1E]/20 dark:border-white/15 bg-[#F6F2EA]/75 dark:bg-[#102826]/65 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B]'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Typography Preview */}
                  <div className="nn-card-solid rounded-xl p-4 border border-[#0C1F1E]/15 dark:border-white/10 space-y-2 overflow-hidden min-w-0">
                    <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B]">
                      Live Reading Sample
                    </span>
                    <p className="nn-prose-body font-serif-body leading-relaxed text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                      Across Lagos on Sunday morning, the quietest rooms still carry the hum of last
                      night’s debate.
                    </p>
                  </div>
                </section>
              </div>

              {settingsMsg && (
                <p
                  role="status"
                  className="nn-glass rounded-xl px-4 py-3 font-display text-xs font-bold text-[#07524C] dark:text-[#C9A24B] break-words"
                >
                  {settingsMsg}
                </p>
              )}
            </div>
          )}

          {/* 2. ACCOUNT & PROFILE */}
          {activeTab === 'profile' &&
            (!user ? (
              renderSignInGate('One account for your shelf, newsletters, and Fiction Desk pass.')
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <section
                  aria-labelledby="account-profile-heading"
                  className="lg:col-span-6 nn-glass rounded-xl p-6 sm:p-8 space-y-5 overflow-hidden min-w-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#0C1F1E]/18 dark:border-white/10">
                    <h2
                      id="account-profile-heading"
                      className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]"
                    >
                      Reader Identity
                    </h2>
                    <span className="font-mono-tabular text-xs uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2]">
                      Role: {role.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="font-display text-xs font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2]">
                      Verified Email
                    </p>
                    <p className="font-display font-bold text-sm text-[#0C1F1E] dark:text-[#E6EFEC] break-all">
                      {user.email}
                    </p>
                    <p className="font-mono-tabular text-xs text-[#4E605D] dark:text-[#8FA6A2] break-all">
                      Account ID: {user.uid}
                    </p>
                  </div>

                  <form onSubmit={handleSaveName} className="space-y-3 pt-2">
                    <div>
                      <label
                        htmlFor="reader-display-name"
                        className="block font-display text-xs font-bold uppercase tracking-wider mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]"
                      >
                        Display Name
                      </label>
                      <input
                        id="reader-display-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={displayNameInput}
                        onChange={(e) => setDisplayNameInput(e.target.value)}
                        className="nn-input w-full px-3.5 py-2.5 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="rounded-xl px-4 py-2.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] min-h-[42px]"
                    >
                      {profileSaving ? 'Saving...' : 'Save Display Name'}
                    </button>
                    {profileMsg && (
                      <p
                        role="status"
                        className="font-display text-xs font-bold text-[#07524C] dark:text-[#C9A24B]"
                      >
                        {profileMsg}
                      </p>
                    )}
                  </form>
                </section>

                <aside className="lg:col-span-6 nn-glass-strong rounded-xl p-6 sm:p-8 space-y-5 overflow-hidden min-w-0">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                    Account Summary
                  </p>
                  <div className="divide-y divide-[#0C1F1E]/15 dark:divide-white/10 text-sm">
                    <div className="py-3 flex items-center justify-between gap-3">
                      <span className="font-display text-[#4E605D] dark:text-[#8FA6A2]">
                        Fiction Desk Status
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('membership')}
                        className="font-display font-bold text-[#07524C] dark:text-[#C9A24B] hover:underline"
                      >
                        {isActiveMember
                          ? membership?.tier === 'patron'
                            ? 'Patron Member →'
                            : 'Fiction Member →'
                          : 'Free Reader Tier →'}
                      </button>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-3">
                      <span className="font-display text-[#4E605D] dark:text-[#8FA6A2]">
                        Sunday Dispatch
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('newsletter')}
                        className="font-display font-bold text-[#07524C] dark:text-[#C9A24B] hover:underline"
                      >
                        {newsletterOptIn ? cadence.replace(/_/g, ' ') : 'Paused'} →
                      </button>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-3">
                      <span className="font-display text-[#4E605D] dark:text-[#8FA6A2]">
                        Display Appearance
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('appearance')}
                        className="font-display font-bold text-[#07524C] dark:text-[#C9A24B] hover:underline"
                      >
                        {theme === 'dark' ? 'Dark Mode' : 'Light Mode'} →
                      </button>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-3">
                      <span className="font-display text-[#4E605D] dark:text-[#8FA6A2]">
                        Saved Bookmarks
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('shelf')}
                        className="font-display font-bold text-[#07524C] dark:text-[#C9A24B] hover:underline"
                      >
                        {savedArticles.length} saved →
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            ))}

          {/* 3. MEMBERSHIP & FICTION DESK PASS */}
          {activeTab === 'membership' &&
            (!user ? (
              renderSignInGate('Sign in to activate or manage your Fiction Desk pass.')
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8 items-start">
                <section
                  aria-labelledby="account-membership-heading"
                  className="md:col-span-7 nn-glass-strong rounded-xl p-5 sm:p-8 space-y-5 sm:space-y-6 overflow-hidden min-w-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#0C1F1E]/18 dark:border-white/10">
                    <div>
                      <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                        Fiction Desk Membership
                      </span>
                      <h2
                        id="account-membership-heading"
                        className="mt-1 font-display font-extrabold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
                      >
                        {isActiveMember
                          ? membership?.tier === 'patron'
                            ? 'Active Patron Member'
                            : 'Active Fiction Member'
                          : 'Free Reader Tier'}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => void refreshMembership()}
                      className="nn-glass nn-card-interactive rounded-xl inline-flex items-center gap-1.5 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] min-h-[38px]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Refresh Status
                    </button>
                  </div>

                  {membership ? (
                    <div className="p-4 rounded-xl border border-[#07524C]/45 dark:border-[#C9A24B]/45 bg-[#E7EEEB]/80 dark:bg-[#102826]/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-display">
                      <div>
                        <span className="block text-[#4E605D] dark:text-[#8FA6A2] uppercase text-[10px]">
                          Status
                        </span>
                        <strong className="uppercase text-[#0C1F1E] dark:text-[#E6EFEC]">
                          {membership.status}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[#4E605D] dark:text-[#8FA6A2] uppercase text-[10px]">
                          Tier
                        </span>
                        <strong className="uppercase text-[#0C1F1E] dark:text-[#E6EFEC]">
                          {membership.tier.replace(/_/g, ' ')}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[#4E605D] dark:text-[#8FA6A2] uppercase text-[10px]">
                          Source
                        </span>
                        <strong className="uppercase text-[#0C1F1E] dark:text-[#E6EFEC]">
                          {membership.source.replace(/_/g, ' ')}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[#4E605D] dark:text-[#8FA6A2] uppercase text-[10px]">
                          Valid Until
                        </span>
                        <strong className="font-mono-tabular text-[#0C1F1E] dark:text-[#E6EFEC]">
                          {membership.expiresAt ? membership.expiresAt.slice(0, 10) : 'Ongoing'}
                        </strong>
                      </div>
                    </div>
                  ) : (
                    <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed">
                      You currently have free reader access to all journalism, reviews, and opening
                      fiction teasers. Upgrade to unlock full original Nigerian fiction dispatches.
                    </p>
                  )}

                  <div className="space-y-4">
                    <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC]">
                      Select Membership Plan
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {plans.map((p) => {
                        const selected = selectedPlanId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedPlanId(p.id)}
                            aria-pressed={selected}
                            className={`text-left rounded-xl p-4 border-2 transition-all duration-150 active:scale-[0.98] overflow-hidden min-w-0 ${
                              selected
                                ? 'border-[#07524C] dark:border-[#C9A24B] bg-[#E7EEEB]/90 dark:bg-[#102826]/90 shadow-md'
                                : 'border-[#0C1F1E]/20 dark:border-white/15 bg-[#F6F2EA]/75 dark:bg-[#102826]/55 hover:border-[#07524C]/60 dark:hover:border-[#C9A24B]/60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-xs font-extrabold uppercase text-[#0C1F1E] dark:text-[#E6EFEC]">
                                {p.label}
                              </span>
                              {selected && (
                                <Check
                                  className="w-3.5 h-3.5 text-[#07524C] dark:text-[#C9A24B] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <div className="mt-1.5 font-mono-tabular text-sm font-bold text-[#07524C] dark:text-[#C9A24B]">
                              {p.ngnDisplay}
                            </div>
                            <div className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2]">
                              or {p.usdDisplay}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {paymentConfig &&
                    (paymentConfig.paystackConfigured || paymentConfig.stripeConfigured) ? (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {paymentConfig.paystackConfigured && (
                          <button
                            type="button"
                            disabled={checkoutBusy !== null}
                            onClick={() => void handleCheckout('paystack')}
                            className="rounded-xl inline-flex items-center gap-2 px-5 py-3 bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#07524C] hover:text-[#F6F2EA] dark:hover:bg-[#C9A24B] dark:hover:text-[#0C1F1E] shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 min-h-[44px]"
                          >
                            <CreditCard className="w-4 h-4" aria-hidden="true" />
                            {checkoutBusy === 'paystack'
                              ? 'Opening Paystack...'
                              : 'Pay with Paystack (NGN)'}
                          </button>
                        )}
                        {paymentConfig.stripeConfigured && (
                          <button
                            type="button"
                            disabled={checkoutBusy !== null}
                            onClick={() => void handleCheckout('stripe')}
                            className="nn-glass nn-card-interactive rounded-xl inline-flex items-center gap-2 px-5 py-3 border-[#07524C] dark:border-[#C9A24B] text-[#07524C] dark:text-[#C9A24B] font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#07524C] hover:text-[#F6F2EA] dark:hover:bg-[#C9A24B] dark:hover:text-[#0C1F1E] disabled:opacity-50 min-h-[44px]"
                          >
                            <CreditCard className="w-4 h-4" aria-hidden="true" />
                            {checkoutBusy === 'stripe'
                              ? 'Opening Stripe...'
                              : 'Pay with Stripe (USD)'}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="p-4 nn-glass rounded-xl flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1 max-w-md min-w-0">
                          <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0C1F1E] dark:text-[#E6EFEC]">
                            Editorial Reader Pass Mode
                          </p>
                          <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                            Online card checkout is currently paused. Editors can activate your{' '}
                            <span className="font-semibold text-[#0C1F1E] dark:text-[#E6EFEC]">
                              {plans.find((p) => p.id === selectedPlanId)?.label || 'Fiction Desk'}
                            </span>{' '}
                            pass directly using your account email ({user.email}).
                          </p>
                        </div>
                        <Link
                          to="/contact"
                          className="rounded-xl inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] min-h-[40px]"
                        >
                          Request Pass <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    )}

                    {checkoutMsg && (
                      <p
                        role="status"
                        className="font-display text-xs font-semibold text-[#07524C] dark:text-[#C9A24B] break-words"
                      >
                        {checkoutMsg}
                      </p>
                    )}
                    {checkoutError && (
                      <p
                        role="alert"
                        className="rounded-xl px-3 py-2 bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold break-words"
                      >
                        {checkoutError}
                      </p>
                    )}
                  </div>
                </section>

                {/* Fiction Desk Highlights (Collapsible on mobile) */}
                <section
                  aria-labelledby="account-fiction-heading"
                  className="md:col-span-5 nn-glass rounded-xl p-4 sm:p-8 space-y-4 sm:space-y-5 overflow-hidden min-w-0"
                >
                  <button
                    type="button"
                    aria-expanded={fictionDrawerOpen}
                    onClick={() => setFictionDrawerOpen((v) => !v)}
                    className="md:hidden w-full flex items-center justify-between gap-2 text-left min-h-[44px]"
                  >
                    <span className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] min-w-0">
                      <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">Fiction Desk Dispatches ({fictionStories.length})</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#07524C] dark:text-[#C9A24B] transition-transform duration-200 ${
                        fictionDrawerOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <div className={`${fictionDrawerOpen ? 'block' : 'hidden md:block'} space-y-4 sm:space-y-5`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="hidden md:flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                        <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Fiction Desk Dispatches
                      </div>
                      <Link
                        to="/series/fiction-desk"
                        className="editorial-link font-display text-xs font-bold uppercase tracking-wider"
                      >
                        Browse Series →
                      </Link>
                    </div>
                    <h2
                      id="account-fiction-heading"
                      className="font-display font-extrabold text-xl sm:text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
                    >
                      {isActiveMember || isStaff
                        ? 'Unlocked for Your Account'
                        : 'Member-Only Original Fiction'}
                    </h2>
                    {fictionStories.length === 0 ? (
                      <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                        New serialized fiction stories will appear here as editors publish to the
                        Fiction Desk.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#0C1F1E]/18 dark:divide-white/10">
                        {fictionStories.map((story) => (
                          <div key={story.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-display font-bold uppercase tracking-[0.14em]">
                              <span className="text-[#07524C] dark:text-[#C9A24B]">
                                {story.franchise || 'Fiction Desk'}
                              </span>
                              <span
                                className={
                                  isActiveMember || isStaff
                                    ? 'rounded-md px-2 py-0.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E]'
                                    : 'rounded-md px-2 py-0.5 bg-[#C9A24B] text-[#0C1F1E]'
                                }
                              >
                                {isActiveMember || isStaff ? 'Full Access' : 'Preview + Member Wall'}
                              </span>
                            </div>
                            <Link
                              to={`/stories/${story.slug}`}
                              className="block font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#C9A24B] break-words"
                            >
                              {story.title}
                            </Link>
                            <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] line-clamp-2 break-words">
                              {story.deck}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            ))}

          {/* 4. NEWSLETTER & DISPATCHES */}
          {activeTab === 'newsletter' &&
            (!user ? (
              renderSignInGate('Sign in to customize your Sunday Dispatch delivery cadence.')
            ) : (
              <section
                aria-labelledby="account-newsletter-heading"
                className="max-w-3xl nn-glass rounded-xl p-6 sm:p-8 space-y-5 overflow-hidden min-w-0"
              >
                <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Newsletter &amp; Email Dispatch Control
                </div>
                <h2
                  id="account-newsletter-heading"
                  className="font-display font-extrabold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
                >
                  Choose what arrives in your inbox
                </h2>

                {subscriptions.length > 0 && (
                  <div className="p-4 nn-card-solid rounded-xl border border-[#0C1F1E]/14 dark:border-white/10 space-y-2 overflow-hidden min-w-0">
                    <p className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                      Synced Dispatch Records ({subscriptions.length})
                    </p>
                    <div className="divide-y divide-[#0C1F1E]/12 dark:divide-white/10">
                      {subscriptions.map((sub) => (
                        <div
                          key={sub.id}
                          className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs font-display"
                        >
                          <span className="font-semibold text-[#0C1F1E] dark:text-[#E6EFEC] break-all">
                            {sub.email}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[#4E605D] dark:text-[#8FA6A2] capitalize">
                              {(sub.cadence || 'sunday_dispatch').replace(/_/g, ' ')}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                sub.status === 'active'
                                  ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E]'
                                  : 'bg-[#0C1F1E]/12 dark:bg-white/12 text-[#4E605D] dark:text-[#8FA6A2]'
                              }`}
                            >
                              {sub.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleSaveNewsletterPreferences} className="space-y-5">
                  <div>
                    <p className="font-display text-xs font-bold uppercase tracking-wider mb-2 text-[#0C1F1E] dark:text-[#E6EFEC]">
                      Dispatch Cadence
                    </p>
                    <AccessibleFilterBar
                      label="Select newsletter cadence"
                      options={cadenceOptions}
                      value={cadence}
                      onChange={setCadence}
                      accent="petrol"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer text-sm font-serif-body text-[#0C1F1E] dark:text-[#E6EFEC]">
                    <input
                      type="checkbox"
                      checked={newsletterOptIn}
                      onChange={(e) => setNewsletterOptIn(e.target.checked)}
                      className="mt-1 accent-[#07524C] dark:accent-[#C9A24B] w-4 h-4 rounded shrink-0"
                    />
                    <span className="break-words">
                      Keep my email ({user.email}) subscribed to Nervy Noise dispatches (untick to
                      pause or unsubscribe cleanly).
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={prefSaving}
                    className="rounded-xl px-5 py-2.5 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] min-h-[44px]"
                  >
                    {prefSaving ? 'Updating...' : 'Save Dispatch Preferences'}
                  </button>
                  {prefMsg && (
                    <p
                      role="status"
                      className="font-display text-xs font-bold text-[#07524C] dark:text-[#C9A24B]"
                    >
                      {prefMsg}
                    </p>
                  )}
                </form>
              </section>
            ))}

          {/* 5. READING SHELF & LOCAL DATA */}
          {activeTab === 'shelf' && (
            <div className="space-y-8">
              {/* Continue Reading & Reading History */}
              <section aria-labelledby="account-history-heading" className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                      Reading Progress {library?.readingProgress ? '· Cloud Synced' : '· Active on Device'}
                    </p>
                    <h2
                      id="account-history-heading"
                      className="mt-1 font-display font-bold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
                    >
                      Continue Reading &amp; History ({readingHistoryItems.length})
                    </h2>
                  </div>
                  <Link
                    to="/stories"
                    className="editorial-link inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider"
                  >
                    Find Another Essay <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {readingHistoryItems.length === 0 ? (
                  <div className="nn-glass rounded-xl p-5 sm:p-6 overflow-hidden min-w-0">
                    <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                      Open any essay or issue chapter and scroll through it—your exact reading position
                      and completion milestones will appear here automatically.
                    </p>
                  </div>
                ) : (
                  <EchoStagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                    {readingHistoryItems.map(({ article: art, entry }) => {
                      const finished = entry.percent >= 95;
                      return (
                        <EchoItem key={art.id}>
                          <div className="h-full nn-glass nn-card-interactive rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 overflow-hidden min-w-0">
                            <div className="space-y-2.5 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-display font-bold uppercase tracking-[0.14em]">
                                <span className="text-[#07524C] dark:text-[#C9A24B] truncate">
                                  {art.departmentSlug.replace(/-/g, ' ')}
                                </span>
                                <span
                                  className={`font-mono-tabular rounded-md px-1.5 py-0.5 shrink-0 ${
                                    finished
                                      ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E]'
                                      : 'bg-[#C9A24B] text-[#0C1F1E]'
                                  }`}
                                >
                                  {finished ? 'Completed' : `${entry.percent}% read`}
                                </span>
                              </div>
                              <h3 className="font-display font-bold text-base sm:text-lg text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                                <Link
                                  to={`/stories/${art.slug}?resume=1`}
                                  className="hover:text-[#07524C] dark:hover:text-[#C9A24B]"
                                >
                                  {art.title}
                                </Link>
                              </h3>
                              <div
                                aria-hidden="true"
                                className="h-1.5 w-full rounded-full bg-[#0C1F1E]/14 dark:bg-white/14 overflow-hidden"
                              >
                                <div
                                  className="h-full rounded-full bg-[#07524C] dark:bg-[#C9A24B] transition-all duration-200"
                                  style={{ width: `${entry.percent}%` }}
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#0C1F1E]/15 dark:border-white/10">
                              <Link
                                to={finished ? `/stories/${art.slug}` : `/stories/${art.slug}?resume=1`}
                                className="inline-flex items-center gap-1 font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B] hover:underline"
                              >
                                {finished ? 'Read Again →' : 'Continue Reading →'}
                              </Link>
                              <div className="flex items-center gap-3">
                                {!finished && (
                                  <button
                                    type="button"
                                    onClick={() => markArticleCompleted(art.slug)}
                                    className="font-display text-[11px] font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#C9A24B]"
                                  >
                                    Mark Done
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => clearReadingProgressForSlug(art.slug)}
                                  aria-label={`Clear reading progress for ${art.title}`}
                                  className="font-display text-[11px] font-semibold text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#DC3322] dark:hover:text-[#FF5A45]"
                                >
                                  Clear
                                </button>
                              </div>
                            </div>
                          </div>
                        </EchoItem>
                      );
                    })}
                  </EchoStagger>
                )}
              </section>

              <section aria-labelledby="account-shelf-heading" className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                      Reading Shelf {library ? '· Cloud Synced' : '· Saved on This Device'}
                    </p>
                    <h2
                      id="account-shelf-heading"
                      className="mt-1 font-display font-bold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
                    >
                      Saved Bookmarks ({savedArticles.length})
                    </h2>
                  </div>
                  <Link
                    to="/stories"
                    className="editorial-link inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider"
                  >
                    Explore Stories <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {savedArticles.length === 0 ? (
                  <EditorialEmptyState
                    compact
                    mark="n"
                    eyebrow="Reading Shelf Empty"
                    title="No saved dispatches yet."
                    description="Use the Save for Sunday button on any story card or article page to keep a synced queue of weekend reads."
                    actionTo="/stories"
                    actionLabel="Browse Stories"
                  />
                ) : (
                  <EchoStagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                    {savedArticles.map((art) => {
                      const pct = progressMap[art.slug]?.percent;
                      return (
                        <EchoItem key={art.id}>
                          <div className="h-full nn-glass nn-card-interactive rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4 overflow-hidden min-w-0">
                            <div className="space-y-2 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-display font-bold uppercase tracking-[0.14em]">
                                <span className="text-[#07524C] dark:text-[#C9A24B] truncate">
                                  {art.departmentSlug.replace(/-/g, ' ')}
                                </span>
                                {typeof pct === 'number' && pct >= 5 && (
                                  <span className="font-mono-tabular rounded-md px-1.5 py-0.5 bg-[#C9A24B] text-[#0C1F1E] shrink-0">
                                    {pct >= 95 ? 'Finished' : `${pct}% read`}
                                  </span>
                                )}
                              </div>
                              <h3 className="font-display font-bold text-lg text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                                <Link
                                  to={`/stories/${art.slug}`}
                                  className="hover:text-[#07524C] dark:hover:text-[#C9A24B]"
                                >
                                  {art.title}
                                </Link>
                              </h3>
                              <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] line-clamp-2 break-words">
                                {art.deck}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#0C1F1E]/18 dark:border-white/10">
                              <Link
                                to={`/stories/${art.slug}`}
                                className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#C9A24B]"
                              >
                                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                                Read Story
                              </Link>
                              <button
                                type="button"
                                onClick={() => void handleRemoveBookmark(art.slug)}
                                aria-label={`Remove ${art.title} from reading shelf`}
                                className="inline-flex items-center gap-1 font-display text-xs font-semibold text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#DC3322] dark:hover:text-[#FF5A45]"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Remove
                              </button>
                            </div>
                          </div>
                        </EchoItem>
                      );
                    })}
                  </EchoStagger>
                )}
              </section>

              {/* Saved Marginalia / Highlighted Quotes */}
              <section aria-labelledby="account-quotes-heading" className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                      Marginalia Highlights
                    </p>
                    <h2
                      id="account-quotes-heading"
                      className="mt-1 font-display font-bold text-2xl text-[#0C1F1E] dark:text-[#E6EFEC]"
                    >
                      Saved Lines ({savedQuotes.length})
                    </h2>
                  </div>
                </div>

                {savedQuotes.length === 0 ? (
                  <div className="nn-glass rounded-xl p-5 sm:p-6 overflow-hidden min-w-0">
                    <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                      Select any memorable sentence while reading an essay and tap{' '}
                      <strong className="text-[#0C1F1E] dark:text-[#E6EFEC]">Save Line</strong> to
                      collect your favorite passages here.
                    </p>
                  </div>
                ) : (
                  <EchoStagger className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {savedQuotes.map((entry) => (
                      <EchoItem key={entry.id}>
                        <article className="h-full nn-card-solid rounded-xl border border-[#0C1F1E]/15 dark:border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-3 overflow-hidden min-w-0">
                          <div className="space-y-2 min-w-0">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B]">
                              <span className="inline-flex items-center gap-1.5">
                                <Quote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                Passage
                              </span>
                              <time className="font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">
                                {entry.savedAt.slice(0, 10)}
                              </time>
                            </div>
                            <blockquote className="font-serif-body italic text-sm sm:text-base text-[#0C1F1E] dark:text-[#E6EFEC] leading-relaxed break-words">
                              “{entry.quote}”
                            </blockquote>
                            <Link
                              to={`/stories/${entry.slug}`}
                              className="inline-block font-display text-xs font-bold text-[#07524C] dark:text-[#C9A24B] hover:underline break-words"
                            >
                              From: {entry.title} →
                            </Link>
                          </div>

                          <div className="pt-2.5 border-t border-[#0C1F1E]/15 dark:border-white/10 flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => void handleCopyQuote(entry)}
                              className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:text-[#07524C] dark:hover:text-[#C9A24B] min-h-[38px]"
                            >
                              {copiedQuoteId === entry.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  Copy Quote
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveQuote(entry.id)}
                              aria-label={`Remove saved quote from ${entry.title}`}
                              className="inline-flex items-center gap-1 font-display text-xs font-semibold text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#DC3322] dark:hover:text-[#FF5A45] min-h-[38px]"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Remove
                            </button>
                          </div>
                        </article>
                      </EchoItem>
                    ))}
                  </EchoStagger>
                )}
              </section>

              {/* Privacy & Local Data Management */}
              <section className="nn-glass rounded-xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 overflow-hidden min-w-0">
                <div className="space-y-1 max-w-xl min-w-0">
                  <h3 className="font-display text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                    Reading History &amp; Privacy Controls
                  </h3>
                  <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2]">
                    Download a copy of your saved reading shelf and preferences, or clear cached
                    reading progress stored on this browser.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportReaderData}
                    className="nn-glass nn-card-interactive rounded-xl inline-flex items-center gap-1.5 px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[40px]"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Export JSON
                  </button>

                  {!confirmClearLocal ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearLocal(true)}
                      className="rounded-xl px-4 py-2.5 border border-[#0C1F1E]/30 dark:border-white/20 font-display text-xs font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#DC3322] hover:text-[#0C1F1E] dark:hover:border-[#FF5A45] dark:hover:text-[#E6EFEC] min-h-[40px]"
                    >
                      Clear Local Cache
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleClearLocalReadingCache}
                        className="rounded-xl px-3.5 py-2 bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold uppercase min-h-[40px]"
                      >
                        Confirm Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearLocal(false)}
                        className="rounded-xl px-3 py-2 border border-[#0C1F1E]/25 dark:border-white/20 font-display text-xs font-semibold min-h-[40px]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </section>

              {settingsMsg && (
                <p
                  role="status"
                  className="nn-glass rounded-xl px-4 py-3 font-display text-xs font-bold text-[#07524C] dark:text-[#C9A24B] break-words"
                >
                  {settingsMsg}
                </p>
              )}
            </div>
          )}
        </TabPanelTransition>
      </AnimatePresence>
    </div>
  );
}
