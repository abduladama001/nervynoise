import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePublicationData } from '../../context/PublicationDataContext';
import {
  deleteEditorialTask,
  getLocalDemoSubmissions,
  getLocalMailroomLetters,
  saveArticle,
  saveEditorialTask,
} from '../../services/editorialService';
import type {
  Article,
  ArticleReactionCounts,
  ArticleStatus,
  Dilemma,
  EditorialActivityEvent,
  EditorialTask,
  Issue,
  NewsletterSubscriber,
  Poll,
  ProductionStage,
  Review,
  Submission,
} from '../../types/editorial';

const PIPELINE_STAGES: Array<{ key: ArticleStatus; label: string }> = [
  { key: 'draft', label: 'Draft' },
  { key: 'in_editing', label: 'In Editing' },
  { key: 'ready_for_review', label: 'Ready for Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'published', label: 'Published' },
  { key: 'archived', label: 'Archived' },
];

const TASK_STAGES: Array<{ key: ProductionStage; label: string }> = [
  { key: 'pitched', label: 'Pitched' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'drafting', label: 'Drafting' },
  { key: 'editing', label: 'Editing' },
  { key: 'fact_check', label: 'Fact Check' },
  { key: 'ready', label: 'Ready' },
  { key: 'published', label: 'Published' },
];

function formatTimestamp(val: unknown): string {
  if (!val) return 'Just now';
  if (typeof val === 'string') {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? val.slice(0, 16) : d.toLocaleString();
  }
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toLocaleString();
  }
  return 'Recorded';
}

// ---------- 1. EXECUTIVE OVERVIEW & OPERATIONS TRACKING ----------
export function AdminOverviewTracking({
  articles,
  issues,
  submissions,
  subscribers,
  tasks,
  reactions,
  activityLog,
  loading,
  onNavigateTab,
  onJumpToArticlesFilter,
  onClearDemo,
  onPurgeSite,
}: {
  articles: Article[];
  issues: Issue[];
  submissions: Submission[];
  subscribers: NewsletterSubscriber[];
  tasks: EditorialTask[];
  reactions: ArticleReactionCounts[];
  activityLog: EditorialActivityEvent[];
  loading: boolean;
  onNavigateTab: (tab: string) => void;
  onJumpToArticlesFilter: (status: 'all' | ArticleStatus) => void;
  onClearDemo: () => Promise<void>;
  onPurgeSite: () => Promise<void>;
}) {
  const { isEditor, isSuperAdmin } = useAuth();
  const [confirmPurge, setConfirmPurge] = useState(false);

  const trackingArticles = articles;

  const localQueuePending = useMemo(() => {
    const subs = getLocalDemoSubmissions().filter(
      (s) => !s.reviewStatus || s.reviewStatus === 'new' || s.reviewStatus === 'in_review'
    ).length;
    const letters = getLocalMailroomLetters().filter(
      (l) => !l.reviewStatus || l.reviewStatus === 'new' || l.reviewStatus === 'in_review'
    ).length;
    return subs + letters;
  }, []);

  const firestorePending = submissions.filter(
    (s) => s.status === 'pending' || s.status === 'in_review'
  ).length;
  const totalPendingQueue = firestorePending + localQueuePending;

  const publishedCount = trackingArticles.filter((a) => a.status === 'published').length;
  const activeDraftCount = trackingArticles.filter(
    (a) => a.status !== 'published' && a.status !== 'archived'
  ).length;
  const urgentTasks = tasks.filter((t) => t.priority === 'urgent' && t.stage !== 'published');
  const readyForReview = trackingArticles.filter((a) => a.status === 'ready_for_review');

  const totalReactions = useMemo(
    () => reactions.reduce((sum, r) => sum + r.convinced + r.other_side + r.hit_close, 0),
    [reactions]
  );

  // Readiness QA scoring across active/published articles
  const qaEvaluations = useMemo(() => {
    return trackingArticles
      .filter((a) => a.status !== 'archived')
      .map((art) => {
        const checks = [
          { label: 'Hero Image & Alt', ok: Boolean(art.heroImage && art.imageAlt) },
          { label: 'Credit', ok: Boolean(art.imageCredit) },
          { label: 'City / Moods', ok: Boolean(art.city && art.moods?.length) },
          { label: 'Voice Note', ok: Boolean(art.voiceNote?.transcript) },
          { label: 'Fact Checked', ok: Boolean(art.editorChecklist?.factChecked) },
          { label: 'Copy Edited', ok: Boolean(art.editorChecklist?.copyEdited) },
        ];
        const passed = checks.filter((c) => c.ok).length;
        const pct = Math.round((passed / checks.length) * 100);
        const missing = checks.filter((c) => !c.ok).map((c) => c.label);
        return { article: art, passed, total: checks.length, pct, missing };
      });
  }, [trackingArticles]);

  const overallReadinessPct = useMemo(() => {
    if (qaEvaluations.length === 0) return 0;
    return Math.round(qaEvaluations.reduce((s, e) => s + e.pct, 0) / qaEvaluations.length);
  }, [qaEvaluations]);

  const stageCounts = useMemo(() => {
    const map: Record<ArticleStatus, number> = {
      draft: 0,
      in_editing: 0,
      ready_for_review: 0,
      approved: 0,
      scheduled: 0,
      published: 0,
      archived: 0,
    };
    trackingArticles.forEach((a) => {
      map[a.status] = (map[a.status] || 0) + 1;
    });
    return map;
  }, [trackingArticles]);

  return (
    <div className="space-y-8 min-w-0">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 nn-glass rounded-xl overflow-hidden min-w-0">
          <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2]">
            Published Live
          </div>
          <div className="mt-1.5 font-mono-tabular text-3xl font-bold text-[#DC3322] dark:text-[#FF5A45]">
            {publishedCount}
          </div>
          <div className="mt-1 font-display text-[11px] text-[#4E605D] dark:text-[#8FA6A2] break-words">
            {articles.length} total in DB
          </div>
        </div>

        <div className="p-4 nn-glass rounded-xl overflow-hidden min-w-0">
          <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2]">
            In Pipeline
          </div>
          <div className="mt-1.5 font-mono-tabular text-3xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            {activeDraftCount + tasks.filter((t) => t.stage !== 'published').length}
          </div>
          <div className="mt-1 font-display text-[11px] text-[#4E605D] dark:text-[#8FA6A2] break-words">
            {tasks.filter((t) => t.stage !== 'published').length} active assignments
          </div>
        </div>

        <div className="p-4 nn-glass rounded-xl overflow-hidden min-w-0">
          <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2]">
            Moderation Queue
          </div>
          <div className="mt-1.5 font-mono-tabular text-3xl font-bold text-[#07524C] dark:text-[#C9A24B]">
            {totalPendingQueue}
          </div>
          <div className="mt-1 font-display text-[11px] text-[#4E605D] dark:text-[#8FA6A2] break-words">
            {firestorePending} cloud · {localQueuePending} local
          </div>
        </div>

        <div className="p-4 nn-glass rounded-xl overflow-hidden min-w-0">
          <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2]">
            Reader Signals
          </div>
          <div className="mt-1.5 font-mono-tabular text-3xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            {totalReactions}
          </div>
          <div className="mt-1 font-display text-[11px] text-[#4E605D] dark:text-[#8FA6A2] break-words">
            {subscribers.length} subscribers
          </div>
        </div>

        <div className="p-4 nn-glass rounded-xl overflow-hidden min-w-0">
          <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2]">
            QA Readiness
          </div>
          <div className="mt-1.5 font-mono-tabular text-3xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            {overallReadinessPct}%
          </div>
          <div className="mt-1 font-display text-[11px] text-[#4E605D] dark:text-[#8FA6A2] break-words">
            {issues.length} {issues.length === 1 ? 'edition' : 'editions'} in DB
          </div>
        </div>
      </div>

      {/* Story Pipeline Distribution */}
      <section className="p-6 nn-glass rounded-xl space-y-4 overflow-hidden min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
              Story Workflow Pipeline
            </h2>
            <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2]">
              Click any stage to filter and work through pieces in that status.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('tracker')}
            className="font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B] underline decoration-[#07524C] dark:decoration-[#C9A24B] hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 transition-colors"
          >
            Open Production Tracker →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {PIPELINE_STAGES.map((st) => {
            const count = stageCounts[st.key];
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => onJumpToArticlesFilter(st.key)}
                className="text-left p-3 rounded-xl border border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 bg-[#F6F2EA]/75 dark:bg-[#102826]/70 hover:border-[#DC3322] dark:hover:border-[#FF5A45] hover:-translate-y-0.5 active:scale-[0.98] transition-all min-w-0"
              >
                <div className="font-display text-[10px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] truncate">
                  {st.label}
                </div>
                <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                  {count}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Needs Attention & Live Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 nn-glass rounded-xl p-6 space-y-4 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#0C1F1E]/15 dark:border-[#E6EFEC]/15">
            <h2 className="font-display text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#DC3322] dark:text-[#FF5A45] shrink-0" aria-hidden="true" />
              <span>Needs Attention Right Now</span>
            </h2>
            <span className="font-mono-tabular text-xs text-[#4E605D] dark:text-[#8FA6A2] shrink-0">
              {urgentTasks.length + readyForReview.length + totalPendingQueue} items
            </span>
          </div>

          <ul className="divide-y divide-[#0C1F1E]/12 dark:divide-[#E6EFEC]/12 text-sm">
            {totalPendingQueue > 0 && (
              <li className="py-3 flex items-center justify-between gap-3 min-w-0">
                <div className="min-w-0">
                  <div className="font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    {totalPendingQueue} pending reader submissions & letters
                  </div>
                  <div className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                    Pitches, reader dilemmas, and Mailroom correspondence waiting for review.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('submissions')}
                  className="px-3 py-1.5 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/35 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold uppercase shrink-0 hover:border-[#DC3322] dark:hover:border-[#FF5A45] active:scale-[0.98] transition-all"
                >
                  Triage →
                </button>
              </li>
            )}

            {urgentTasks.slice(0, 3).map((t) => (
              <li key={t.id} className="py-3 flex items-center justify-between gap-3 min-w-0">
                <div className="min-w-0">
                  <div className="font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    <span className="inline-block px-1.5 py-0.5 mr-1.5 rounded-md bg-[#DC3322] text-[#FFFFFF] text-[10px] uppercase tracking-wider">
                      Urgent
                    </span>
                    {t.title}
                  </div>
                  <div className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                    Assigned to {t.assigneeName} · Stage: {t.stage.replace(/_/g, ' ')}
                    {t.targetDate ? ` · Due ${t.targetDate}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tracker')}
                  className="px-3 py-1.5 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/35 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold uppercase shrink-0 hover:border-[#DC3322] dark:hover:border-[#FF5A45] active:scale-[0.98] transition-all"
                >
                  Open
                </button>
              </li>
            ))}

            {readyForReview.slice(0, 3).map((art) => (
              <li key={art.id} className="py-3 flex items-center justify-between gap-3 min-w-0">
                <div className="min-w-0">
                  <div className="font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    Ready for Editor Sign-Off: {art.title}
                  </div>
                  <div className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                    By {art.authorName} · {art.departmentSlug}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onJumpToArticlesFilter('ready_for_review')}
                  className="px-3 py-1.5 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/35 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold uppercase shrink-0 hover:border-[#07524C] dark:hover:border-[#C9A24B] active:scale-[0.98] transition-all"
                >
                  Review
                </button>
              </li>
            ))}

            {totalPendingQueue === 0 && urgentTasks.length === 0 && readyForReview.length === 0 && (
              <li className="py-6 text-center font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                All urgent desk tasks, reviews, and moderation queues are clear.
              </li>
            )}
          </ul>
        </section>

        {/* Recent Newsroom Activity */}
        <section className="lg:col-span-6 nn-glass rounded-xl p-6 space-y-4 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#0C1F1E]/15 dark:border-[#E6EFEC]/15">
            <h2 className="font-display text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#07524C] dark:text-[#C9A24B] shrink-0" aria-hidden="true" />
              <span>Recent Newsroom Activity</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('activity')}
              className="font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B] underline decoration-[#07524C] dark:decoration-[#C9A24B] hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 transition-colors shrink-0"
            >
              Full Audit Log →
            </button>
          </div>

          {activityLog.length === 0 ? (
            <p className="py-6 text-center font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
              Editorial actions (article saves, status moves, commissions, queue decisions, and
              settings changes) will appear here chronologically.
            </p>
          ) : (
            <ul className="divide-y divide-[#0C1F1E]/12 dark:divide-[#E6EFEC]/12 text-xs">
              {activityLog.slice(0, 6).map((ev) => (
                <li key={ev.id} className="py-2.5 flex items-start justify-between gap-3 min-w-0">
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC] truncate">
                      {ev.action} — <span className="font-semibold">{ev.targetTitle}</span>
                    </div>
                    <div className="font-display text-[11px] text-[#4E605D] dark:text-[#8FA6A2] break-words">
                      {ev.actorEmail} {ev.details ? `· ${ev.details}` : ''}
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2] shrink-0">
                    {formatTimestamp(ev.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Editorial Quality & Metadata Readiness Matrix */}
      <section className="nn-glass rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#0C1F1E]/15 dark:border-[#E6EFEC]/15 flex flex-wrap items-center justify-between gap-3 bg-[#E7EEEB]/75 dark:bg-[#102826]/85">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
              Story Metadata &amp; QA Readiness Audit
            </h2>
            <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
              Tracks image alt text, photography credit, city/mood tags, voice notes, and editor sign-off.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('articles')}
            className="px-3.5 py-2 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all"
          >
            Open Articles →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#E7EEEB]/85 dark:bg-[#102826]/90 font-display uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2]">
              <tr>
                <th className="p-3">Essay</th>
                <th className="p-3">Status</th>
                <th className="p-3">Readiness</th>
                <th className="p-3">Missing Items</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0C1F1E]/12 dark:divide-[#E6EFEC]/12">
              {qaEvaluations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                    No essays in the database yet. Publish or draft an article in the Articles tab to track metadata readiness here.
                  </td>
                </tr>
              ) : (
                qaEvaluations.map(({ article, pct, missing }) => (
                  <tr key={article.id}>
                    <td className="p-3 font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                      <Link to={`/stories/${article.slug}`} className="hover:underline inline-flex items-center gap-1">
                        {article.title}
                        <ExternalLink className="w-3 h-3 opacity-60" aria-hidden="true" />
                      </Link>
                    </td>
                    <td className="p-3 font-display uppercase font-bold text-[#4E605D] dark:text-[#8FA6A2]">
                      {article.status.replace(/_/g, ' ')}
                    </td>
                    <td className="p-3 font-mono-tabular font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                      {pct}%
                    </td>
                    <td className="p-3 font-serif-body text-[#4E605D] dark:text-[#8FA6A2]">
                      {missing.length === 0 ? (
                        <span className="inline-flex items-center gap-1 font-display font-bold text-[#07524C] dark:text-[#C9A24B]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#07524C] dark:text-[#C9A24B]" aria-hidden="true" />
                          All QA checks complete
                        </span>
                      ) : (
                        missing.join(', ')
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live Firestore Cleanup & Clean-Slate Workspace Controls */}
      {isEditor && (
        <div className="p-6 nn-glass rounded-xl space-y-4 overflow-hidden min-w-0">
          <h2 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            Live Database Housekeeping
          </h2>
          <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] max-w-2xl break-words">
            This newsroom reads directly from live Firestore. Remove any leftover demo-tagged records, or reset the entire publication workspace to a completely clean slate.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={onClearDemo}
              className="px-5 py-2.5 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/35 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#07524C] hover:text-[#F6F2EA] hover:border-[#07524C] dark:hover:bg-[#C9A24B] dark:hover:text-[#0C1F1E] active:scale-[0.98] transition-all min-h-[42px]"
            >
              Clear Demo-Tagged Records
            </button>

            {isSuperAdmin && !confirmPurge && (
              <button
                type="button"
                disabled={loading}
                onClick={() => setConfirmPurge(true)}
                className="px-5 py-2.5 rounded-xl bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#b52719] active:scale-[0.98] transition-all min-h-[42px]"
              >
                Wipe All Content &amp; Reader Accounts
              </button>
            )}

            {isSuperAdmin && confirmPurge && (
              <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl border border-[#DC3322]/60 bg-[#DC3322]/10">
                <span className="font-display text-xs font-bold text-[#DC3322] dark:text-[#FF5A45]">
                  Permanently delete all articles, issues, reviews, contributors, and non-owner accounts?
                </span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    setConfirmPurge(false);
                    await onPurgeSite();
                  }}
                  className="px-4 py-2 rounded-lg bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#b52719] transition-all"
                >
                  Confirm Full Wipe
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setConfirmPurge(false)}
                  className="px-3 py-2 rounded-lg border border-[#0C1F1E]/30 dark:border-[#E6EFEC]/30 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- 2. PRODUCTION & COMMISSIONING TRACKER ----------
export function AdminProductionTrackerTab({
  tasks,
  articles,
  onReload,
}: {
  tasks: EditorialTask[];
  articles: Article[];
  onReload: () => Promise<void>;
}) {
  const { user, isEditor } = useAuth();
  const { departments, issues, refreshData } = usePublicationData();

  const [title, setTitle] = useState('');
  const [departmentSlug, setDepartmentSlug] = useState(departments[0]?.slug || 'opinion-desk');
  const [assigneeName, setAssigneeName] = useState('');
  const [stage, setStage] = useState<ProductionStage>('assigned');
  const [priority, setPriority] = useState<'standard' | 'urgent'>('standard');
  const [targetDate, setTargetDate] = useState('');
  const [issueNumber, setIssueNumber] = useState('');
  const [notes, setNotes] = useState('');

  const [stageFilter, setStageFilter] = useState<'all' | ProductionStage>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'urgent'>('all');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || title.trim().length < 3 || assigneeName.trim().length < 2) {
      setMsg('Enter an assignment title (min 3 chars) and assignee name.');
      return;
    }
    setSaving(true);
    setMsg('');
    try {
      await saveEditorialTask(
        {
          title: title.trim(),
          departmentSlug,
          assigneeName: assigneeName.trim(),
          stage,
          priority,
          targetDate: targetDate || undefined,
          issueNumber: issueNumber ? Number(issueNumber) : null,
          notes: notes.trim() || undefined,
          updatedByUid: user.uid,
        },
        true
      );
      setTitle('');
      setAssigneeName('');
      setTargetDate('');
      setIssueNumber('');
      setNotes('');
      await onReload();
      setMsg('Assignment added to Production Tracker.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to save assignment.');
    } finally {
      setSaving(false);
    }
  };

  const handleStageChange = async (task: EditorialTask, nextStage: ProductionStage) => {
    if (!user) return;
    setMsg('');
    try {
      await saveEditorialTask(
        {
          ...task,
          stage: nextStage,
          updatedByUid: user.uid,
        },
        false
      );
      await onReload();
      setMsg(`Moved “${task.title}” to ${nextStage.replace(/_/g, ' ')}.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to update stage.');
    }
  };

  const handleToggleChecklist = async (
    article: Article,
    key: 'factChecked' | 'copyEdited' | 'rightsCleared'
  ) => {
    if (!isEditor) return;
    setMsg('');
    try {
      const nextChecklist = {
        factChecked: Boolean(article.editorChecklist?.factChecked),
        copyEdited: Boolean(article.editorChecklist?.copyEdited),
        rightsCleared: Boolean(article.editorChecklist?.rightsCleared),
        [key]: !article.editorChecklist?.[key],
      };
      await saveArticle(
        {
          ...article,
          editorChecklist: nextChecklist,
        },
        false
      );
      await onReload();
      await refreshData();
      setMsg(`Updated QA checklist for “${article.title}”.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to update checklist.');
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (stageFilter !== 'all' && t.stage !== stageFilter) return false;
    if (priorityFilter === 'urgent' && t.priority !== 'urgent') return false;
    return true;
  });

  return (
    <div className="space-y-8 min-w-0">
      <div className="min-w-0">
        <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
          Production &amp; Commissioning Tracker
        </h2>
        <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
          Track commissioned pitches from assignment through editing, fact-checking, and issue
          publication, plus pre-flight QA sign-off on Firestore essays.
        </p>
      </div>

      {msg && (
        <div
          role="status"
          className="p-3.5 nn-glass rounded-xl text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold break-words overflow-hidden"
        >
          {msg}
        </div>
      )}

      {/* Commission / Task Creator */}
      <form
        onSubmit={handleCreateTask}
        className="p-6 nn-glass rounded-xl space-y-4 overflow-hidden min-w-0"
      >
        <h3 className="font-display text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
          Log New Commission or Production Task
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            aria-label="Assignment title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Assignment title *"
            className="sm:col-span-2 px-3 py-2 nn-input rounded-xl font-display text-sm"
          />
          <input
            type="text"
            aria-label="Assigned writer or editor"
            required
            value={assigneeName}
            onChange={(e) => setAssigneeName(e.target.value)}
            placeholder="Assignee name *"
            className="px-3 py-2 nn-input rounded-xl font-display text-sm"
          />
          <select
            aria-label="Department"
            value={departmentSlug}
            onChange={(e) => setDepartmentSlug(e.target.value)}
            className="px-3 py-2 nn-input rounded-xl font-display text-sm"
          >
            {departments.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            aria-label="Production stage"
            value={stage}
            onChange={(e) => setStage(e.target.value as ProductionStage)}
            className="px-3 py-2 nn-input rounded-xl font-display text-sm"
          >
            {TASK_STAGES.map((st) => (
              <option key={st.key} value={st.key}>
                Stage: {st.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Priority level"
            value={priority}
            onChange={(e) => setPriority(e.target.value as 'standard' | 'urgent')}
            className="px-3 py-2 nn-input rounded-xl font-display text-sm"
          >
            <option value="standard">Priority: Standard</option>
            <option value="urgent">Priority: Urgent</option>
          </select>
          <input
            type="date"
            aria-label="Target deadline"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="px-3 py-2 nn-input rounded-xl font-mono-tabular text-sm"
          />
          <select
            aria-label="Issue number"
            value={issueNumber}
            onChange={(e) => setIssueNumber(e.target.value)}
            className="px-3 py-2 nn-input rounded-xl font-display text-sm"
          >
            <option value="">Web Feature (No Issue)</option>
            {issues.map((iss) => (
              <option key={iss.id} value={String(iss.number)}>
                Issue {String(iss.number).padStart(2, '0')}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            aria-label="Commission notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Brief angle, source leads, or word-count target..."
            className="flex-1 min-w-[180px] w-full sm:w-auto px-3 py-2 nn-input rounded-xl font-serif-body text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all min-h-[42px]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            {saving ? 'Adding...' : 'Add Task'}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter tracker by stage">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`px-3 py-1.5 rounded-xl font-display text-xs font-bold uppercase border min-h-[36px] active:scale-[0.98] transition-all ${
              stageFilter === 'all'
                ? 'bg-[#07524C] text-[#F6F2EA] border-[#07524C] dark:bg-[#C9A24B] dark:text-[#0C1F1E] dark:border-[#C9A24B]'
                : 'border-[#0C1F1E]/30 dark:border-[#E6EFEC]/30 text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#0C1F1E] dark:hover:border-[#E6EFEC]'
            }`}
          >
            All ({tasks.length})
          </button>
          {TASK_STAGES.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setStageFilter(st.key)}
              className={`px-3 py-1.5 rounded-xl font-display text-xs font-bold uppercase border min-h-[36px] active:scale-[0.98] transition-all ${
                stageFilter === st.key
                  ? 'bg-[#07524C] text-[#F6F2EA] border-[#07524C] dark:bg-[#C9A24B] dark:text-[#0C1F1E] dark:border-[#C9A24B]'
                  : 'border-[#0C1F1E]/30 dark:border-[#E6EFEC]/30 text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#0C1F1E] dark:hover:border-[#E6EFEC]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setPriorityFilter((p) => (p === 'urgent' ? 'all' : 'urgent'))}
          className={`px-3 py-1.5 rounded-xl font-display text-xs font-bold uppercase border min-h-[36px] active:scale-[0.98] transition-all ${
            priorityFilter === 'urgent'
              ? 'bg-[#DC3322] text-[#FFFFFF] border-[#DC3322]'
              : 'border-[#0C1F1E]/30 dark:border-[#E6EFEC]/30 text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#DC3322] dark:hover:border-[#FF5A45]'
          }`}
        >
          Urgent Only
        </button>
      </div>

      {/* Production Tasks Table */}
      <div className="nn-glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#E7EEEB]/85 dark:bg-[#102826]/90 font-display uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]">
              <tr>
                <th className="p-3">Assignment & Notes</th>
                <th className="p-3">Desk</th>
                <th className="p-3">Assignee</th>
                <th className="p-3">Deadline</th>
                <th className="p-3">Stage</th>
                {isEditor && <th className="p-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0C1F1E]/12 dark:divide-[#E6EFEC]/12">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td
                    colSpan={isEditor ? 6 : 5}
                    className="p-8 text-center font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]"
                  >
                    No production tasks match this filter. Log your first commission above.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((t) => (
                  <tr key={t.id} className="hover:bg-[#E7EEEB]/45 dark:hover:bg-[#102826]/60 transition-colors">
                    <td className="p-3">
                      <div className="font-display font-bold text-sm text-[#0C1F1E] dark:text-[#E6EFEC]">
                        {t.priority === 'urgent' && (
                          <span className="inline-block px-1.5 py-0.5 mr-1.5 rounded-md bg-[#DC3322] text-[#FFFFFF] uppercase text-[10px] tracking-wider">
                            Urgent
                          </span>
                        )}
                        {t.title}
                      </div>
                      {t.notes && (
                        <div className="mt-0.5 font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2]">
                          {t.notes}
                        </div>
                      )}
                    </td>
                    <td className="p-3 font-display text-[#4E605D] dark:text-[#8FA6A2]">
                      {t.departmentSlug}
                      {t.issueNumber ? ` · Iss. ${t.issueNumber}` : ''}
                    </td>
                    <td className="p-3 font-display font-semibold text-[#0C1F1E] dark:text-[#E6EFEC]">
                      {t.assigneeName}
                    </td>
                    <td className="p-3 font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">
                      {t.targetDate || '—'}
                    </td>
                    <td className="p-3">
                      <select
                        aria-label={`Stage for ${t.title}`}
                        value={t.stage}
                        onChange={(e) => handleStageChange(t, e.target.value as ProductionStage)}
                        className="px-2.5 py-1.5 nn-input rounded-lg font-display text-xs font-bold"
                      >
                        {TASK_STAGES.map((st) => (
                          <option key={st.key} value={st.key}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    {isEditor && (
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          aria-label={`Delete task ${t.title}`}
                          onClick={async () => {
                            await deleteEditorialTask(t.id, t.title);
                            await onReload();
                          }}
                          className="p-1.5 rounded-lg text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#DC3322] dark:hover:text-[#FF5A45] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Firestore Story QA Checklist Sign-Off (Editors Only) */}
      {isEditor && articles.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[#07524C] dark:text-[#C9A24B]" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
              Story Pre-Publication QA Checklist
            </h3>
          </div>
          <div className="nn-glass rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#E7EEEB]/85 dark:bg-[#102826]/90 font-display uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]">
                  <tr>
                    <th className="p-3">Article</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Fact Checked</th>
                    <th className="p-3">Copy Edited</th>
                    <th className="p-3">Media Rights Cleared</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0C1F1E]/12 dark:divide-[#E6EFEC]/12">
                  {articles.map((art) => (
                    <tr key={art.id}>
                      <td className="p-3 font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                        {art.title}
                      </td>
                      <td className="p-3 font-display uppercase text-[#4E605D] dark:text-[#8FA6A2]">
                        {art.status.replace(/_/g, ' ')}
                      </td>
                      {(['factChecked', 'copyEdited', 'rightsCleared'] as const).map((flag) => {
                        const checked = Boolean(art.editorChecklist?.[flag]);
                        return (
                          <td key={flag} className="p-3">
                            <button
                              type="button"
                              aria-pressed={checked}
                              onClick={() => handleToggleChecklist(art, flag)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-display text-[11px] font-bold uppercase active:scale-[0.98] transition-all ${
                                checked
                                  ? 'border-[#07524C] bg-[#07524C] text-[#F6F2EA] dark:border-[#C9A24B] dark:bg-[#C9A24B] dark:text-[#0C1F1E]'
                                  : 'border-[#0C1F1E]/30 dark:border-[#E6EFEC]/30 text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#07524C] dark:hover:border-[#C9A24B]'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" aria-hidden="true" />}
                              <span>{checked ? 'Signed Off' : 'Pending'}</span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

// ---------- 3. READER PULSE, REACTIONS & CSV EXPORT ----------
export function AdminReaderPulseTab({
  articles,
  reactions,
  polls,
  reviews,
  submissions,
}: {
  articles: Article[];
  reactions: ArticleReactionCounts[];
  polls: Poll[];
  reviews: Review[];
  submissions: Submission[];
}) {
  const { articles: publicArticles, polls: publicPolls, reviews: publicReviews } = usePublicationData();
  const displayArticles = articles.length > 0 ? articles : publicArticles;
  const displayPolls = polls.length > 0 ? polls : publicPolls;
  const displayReviews = reviews.length > 0 ? reviews : publicReviews;

  const reactionBySlug = useMemo(
    () => Object.fromEntries(reactions.map((r) => [r.slug, r])),
    [reactions]
  );

  const totalSignals = useMemo(
    () =>
      reactions.reduce(
        (acc, r) => ({
          convinced: acc.convinced + r.convinced,
          other_side: acc.other_side + r.other_side,
          hit_close: acc.hit_close + r.hit_close,
        }),
        { convinced: 0, other_side: 0, hit_close: 0 }
      ),
    [reactions]
  );

  const averageVerdict = useMemo(() => {
    if (displayReviews.length === 0) return '—';
    const avg = displayReviews.reduce((s, r) => s + r.score, 0) / displayReviews.length;
    return avg.toFixed(1);
  }, [displayReviews]);

  const exportTrackingCsv = () => {
    const rows = [
      [
        'Slug',
        'Title',
        'Department',
        'Status',
        'City',
        'FactChecked',
        'CopyEdited',
        'RightsCleared',
        'Convinced',
        'WantOtherSide',
        'HitTooClose',
      ],
      ...displayArticles.map((art) => {
        const r = reactionBySlug[art.slug] || { convinced: 0, other_side: 0, hit_close: 0 };
        return [
          art.slug,
          art.title,
          art.departmentSlug,
          art.status,
          art.city || '',
          String(Boolean(art.editorChecklist?.factChecked)),
          String(Boolean(art.editorChecklist?.copyEdited)),
          String(Boolean(art.editorChecklist?.rightsCleared)),
          String(r.convinced),
          String(r.other_side),
          String(r.hit_close),
        ];
      }),
    ];
    const csv = rows
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nervy-noise-tracking-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            Reader Pulse &amp; Engagement Tracking
          </h2>
          <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
            Real “Did This Land?” reader resonance across essays, active poll tallies, Verdict
            criticism averages, and CSV operations export.
          </p>
        </div>
        <button
          type="button"
          onClick={exportTrackingCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all min-h-[40px]"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export Tracking CSV
        </button>
      </div>

      {/* Aggregate Totals */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 nn-glass rounded-xl overflow-hidden min-w-0">
          <div className="font-display text-[11px] font-bold uppercase text-[#4E605D] dark:text-[#8FA6A2]">
            Convinced Me
          </div>
          <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            {totalSignals.convinced}
          </div>
        </div>
        <div className="p-4 nn-glass rounded-xl overflow-hidden min-w-0">
          <div className="font-display text-[11px] font-bold uppercase text-[#4E605D] dark:text-[#8FA6A2]">
            Want Other Side
          </div>
          <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#07524C] dark:text-[#C9A24B]">
            {totalSignals.other_side}
          </div>
        </div>
        <div className="p-4 nn-glass rounded-xl overflow-hidden min-w-0">
          <div className="font-display text-[11px] font-bold uppercase text-[#4E605D] dark:text-[#8FA6A2]">
            Hit Too Close
          </div>
          <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#DC3322] dark:text-[#FF5A45]">
            {totalSignals.hit_close}
          </div>
        </div>
        <div className="p-4 nn-glass rounded-xl overflow-hidden min-w-0">
          <div className="font-display text-[11px] font-bold uppercase text-[#4E605D] dark:text-[#8FA6A2]">
            Avg Verdict Score
          </div>
          <div className="mt-1 font-mono-tabular text-2xl font-bold">
            <span className="inline-block px-2 py-0.5 rounded-md bg-[#C9A24B] text-[#0C1F1E]">
              {averageVerdict} / 10
            </span>
          </div>
        </div>
      </div>

      {/* Essay Reaction Resonance Table */}
      <div className="nn-glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#E7EEEB]/85 dark:bg-[#102826]/90 font-display uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]">
              <tr>
                <th className="p-3">Essay</th>
                <th className="p-3 text-right">Convinced</th>
                <th className="p-3 text-right">Other Side</th>
                <th className="p-3 text-right">Hit Close</th>
                <th className="p-3 text-right">Total Signals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0C1F1E]/12 dark:divide-[#E6EFEC]/12">
              {displayArticles.map((art) => {
                const r = reactionBySlug[art.slug] || { convinced: 0, other_side: 0, hit_close: 0 };
                const tot = r.convinced + r.other_side + r.hit_close;
                return (
                  <tr key={art.id}>
                    <td className="p-3 font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                      {art.title}
                    </td>
                    <td className="p-3 text-right font-mono-tabular text-[#0C1F1E] dark:text-[#E6EFEC]">
                      {r.convinced}
                    </td>
                    <td className="p-3 text-right font-mono-tabular text-[#07524C] dark:text-[#C9A24B] font-bold">
                      {r.other_side}
                    </td>
                    <td className="p-3 text-right font-mono-tabular font-bold">
                      {r.hit_close > 0 ? (
                        <span className="inline-block px-1.5 py-0.5 rounded-md bg-[#DC3322] text-[#FFFFFF]">
                          {r.hit_close}
                        </span>
                      ) : (
                        <span className="text-[#4E605D] dark:text-[#8FA6A2]">{r.hit_close}</span>
                      )}
                    </td>
                    <td className="p-3 text-right font-mono-tabular font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                      {tot}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Polls & Queue Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 nn-glass rounded-xl space-y-4 overflow-hidden min-w-0">
          <h3 className="font-display text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            Reader Polls Breakdown ({displayPolls.length})
          </h3>
          {displayPolls.map((poll) => {
            const totalVotes = poll.options.reduce((s, o) => s + o.votes, 0);
            return (
              <div key={poll.id} className="space-y-2 pb-3 border-b border-[#0C1F1E]/12 dark:border-[#E6EFEC]/12 last:border-b-0 min-w-0">
                <div className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  {poll.question}
                </div>
                {poll.options.map((opt) => {
                  const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                  return (
                    <div key={opt.id} className="flex items-center justify-between gap-2 text-xs font-display text-[#4E605D] dark:text-[#8FA6A2] min-w-0">
                      <span className="min-w-0 break-words">{opt.label}</span>
                      <span className="font-mono-tabular font-bold text-[#0C1F1E] dark:text-[#E6EFEC] shrink-0">
                        {opt.votes} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className="p-5 nn-glass rounded-xl space-y-3 overflow-hidden min-w-0">
          <h3 className="font-display text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            Submission Volume Summary ({submissions.length})
          </h3>
          {(['pending', 'in_review', 'accepted', 'declined'] as const).map((statusKey) => (
            <div
              key={statusKey}
              className="flex items-center justify-between py-2 border-b border-[#0C1F1E]/12 dark:border-[#E6EFEC]/12 text-xs font-display"
            >
              <span className="uppercase font-bold text-[#4E605D] dark:text-[#8FA6A2]">
                {statusKey.replace(/_/g, ' ')}
              </span>
              <span className="font-mono-tabular font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                {submissions.filter((s) => s.status === statusKey).length}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- 4. CHRONOLOGICAL EDITORIAL AUDIT LOG ----------
export function AdminActivityLogTab({
  activityLog,
}: {
  activityLog: EditorialActivityEvent[];
}) {
  const [typeFilter, setTypeFilter] = useState<'all' | EditorialActivityEvent['targetType']>('all');
  const [queryText, setQueryText] = useState('');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return activityLog.filter((ev) => {
      if (typeFilter !== 'all' && ev.targetType !== typeFilter) return false;
      if (q) {
        const hay = `${ev.action} ${ev.targetTitle} ${ev.actorEmail} ${ev.details || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activityLog, typeFilter, queryText]);

  return (
    <div className="space-y-6 min-w-0">
      <div className="min-w-0">
        <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
          Editorial Audit &amp; Activity Log
        </h2>
        <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
          Immutable chronological record of newsroom publishing changes, stage transitions, queue
          decisions, and governance updates.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter activity by entity type">
          {(['all', 'article', 'task', 'submission', 'issue', 'review', 'dilemma', 'settings', 'role'] as const).map(
            (tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setTypeFilter(tp)}
                className={`px-3 py-1.5 rounded-xl font-display text-[11px] font-bold uppercase border min-h-[36px] active:scale-[0.98] transition-all ${
                  typeFilter === tp
                    ? 'bg-[#07524C] text-[#F6F2EA] border-[#07524C] dark:bg-[#C9A24B] dark:text-[#0C1F1E] dark:border-[#C9A24B]'
                    : 'border-[#0C1F1E]/30 dark:border-[#E6EFEC]/30 text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#0C1F1E] dark:hover:border-[#E6EFEC]'
                }`}
              >
                {tp}
              </button>
            )
          )}
        </div>

        <input
          type="text"
          aria-label="Filter activity log"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search actor, title, or action..."
          className="px-3 py-2 nn-input rounded-xl font-display text-xs w-full sm:w-auto sm:min-w-[240px]"
        />
      </div>

      <div className="nn-glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#E7EEEB]/85 dark:bg-[#102826]/90 font-display uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">Staff Actor</th>
                <th className="p-3">Action</th>
                <th className="p-3">Target</th>
                <th className="p-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0C1F1E]/12 dark:divide-[#E6EFEC]/12">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                    No activity events match the active filter yet.
                  </td>
                </tr>
              ) : (
                filtered.map((ev) => (
                  <tr key={ev.id}>
                    <td className="p-3 font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2] whitespace-nowrap">
                      {formatTimestamp(ev.createdAt)}
                    </td>
                    <td className="p-3 font-display text-[#0C1F1E] dark:text-[#E6EFEC]">
                      {ev.actorEmail}
                    </td>
                    <td className="p-3 font-display font-bold text-[#07524C] dark:text-[#C9A24B]">
                      {ev.action}
                    </td>
                    <td className="p-3 font-display font-semibold text-[#0C1F1E] dark:text-[#E6EFEC]">
                      [{ev.targetType}] {ev.targetTitle}
                    </td>
                    <td className="p-3 font-serif-body text-[#4E605D] dark:text-[#8FA6A2]">
                      {ev.details || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
