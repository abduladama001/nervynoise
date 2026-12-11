import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardList,
  Compass,
  FileText,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  RefreshCw,
  Scale,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { EchoReveal, TabPanelTransition } from '../components/EditorialMotion';
import { useAuth } from '../context/AuthContext';
import { usePublicationData } from '../context/PublicationDataContext';
import {
  clearDemoRecordsFromFirestore,
  fetchAllArticleReactionsForStaff,
  fetchAllArticlesForStaff,
  fetchAllDilemmasForStaff,
  fetchAllIssuesForStaff,
  fetchAllMembershipsForStaff,
  fetchAllRankingsForStaff,
  fetchAllReviewsForStaff,
  fetchEditorialActivity,
  fetchEditorialTasks,
  fetchMediaLibrary,
  fetchPolls,
  fetchStaffRoles,
  fetchSubmissionsForStaff,
  fetchSubscribersForStaff,
  fetchUsersForSuperAdmin,
  getLocalDemoSubmissions,
  getLocalMailroomLetters,
  logEditorialActivity,
  purgeAllSiteDataFromFirestore,
} from '../services/editorialService';
import type {
  Article,
  ArticleReactionCounts,
  ArticleStatus,
  Dilemma,
  EditorialActivityEvent,
  EditorialTask,
  Issue,
  MediaAsset,
  NewsletterSubscriber,
  Poll,
  Ranking,
  ReaderMembership,
  Review,
  Submission,
  UserAccount,
  UserRole,
} from '../types/editorial';
import { useHead } from '../components/SeoHead';
import { AdminArticlesTab } from '../components/admin/AdminArticlesTab';
import {
  AdminDesksAndContributorsTab,
  AdminIssuesTab,
  AdminMediaTab,
  AdminReviewsRankingsDilemmasTab,
} from '../components/admin/AdminEditorialTabs';
import {
  AdminNewsletterTab,
  AdminSettingsAndRolesTab,
  AdminSubmissionsTab,
} from '../components/admin/AdminQueueAndSettingsTabs';
import {
  AdminActivityLogTab,
  AdminOverviewTracking,
  AdminProductionTrackerTab,
  AdminReaderPulseTab,
} from '../components/admin/AdminTrackingTabs';

type AdminTab =
  | 'overview'
  | 'tracker'
  | 'pulse'
  | 'activity'
  | 'articles'
  | 'issues'
  | 'desks'
  | 'media'
  | 'verdict'
  | 'submissions'
  | 'newsletter'
  | 'settings';

export function AdminPage() {
  const {
    user,
    role,
    authReady,
    isSuperAdmin,
    isEditor,
    isStaff,
    authError,
    isSigningIn,
    clearAuthError,
    signInWithGoogle,
    logout,
  } = useAuth();
  const { refreshData } = usePublicationData();

  useHead({
    title:
      !authReady || !user || !isStaff
        ? 'Editorial Desk Sign-In — Nervy Noise'
        : 'Editorial Operations Console — Nervy Noise',
    description: 'Protected Nervy Noise editorial CMS, tracking, and newsroom workflow console.',
    path: '/admin',
    noIndex: true,
  });

  const [tab, setTab] = useState<AdminTab>('overview');
  const [articleStatusFilter, setArticleStatusFilter] = useState<'all' | ArticleStatus>('all');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const [articles, setArticles] = useState<Article[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [dilemmas, setDilemmas] = useState<Dilemma[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [memberships, setMemberships] = useState<ReaderMembership[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [tasks, setTasks] = useState<EditorialTask[]>([]);
  const [activityLog, setActivityLog] = useState<EditorialActivityEvent[]>([]);
  const [reactions, setReactions] = useState<ArticleReactionCounts[]>([]);
  const [staffRoles, setStaffRoles] = useState<
    Array<{ uid: string; email: string; role: UserRole; displayName?: string }>
  >([]);

  const loadWorkspace = useCallback(async () => {
    if (!user || !isStaff) return;
    setLoading(true);
    try {
      const [arts, tsks, acts, reacts] = await Promise.all([
        fetchAllArticlesForStaff(user.uid, isEditor),
        fetchEditorialTasks(),
        fetchEditorialActivity(),
        fetchAllArticleReactionsForStaff(),
      ]);
      setArticles(arts);
      setTasks(tsks);
      setActivityLog(acts);
      setReactions(reacts);

      if (isEditor) {
        const [iss, revs, rnks, dils, pls, subs, news, mems, med] = await Promise.all([
          fetchAllIssuesForStaff(),
          fetchAllReviewsForStaff(),
          fetchAllRankingsForStaff(),
          fetchAllDilemmasForStaff(),
          fetchPolls(),
          fetchSubmissionsForStaff(),
          fetchSubscribersForStaff(),
          fetchAllMembershipsForStaff(),
          fetchMediaLibrary(),
        ]);
        setIssues(iss);
        setReviews(revs);
        setRankings(rnks);
        setDilemmas(dils);
        setPolls(pls);
        setSubmissions(subs);
        setSubscribers(news);
        setMemberships(mems);
        setMedia(med);
      }

      if (isSuperAdmin) {
        const [roles, registeredUsers] = await Promise.all([
          fetchStaffRoles(),
          fetchUsersForSuperAdmin(),
        ]);
        setStaffRoles(roles);
        setUsers(registeredUsers);
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to load editorial workspace.');
    } finally {
      setLoading(false);
    }
  }, [user, isStaff, isEditor, isSuperAdmin]);

  useEffect(() => {
    if (authReady && isStaff) {
      void loadWorkspace();
    }
  }, [authReady, isStaff, loadWorkspace]);

  const handleClearDemo = async () => {
    setLoading(true);
    setStatusMsg('');
    try {
      const count = await clearDemoRecordsFromFirestore();
      void logEditorialActivity({
        action: 'Cleared demo-tagged records from Firestore',
        targetType: 'settings',
        targetId: 'demo-cleanup',
        targetTitle: `${count} demo records removed`,
      });
      await loadWorkspace();
      await refreshData();
      setStatusMsg(`Removed ${count} demo-tagged records from Firestore.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Clear failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePurgeSite = async () => {
    if (!user || !isSuperAdmin) return;
    setLoading(true);
    setStatusMsg('');
    try {
      const count = await purgeAllSiteDataFromFirestore(user.uid);
      await loadWorkspace();
      await refreshData();
      setStatusMsg(
        `Clean site reset complete: removed ${count} database records and cleared browser caches. Your Super Admin account remains intact.`
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Workspace wipe failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <span className="inline-block px-5 py-2.5 rounded-xl nn-glass font-display text-xs font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2]">
          Verifying editorial session...
        </span>
      </div>
    );
  }

  // Unauthenticated or unauthorized visitor gate (zero protected operational info leaked)
  if (!user || !isStaff) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <EchoReveal immediate>
          <div className="nn-glass rounded-xl p-6 sm:p-8 space-y-5 overflow-hidden min-w-0">
            <div className="flex items-center gap-2 text-[#07524C] dark:text-[#C9A24B] font-display text-xs font-bold uppercase tracking-[0.14em]">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              Protected Editorial Desk
            </div>
            <h1 className="font-display font-extrabold text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              Nervy Noise Admin
            </h1>

            {!user ? (
              <>
                <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed">
                  Sign in with an authorized Google account to manage articles, issues, production
                  assignments, reader signals, and publication settings.
                </p>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  disabled={isSigningIn}
                  className="w-full py-3.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed transition-all min-h-[44px]"
                >
                  {isSigningIn ? 'Opening Google Sign-In...' : 'Sign In with Google'}
                </button>
                {authError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold break-words flex items-start justify-between gap-2"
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
              </>
            ) : (
              <div className="space-y-4">
                <p className="font-serif-body text-sm text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  Signed in as <strong>{user.email}</strong> (Role: <code>{role}</code>). Your account
                  does not have editorial permissions yet.
                </p>
                <p className="font-mono-tabular text-xs text-[#4E605D] dark:text-[#8FA6A2] break-all">
                  User UID for Super Admin assignment: {user.uid}
                </p>
                <button
                  type="button"
                  onClick={logout}
                  className="px-4 py-2 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold uppercase hover:border-[#DC3322] dark:hover:border-[#FF5A45] active:scale-[0.98] transition-all min-h-[40px]"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </EchoReveal>
      </div>
    );
  }

  const urgentTaskCount = tasks.filter((t) => t.priority === 'urgent' && t.stage !== 'published').length;
  const localPendingCount =
    getLocalDemoSubmissions().filter((s) => !s.reviewStatus || s.reviewStatus === 'new' || s.reviewStatus === 'in_review').length +
    getLocalMailroomLetters().filter((l) => !l.reviewStatus || l.reviewStatus === 'new' || l.reviewStatus === 'in_review').length;
  const pendingSubmissionCount =
    submissions.filter((s) => s.status === 'pending' || s.status === 'in_review').length + localPendingCount;

  const navGroups: Array<{
    groupLabel: string;
    items: Array<{
      id: AdminTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badgeCount?: number;
      editorOnly?: boolean;
    }>;
  }> = [
    {
      groupLabel: 'Command & Tracking',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'tracker', label: 'Production Tracker', icon: ClipboardList, badgeCount: urgentTaskCount },
        { id: 'pulse', label: 'Reader Pulse & Export', icon: BarChart3 },
        { id: 'activity', label: 'Activity Log', icon: Activity },
      ],
    },
    {
      groupLabel: 'Publishing & Desks',
      items: [
        { id: 'articles', label: 'Articles', icon: FileText, badgeCount: articles.filter((a) => a.status === 'ready_for_review').length },
        { id: 'issues', label: 'Issues', icon: BookOpen, editorOnly: true },
        { id: 'desks', label: 'Desks & Writers', icon: Compass, editorOnly: true },
        { id: 'media', label: 'Media Library', icon: ImageIcon, editorOnly: true },
        { id: 'verdict', label: 'Verdict & Dilemmas', icon: Scale, editorOnly: true },
      ],
    },
    {
      groupLabel: 'Audience & Governance',
      items: [
        { id: 'submissions', label: 'Moderation Queue', icon: Inbox, badgeCount: pendingSubmissionCount, editorOnly: true },
        { id: 'newsletter', label: 'Newsletter & Members', icon: Mail, editorOnly: true },
        { id: 'settings', label: 'Settings & Roles', icon: Settings, editorOnly: true },
      ],
    },
  ];

  const allFlatItems = navGroups.flatMap((g) => g.items);
  const currentTabMeta = allFlatItems.find((i) => i.id === tab) || allFlatItems[0];

  const handleSelectTab = (next: AdminTab) => {
    setTab(next);
    setMobileNavOpen(false);
  };

  const handleJumpToArticlesFilter = (nextFilter: 'all' | ArticleStatus) => {
    setArticleStatusFilter(nextFilter);
    setTab('articles');
    setMobileNavOpen(false);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 items-start">
        {/* Mobile Sidebar Toggle Bar */}
        <div className="w-full lg:hidden nn-glass rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-3 overflow-hidden min-w-0">
          <div className="min-w-0">
            <span className="block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] truncate">
              Newsroom Console · {role.replace(/_/g, ' ')}
            </span>
            <h1 className="font-display font-extrabold text-lg sm:text-xl text-[#0C1F1E] dark:text-[#E6EFEC] truncate">
              {currentTabMeta.label}
            </h1>
          </div>
          <button
            type="button"
            aria-expanded={mobileNavOpen}
            aria-label="Toggle editorial console navigation"
            onClick={() => setMobileNavOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold uppercase whitespace-nowrap shrink-0 active:scale-[0.98] transition-all min-h-[44px]"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            Sections
          </button>
        </div>

        {/* Left Editorial Operations Sidebar */}
        <aside
          aria-label="Editorial desk sections"
          className={`${
            mobileNavOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-64 shrink-0 nn-glass rounded-xl p-4 space-y-5 sm:space-y-6 overflow-hidden`}
        >
          <div className="pb-3 border-b border-[#0C1F1E]/18 dark:border-white/10">
            <div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#07524C] dark:text-[#C9A24B]">
              Nervy Noise Operations
            </div>
            <div className="mt-1 font-display font-extrabold text-base text-[#0C1F1E] dark:text-[#E6EFEC]">
              Editorial Desk
            </div>
            <div className="mt-0.5 font-display text-[11px] text-[#4E605D] dark:text-[#8FA6A2] capitalize">
              Role: {role.replace(/_/g, ' ')}
            </div>
          </div>

          <nav className="space-y-5">
            {navGroups.map((group) => {
              const items = group.items.filter((item) => !item.editorOnly || isEditor);
              if (items.length === 0) return null;
              return (
                <div key={group.groupLabel} className="space-y-1">
                  <div className="px-2 pb-1 font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                    {group.groupLabel}
                  </div>
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => handleSelectTab(item.id)}
                        className={`relative w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left font-display text-xs font-bold transition-colors whitespace-nowrap shrink-0 min-h-[42px] ${
                          active
                            ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                            : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#0C1F1E]/8 dark:hover:bg-[#E6EFEC]/8'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="admin-active-tab"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 z-0 rounded-xl bg-[#07524C] dark:bg-[#C9A24B] shadow-sm"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-2.5 truncate">
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                          <span
                            className={`relative z-10 px-1.5 py-0.5 rounded-md font-mono-tabular text-[10px] font-bold ${
                              active
                                ? 'bg-[#C9A24B] text-[#0C1F1E]'
                                : 'bg-[#0C1F1E]/12 dark:bg-[#E6EFEC]/15 text-[#0C1F1E] dark:text-[#E6EFEC]'
                            }`}
                          >
                            {item.badgeCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace Column */}
        <div className="flex-1 min-w-0 w-full space-y-4 sm:space-y-6">
          {/* Top Utility Header Bar */}
          <header className="nn-glass rounded-xl px-4 py-3 sm:px-5 sm:py-4 flex flex-wrap items-center justify-between gap-3 overflow-hidden min-w-0">
            <div className="hidden lg:block min-w-0">
              <div className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                Nervy Noise CMS / {currentTabMeta.label}
              </div>
              <h1 className="mt-0.5 font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] truncate">
                {currentTabMeta.label}
              </h1>
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 w-full lg:w-auto">
              <span className="text-xs font-display text-[#4E605D] dark:text-[#8FA6A2] truncate max-w-[180px] sm:max-w-none mr-auto lg:mr-1">
                {user.email}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void loadWorkspace()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold uppercase hover:border-[#07524C] dark:hover:border-[#C9A24B] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 min-h-[42px]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold uppercase hover:border-[#DC3322] dark:hover:border-[#FF5A45] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 min-h-[42px]"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          </header>

          {statusMsg && (
            <div
              role="status"
              className="p-4 rounded-xl nn-glass text-[#07524C] dark:text-[#C9A24B] font-display text-xs font-bold break-words"
            >
              {statusMsg}
            </div>
          )}

          <AnimatePresence mode="wait">
            <TabPanelTransition tabKey={tab}>
              {tab === 'overview' && (
                <AdminOverviewTracking
                  articles={articles}
                  issues={issues}
                  submissions={submissions}
                  subscribers={subscribers}
                  tasks={tasks}
                  reactions={reactions}
                  activityLog={activityLog}
                  loading={loading}
                  onNavigateTab={(t) => handleSelectTab(t as AdminTab)}
                  onJumpToArticlesFilter={handleJumpToArticlesFilter}
                  onClearDemo={handleClearDemo}
                  onPurgeSite={handlePurgeSite}
                />
              )}

              {tab === 'tracker' && (
                <AdminProductionTrackerTab
                  tasks={tasks}
                  articles={articles}
                  onReload={loadWorkspace}
                />
              )}

              {tab === 'pulse' && (
                <AdminReaderPulseTab
                  articles={articles}
                  reactions={reactions}
                  polls={polls}
                  reviews={reviews}
                  submissions={submissions}
                />
              )}

              {tab === 'activity' && <AdminActivityLogTab activityLog={activityLog} />}

              {tab === 'articles' && (
                <AdminArticlesTab
                  articles={articles}
                  initialStatusFilter={articleStatusFilter}
                  onReload={loadWorkspace}
                />
              )}

              {tab === 'issues' && isEditor && (
                <AdminIssuesTab issues={issues} onReload={loadWorkspace} />
              )}

              {tab === 'desks' && isEditor && (
                <AdminDesksAndContributorsTab onReload={loadWorkspace} />
              )}

              {tab === 'media' && isEditor && <AdminMediaTab media={media} onReload={loadWorkspace} />}

              {tab === 'verdict' && isEditor && (
                <AdminReviewsRankingsDilemmasTab
                  reviews={reviews}
                  rankings={rankings}
                  dilemmas={dilemmas}
                  polls={polls}
                  onReload={loadWorkspace}
                />
              )}

              {tab === 'submissions' && isEditor && (
                <AdminSubmissionsTab submissions={submissions} onReload={loadWorkspace} />
              )}

              {tab === 'newsletter' && isEditor && (
                <AdminNewsletterTab
                  subscribers={subscribers}
                  memberships={memberships}
                  users={users}
                  onReload={loadWorkspace}
                />
              )}

              {tab === 'settings' && isEditor && (
                <AdminSettingsAndRolesTab staffRoles={staffRoles} onReload={loadWorkspace} />
              )}
            </TabPanelTransition>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
