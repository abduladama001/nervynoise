import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePublicationData } from '../../context/PublicationDataContext';
import {
  assignStaffRole,
  getLocalDemoSubmissions,
  getLocalMailroomLetters,
  logEditorialActivity,
  removeStaffRole,
  saveDilemma,
  savePublicationSettings,
  updateLocalMailroomLetterStatus,
  updateLocalSubmissionStatus,
  updateSubmissionStatus,
  upsertMembershipByEditor,
} from '../../services/editorialService';
import type {
  EditorReviewStatus,
  LocalDemoSubmission,
  MailroomLetter,
  MembershipSource,
  MembershipStatus,
  MembershipTier,
  NewsletterSubscriber,
  PublicationSettings,
  ReaderMembership,
  Submission,
  UserAccount,
  UserRole,
} from '../../types/editorial';

export function AdminSubmissionsTab({
  submissions,
  onReload,
}: {
  submissions: Submission[];
  onReload: () => Promise<void>;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [localSubs, setLocalSubs] = useState<LocalDemoSubmission[]>(() =>
    getLocalDemoSubmissions()
  );
  const [localLetters, setLocalLetters] = useState<MailroomLetter[]>(() =>
    getLocalMailroomLetters()
  );
  const [localNotes, setLocalNotes] = useState<Record<string, string>>({});

  const handleDecision = async (sub: Submission, status: Submission['status']) => {
    await updateSubmissionStatus(sub.id, status, notes[sub.id]);
    void logEditorialActivity({
      action: `Submission marked ${status.replace(/_/g, ' ')}`,
      targetType: 'submission',
      targetId: sub.id,
      targetTitle: sub.subject,
      details: notes[sub.id] ? `Note: ${notes[sub.id]}` : undefined,
    });
    await onReload();
    setMsg(`Submission marked ${status.replace(/_/g, ' ')}.`);
  };

  const handlePromoteDilemma = async (sub: Submission) => {
    const newId = await saveDilemma(
      {
        title: sub.subject,
        question: sub.body,
        submittedByLabel: sub.anonymous
          ? `Anonymous${sub.location ? ` · ${sub.location}` : ''}`
          : `${sub.name}${sub.location ? ` · ${sub.location}` : ''}`,
        editorialReply: '',
        status: 'pending',
        allowReplies: true,
        isDemo: false,
      },
      true
    );
    await updateSubmissionStatus(sub.id, 'accepted', 'Promoted to Dilemmas queue.');
    void logEditorialActivity({
      action: 'Promoted submission to Dilemmas Desk',
      targetType: 'dilemma',
      targetId: newId,
      targetTitle: sub.subject,
    });
    await onReload();
    setMsg('Promoted to Dilemmas queue (draft pending editorial reply).');
  };

  const handleLocalSubmissionDecision = (
    item: LocalDemoSubmission,
    nextStatus: EditorReviewStatus
  ) => {
    const updated = updateLocalSubmissionStatus(item.id, nextStatus, localNotes[item.id]);
    setLocalSubs(updated);
    void logEditorialActivity({
      action: `Local queue pitch marked ${nextStatus.replace(/_/g, ' ')}`,
      targetType: 'submission',
      targetId: item.id,
      targetTitle: item.subject,
    });
    setMsg(`Local preview pitch marked ${nextStatus.replace(/_/g, ' ')}.`);
  };

  const handleLocalLetterDecision = (
    item: MailroomLetter,
    nextStatus: EditorReviewStatus
  ) => {
    const updated = updateLocalMailroomLetterStatus(item.id, nextStatus, localNotes[item.id]);
    setLocalLetters(updated);
    void logEditorialActivity({
      action: `Local Mailroom letter marked ${nextStatus.replace(/_/g, ' ')}`,
      targetType: 'submission',
      targetId: item.id,
      targetTitle: item.subject,
    });
    setMsg(`Local Mailroom letter marked ${nextStatus.replace(/_/g, ' ')}.`);
  };

  return (
    <div className="space-y-8 min-w-0">
      <div className="min-w-0">
        <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
          Private Moderation Queue
        </h2>
        <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
          Reader dilemmas, Mailroom letters, article pitches, contributor applications, and ranking
          nominations across Firestore and local preview storage.
        </p>
      </div>
      {msg && (
        <p role="status" className="p-3 rounded-xl nn-glass font-display text-xs font-bold text-[#07524C] dark:text-[#C9A24B] break-words overflow-hidden">
          {msg}
        </p>
      )}

      {submissions.length === 0 ? (
        <div className="p-8 rounded-xl nn-glass text-center font-serif-body text-[#4E605D] dark:text-[#8FA6A2] overflow-hidden">
          No reader submissions in Firestore queue yet.
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="p-5 rounded-xl nn-glass space-y-3 overflow-hidden min-w-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                <div className="font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B]">
                  {sub.type.replace(/_/g, ' ')} · {sub.status}
                </div>
                <div className="font-display text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words min-w-0">
                  {sub.anonymous ? 'Anonymous' : sub.name}
                  {sub.location ? ` · ${sub.location}` : ''}
                  {sub.email ? ` · ${sub.email}` : ''}
                </div>
              </div>
              <h3 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {sub.subject}
              </h3>
              <p className="font-serif-body text-sm text-[#0C1F1E] dark:text-[#E6EFEC] leading-relaxed whitespace-pre-line break-words">
                {sub.body}
              </p>
              {sub.portfolioUrl && (
                <p className="font-display text-xs text-[#0C1F1E] dark:text-[#E6EFEC] break-all">
                  Portfolio:{' '}
                  <a
                    href={sub.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-link break-all"
                  >
                    {sub.portfolioUrl}
                  </a>
                </p>
              )}

              <div className="pt-3 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 flex flex-wrap items-center gap-2">
                <label htmlFor={`sub-note-${sub.id}`} className="sr-only">
                  Private editorial note for {sub.subject}
                </label>
                <input
                  id={`sub-note-${sub.id}`}
                  type="text"
                  value={notes[sub.id] ?? sub.editorialNotes ?? ''}
                  onChange={(e) => setNotes({ ...notes, [sub.id]: e.target.value })}
                  placeholder="Private editorial note..."
                  className="flex-1 min-w-[180px] w-full sm:w-auto nn-input rounded-xl px-3 py-1.5 font-display text-xs min-h-[38px]"
                />
                <button
                  type="button"
                  onClick={() => handleDecision(sub, 'in_review')}
                  className="px-3 py-1.5 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/35 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B] font-display text-xs font-bold active:scale-[0.98] transition-all min-h-[38px] whitespace-nowrap shrink-0"
                >
                  In Review
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(sub, 'accepted')}
                  className="px-3 py-1.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold active:scale-[0.98] transition-all min-h-[38px] whitespace-nowrap shrink-0"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(sub, 'declined')}
                  className="px-3 py-1.5 rounded-xl bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold active:scale-[0.98] transition-all min-h-[38px] whitespace-nowrap shrink-0"
                >
                  Decline
                </button>
                {sub.type === 'dilemma' && (
                  <button
                    type="button"
                    onClick={() => handlePromoteDilemma(sub)}
                    className="px-3 py-1.5 rounded-xl bg-[#C9A24B] text-[#0C1F1E] font-display text-xs font-bold active:scale-[0.98] transition-all min-h-[38px] whitespace-nowrap shrink-0"
                  >
                    Send to Dilemmas Desk
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Local Browser Preview Queue (from /submit & /mailroom) */}
      <section className="pt-6 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 space-y-4 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              Local Browser Preview Queue ({localSubs.length + localLetters.length})
            </h3>
            <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
              Items cached locally in this browser from public Submit and Mailroom forms.
            </p>
          </div>
        </div>

        {localSubs.length + localLetters.length === 0 ? (
          <p className="p-5 rounded-xl nn-glass font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] overflow-hidden">
            No local preview pitches or Mailroom letters stored in this browser.
          </p>
        ) : (
          <div className="space-y-3">
            {localSubs.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl nn-glass space-y-2.5 overflow-hidden min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                  <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B]">
                    Local Pitch · {item.type} · {(item.reviewStatus || 'new').replace(/_/g, ' ')}
                  </span>
                  <span className="font-display text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                    {item.anonymous ? 'Anonymous' : item.name}
                    {item.location ? ` · ${item.location}` : ''}
                  </span>
                </div>
                <div className="font-display font-bold text-sm text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  {item.subject}
                </div>
                <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                  {item.body}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
                  <input
                    type="text"
                    aria-label={`Review note for ${item.subject}`}
                    value={localNotes[item.id] ?? item.reviewNote ?? ''}
                    onChange={(e) => setLocalNotes({ ...localNotes, [item.id]: e.target.value })}
                    placeholder="Editorial note..."
                    className="flex-1 min-w-[160px] w-full sm:w-auto nn-input rounded-xl px-2.5 py-1.5 font-display text-xs"
                  />
                  {(['new', 'in_review', 'accepted', 'declined'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleLocalSubmissionDecision(item, st)}
                      className={`px-2.5 py-1.5 rounded-lg border font-display text-[11px] font-bold uppercase whitespace-nowrap shrink-0 active:scale-[0.98] transition-all ${
                        (item.reviewStatus || 'new') === st
                          ? st === 'declined'
                            ? 'bg-[#DC3322] text-[#FFFFFF] border-[#DC3322] shadow-sm'
                            : 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] border-[#07524C] dark:border-[#C9A24B] shadow-sm'
                          : 'border-[#0C1F1E]/30 dark:border-[#E6EFEC]/30 text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#07524C] dark:hover:border-[#C9A24B]'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {localLetters.map((letter) => (
              <div
                key={letter.id}
                className="p-4 rounded-xl nn-glass space-y-2.5 overflow-hidden min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                  <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B]">
                    Local Mailroom · {letter.category} ·{' '}
                    {(letter.reviewStatus || 'new').replace(/_/g, ' ')}
                  </span>
                  <span className="font-display text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                    {letter.authorLabel}
                    {letter.location ? ` · ${letter.location}` : ''}
                  </span>
                </div>
                <div className="font-display font-bold text-sm text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  {letter.subject}
                </div>
                <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                  {letter.body}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
                  <input
                    type="text"
                    aria-label={`Review note for ${letter.subject}`}
                    value={localNotes[letter.id] ?? letter.reviewNote ?? ''}
                    onChange={(e) => setLocalNotes({ ...localNotes, [letter.id]: e.target.value })}
                    placeholder="Mailroom note..."
                    className="flex-1 min-w-[160px] w-full sm:w-auto nn-input rounded-xl px-2.5 py-1.5 font-display text-xs"
                  />
                  {(['new', 'in_review', 'accepted', 'declined'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleLocalLetterDecision(letter, st)}
                      className={`px-2.5 py-1.5 rounded-lg border font-display text-[11px] font-bold uppercase whitespace-nowrap shrink-0 active:scale-[0.98] transition-all ${
                        (letter.reviewStatus || 'new') === st
                          ? st === 'declined'
                            ? 'bg-[#DC3322] text-[#FFFFFF] border-[#DC3322] shadow-sm'
                            : 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] border-[#07524C] dark:border-[#C9A24B] shadow-sm'
                          : 'border-[#0C1F1E]/30 dark:border-[#E6EFEC]/30 text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#07524C] dark:hover:border-[#C9A24B]'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function AdminNewsletterTab({
  subscribers,
  memberships = [],
  users = [],
  onReload,
}: {
  subscribers: NewsletterSubscriber[];
  memberships?: ReaderMembership[];
  users?: UserAccount[];
  onReload?: () => Promise<void>;
}) {
  const { user } = useAuth();
  const [integrationStatus, setIntegrationStatus] = useState<{
    newsletterWebhookConfigured: boolean;
    newsletterApiKeyConfigured: boolean;
    paystackConfigured?: boolean;
    stripeConfigured?: boolean;
    stripeWebhookConfigured?: boolean;
  } | null>(null);

  const [memberUid, setMemberUid] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberTier, setMemberTier] = useState<MembershipTier>('fiction_member');
  const [memberStatus, setMemberStatus] = useState<MembershipStatus>('active');
  const [memberSource, setMemberSource] = useState<MembershipSource>('editorial_pass');
  const [memberPlanLabel, setMemberPlanLabel] = useState('Fiction Desk · Editorial Pass');
  const [memberExpiresAt, setMemberExpiresAt] = useState('');
  const [memberBusy, setMemberBusy] = useState(false);
  const [memberMsg, setMemberMsg] = useState('');

  useEffect(() => {
    fetch('/api/integrations/status')
      .then((r) => r.json())
      .then((d) => setIntegrationStatus(d))
      .catch(() => null);
  }, []);

  const exportCsv = () => {
    const rows = [
      ['email', 'name', 'cadence', 'status'],
      ...subscribers.map((s) => [s.email, s.name || '', s.cadence || 'sunday_dispatch', s.status]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nervy-noise-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !memberUid.trim() || !memberEmail.trim()) return;
    setMemberBusy(true);
    setMemberMsg('');
    try {
      await upsertMembershipByEditor({
        uid: memberUid.trim(),
        email: memberEmail.trim(),
        tier: memberTier,
        status: memberStatus,
        source: memberSource,
        planLabel: memberPlanLabel.trim() || undefined,
        expiresAt: memberExpiresAt.trim() || undefined,
        grantedByUid: user.uid,
      });
      setMemberUid('');
      setMemberEmail('');
      setMemberExpiresAt('');
      await onReload?.();
      setMemberMsg('Reader membership saved.');
    } catch (err) {
      setMemberMsg(err instanceof Error ? err.message : 'Unable to save membership.');
    } finally {
      setMemberBusy(false);
    }
  };

  return (
    <div className="space-y-10 min-w-0">
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              Newsletter &amp; Dispatch ({subscribers.length})
            </h2>
            <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
              Subscribers stored securely in Firestore with cadence tracking and optional external ESP webhook sync.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={subscribers.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all font-display text-xs font-bold uppercase disabled:opacity-40 min-h-[40px]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export CSV
          </button>
        </div>

        <div className="p-5 rounded-xl nn-glass space-y-2 overflow-hidden min-w-0">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B]">
            External Provider &amp; Payment Gateway Status
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-display text-[#0C1F1E] dark:text-[#E6EFEC] pt-1">
            <div>
              Newsletter Webhook:{' '}
              <strong>
                {integrationStatus?.newsletterWebhookConfigured
                  ? 'Configured'
                  : 'Firestore Queue Only'}
              </strong>
            </div>
            <div>
              Paystack Billing:{' '}
              <strong>
                {integrationStatus?.paystackConfigured ? 'Configured' : 'Editorial Pass Mode'}
              </strong>
            </div>
            <div>
              Stripe Billing:{' '}
              <strong>
                {integrationStatus?.stripeConfigured ? 'Configured' : 'Editorial Pass Mode'}
              </strong>
            </div>
          </div>
          <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
            Add <code>NEWSLETTER_WEBHOOK_URL</code>, <code>PAYSTACK_SECRET_KEY</code>, or{' '}
            <code>STRIPE_SECRET_KEY</code> + <code>STRIPE_WEBHOOK_SECRET</code> to server
            environment secrets for automated live mail &amp; card settlement. Secrets never touch client bundles.
          </p>
        </div>

        <div className="nn-glass rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#E7EEEB]/85 dark:bg-[#102826]/90 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs uppercase">
                <tr>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Cadence</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0C1F1E]/14 dark:divide-[#E6EFEC]/14">
                {subscribers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center font-serif-body text-[#4E605D] dark:text-[#8FA6A2]">
                      No subscribers recorded yet.
                    </td>
                  </tr>
                ) : (
                  subscribers.map((s) => (
                    <tr key={s.id} className="hover:bg-[#E7EEEB]/45 dark:hover:bg-[#102826]/60 transition-colors">
                      <td className="p-3.5 font-display font-medium text-[#0C1F1E] dark:text-[#E6EFEC]">{s.email}</td>
                      <td className="p-3.5 font-display text-[#4E605D] dark:text-[#8FA6A2]">{s.name || '—'}</td>
                      <td className="p-3.5 font-display text-xs text-[#4E605D] dark:text-[#8FA6A2]">
                        {(s.cadence || 'sunday_dispatch').replace(/_/g, ' ')}
                      </td>
                      <td className="p-3.5 font-display text-xs font-bold uppercase text-[#07524C] dark:text-[#C9A24B]">
                        {s.status}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Reader Memberships & Fiction Passes */}
      <section className="pt-8 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 space-y-6 min-w-0">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            Fiction Desk Memberships &amp; Passes ({memberships.length})
          </h2>
          <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
            Readers cannot self-upgrade memberships. Editors and Super Admins manage passes and
            member states here or via verified gateway settlement.
          </p>
        </div>

        <form
          onSubmit={handleSaveMembership}
          className="p-5 rounded-xl nn-glass space-y-4 overflow-hidden min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B]">
              Grant or Update Reader Membership
            </h3>
            {users.length > 0 && (
              <select
                aria-label="Prefill from registered reader account"
                value=""
                onChange={(e) => {
                  const found = users.find((u) => u.uid === e.target.value);
                  if (found) {
                    setMemberUid(found.uid);
                    setMemberEmail(found.email);
                  }
                }}
                className="w-full sm:w-auto max-w-full nn-input rounded-xl px-2.5 py-1.5 font-display text-xs"
              >
                <option value="">Prefill from registered readers...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.email} ({u.displayName})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              aria-label="Reader Firebase UID"
              value={memberUid}
              onChange={(e) => setMemberUid(e.target.value)}
              placeholder="Reader Firebase UID"
              className="nn-input rounded-xl px-3 py-2 font-mono-tabular text-xs"
            />
            <input
              type="email"
              required
              aria-label="Reader Verified Email"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              placeholder="Reader Email"
              className="nn-input rounded-xl px-3 py-2 font-display text-xs"
            />
            <input
              type="text"
              aria-label="Plan Label"
              value={memberPlanLabel}
              onChange={(e) => setMemberPlanLabel(e.target.value)}
              placeholder="Plan Label (e.g. Fiction Desk · Annual)"
              className="nn-input rounded-xl px-3 py-2 font-display text-xs"
            />
            <select
              aria-label="Membership Tier"
              value={memberTier}
              onChange={(e) => setMemberTier(e.target.value as MembershipTier)}
              className="nn-input rounded-xl px-3 py-2 font-display text-xs"
            >
              <option value="fiction_member">Fiction Member (Unlocks Fiction)</option>
              <option value="patron">Patron (Full Support Tier)</option>
              <option value="free">Free Reader</option>
            </select>
            <select
              aria-label="Membership Status"
              value={memberStatus}
              onChange={(e) => setMemberStatus(e.target.value as MembershipStatus)}
              className="nn-input rounded-xl px-3 py-2 font-display text-xs"
            >
              <option value="active">Active</option>
              <option value="grace">Grace Period</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
            </select>
            <div className="flex flex-wrap sm:flex-nowrap gap-2 min-w-0">
              <select
                aria-label="Membership Source"
                value={memberSource}
                onChange={(e) => setMemberSource(e.target.value as MembershipSource)}
                className="flex-1 min-w-0 nn-input rounded-xl px-3 py-2 font-display text-xs"
              >
                <option value="editorial_pass">Editorial Pass</option>
                <option value="paystack">Paystack</option>
                <option value="stripe">Stripe</option>
              </select>
              <input
                type="date"
                aria-label="Expiry Date Optional"
                value={memberExpiresAt}
                onChange={(e) => setMemberExpiresAt(e.target.value)}
                className="nn-input rounded-xl px-2.5 py-2 font-mono-tabular text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={memberBusy}
              className="px-4 py-2 rounded-xl bg-[#DC3322] text-[#FFFFFF] hover:opacity-90 active:scale-[0.98] transition-all font-display text-xs font-bold uppercase min-h-[40px]"
            >
              {memberBusy ? 'Saving...' : 'Save Membership Pass'}
            </button>
            {memberMsg && (
              <span role="status" className="font-display text-xs font-bold text-[#07524C] dark:text-[#C9A24B]">
                {memberMsg}
              </span>
            )}
          </div>
        </form>

        <div className="nn-glass rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#E7EEEB]/85 dark:bg-[#102826]/90 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs uppercase">
                <tr>
                  <th className="p-3.5">Reader</th>
                  <th className="p-3.5">Tier</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Source</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0C1F1E]/14 dark:divide-[#E6EFEC]/14">
                {memberships.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center font-serif-body text-[#4E605D] dark:text-[#8FA6A2]">
                      No reader memberships granted yet.
                    </td>
                  </tr>
                ) : (
                  memberships.map((m) => (
                    <tr key={m.uid} className="hover:bg-[#E7EEEB]/45 dark:hover:bg-[#102826]/60 transition-colors">
                      <td className="p-3.5">
                        <div className="font-display font-medium text-[#0C1F1E] dark:text-[#E6EFEC]">
                          {m.email}
                        </div>
                        <div className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2]">
                          {m.uid}
                        </div>
                      </td>
                      <td className="p-3.5 font-display text-xs font-bold uppercase text-[#07524C] dark:text-[#C9A24B]">
                        {m.tier.replace(/_/g, ' ')}
                      </td>
                      <td className="p-3.5 font-display text-xs font-bold uppercase text-[#0C1F1E] dark:text-[#E6EFEC]">
                        {m.status}
                      </td>
                      <td className="p-3.5 font-display text-xs text-[#4E605D] dark:text-[#8FA6A2]">
                        {m.source.replace(/_/g, ' ')}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                        {m.status !== 'active' ? (
                          <button
                            type="button"
                            onClick={async () => {
                              if (!user) return;
                              await upsertMembershipByEditor({
                                uid: m.uid,
                                email: m.email,
                                tier: m.tier === 'free' ? 'fiction_member' : m.tier,
                                status: 'active',
                                source: m.source,
                                planLabel: m.planLabel,
                                expiresAt: m.expiresAt,
                                grantedByUid: user.uid,
                              });
                              await onReload?.();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-semibold active:scale-[0.98] transition-all"
                          >
                            Activate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              if (!user) return;
                              await upsertMembershipByEditor({
                                uid: m.uid,
                                email: m.email,
                                tier: m.tier,
                                status: 'cancelled',
                                source: m.source,
                                planLabel: m.planLabel,
                                expiresAt: m.expiresAt,
                                grantedByUid: user.uid,
                              });
                              await onReload?.();
                            }}
                            className="px-2.5 py-1 rounded-lg border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/35 text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#DC3322] hover:text-[#FFFFFF] hover:border-[#DC3322] active:scale-[0.98] transition-all font-display text-xs font-semibold"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export function AdminSettingsAndRolesTab({
  staffRoles,
  onReload,
}: {
  staffRoles: Array<{ uid: string; email: string; role: UserRole; displayName?: string }>;
  onReload: () => Promise<void>;
}) {
  const { isSuperAdmin } = useAuth();
  const { settings, refreshData } = usePublicationData();
  const [form, setForm] = useState<PublicationSettings>(settings);
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'super_admin' | 'editor' | 'contributor'>('editor');
  const [msg, setMsg] = useState('');

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePublicationSettings(form);
    void logEditorialActivity({
      action: 'Updated publication settings',
      targetType: 'settings',
      targetId: 'publication',
      targetTitle: 'Publication Channels & Announcement',
      details: form.announcementActive ? 'Announcement strip enabled' : 'Announcement strip hidden',
    });
    await refreshData();
    await onReload();
    setMsg('Publication settings updated.');
  };

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUid.trim() || !newEmail.trim()) return;
    const assignedEmail = newEmail.trim();
    const assignedRole = newRole;
    await assignStaffRole({ uid: newUid.trim(), email: assignedEmail, role: assignedRole });
    void logEditorialActivity({
      action: `Assigned staff role (${assignedRole.replace(/_/g, ' ')})`,
      targetType: 'role',
      targetId: newUid.trim(),
      targetTitle: assignedEmail,
    });
    setNewUid('');
    setNewEmail('');
    await onReload();
    setMsg('Staff role updated.');
  };

  return (
    <div className="space-y-10 min-w-0">
      {msg && (
        <p role="status" className="p-3 rounded-xl nn-glass font-display text-xs font-bold text-[#07524C] dark:text-[#C9A24B] break-words overflow-hidden">
          {msg}
        </p>
      )}

      <form
        onSubmit={handleSaveSettings}
        className="p-6 rounded-xl nn-glass space-y-4 overflow-hidden min-w-0"
      >
        <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
          Publication &amp; Social Channels
        </h2>
        <label className="flex items-center gap-2 font-display text-xs font-bold uppercase text-[#0C1F1E] dark:text-[#E6EFEC]">
          <input
            type="checkbox"
            checked={form.announcementActive}
            onChange={(e) => setForm({ ...form, announcementActive: e.target.checked })}
            className="w-4 h-4 accent-[#07524C] dark:accent-[#C9A24B]"
          />
          Show Announcement Strip
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            aria-label="Announcement Strip Text"
            value={form.announcementText || ''}
            onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
            placeholder="Announcement Strip Text"
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
          <input
            type="text"
            aria-label="Announcement Link"
            value={form.announcementLink || ''}
            onChange={(e) => setForm({ ...form, announcementLink: e.target.value })}
            placeholder="Announcement Link (e.g. /issues/1)"
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="url"
            aria-label="WhatsApp Channel URL"
            value={form.whatsappChannelUrl || ''}
            onChange={(e) => setForm({ ...form, whatsappChannelUrl: e.target.value })}
            placeholder="WhatsApp Channel URL"
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
          <input
            type="url"
            aria-label="Instagram URL"
            value={form.instagramUrl || ''}
            onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
            placeholder="Instagram URL"
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
          <input
            type="url"
            aria-label="TikTok URL"
            value={form.tiktokUrl || ''}
            onChange={(e) => setForm({ ...form, tiktokUrl: e.target.value })}
            placeholder="TikTok URL"
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
          <input
            type="url"
            aria-label="X (Twitter) URL"
            value={form.xUrl || ''}
            onChange={(e) => setForm({ ...form, xUrl: e.target.value })}
            placeholder="X (Twitter) URL"
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
        </div>
        <input
          type="email"
          aria-label="Public Editorial Contact Email"
          value={form.contactEmail || ''}
          onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
          placeholder="Public Editorial Contact Email"
          className="w-full sm:w-1/2 nn-input rounded-xl px-3 py-2 font-display text-sm"
        />
        <div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all font-display text-xs font-bold uppercase min-h-[44px]"
          >
            Save Settings
          </button>
        </div>
      </form>

      {isSuperAdmin && (
        <section className="p-6 rounded-xl nn-glass space-y-4 overflow-hidden min-w-0">
          <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
            Staff Role Access (Super Admin)
          </h2>
          <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
            Grant Editor or Contributor access by entering a signed-in user’s Firebase UID and
            verified Google email.
          </p>
          <form onSubmit={handleAssignRole} className="flex flex-wrap gap-3">
            <input
              type="text"
              aria-label="Firebase User UID"
              required
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              placeholder="Firebase User UID"
              className="w-full sm:w-auto flex-1 min-w-[180px] nn-input rounded-xl px-3 py-2 font-mono-tabular text-xs"
            />
            <input
              type="email"
              aria-label="Staff Google Email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Staff Google Email"
              className="w-full sm:w-auto flex-1 min-w-[180px] nn-input rounded-xl px-3 py-2 font-display text-xs"
            />
            <select
              aria-label="Staff Role"
              value={newRole}
              onChange={(e) =>
                setNewRole(e.target.value as 'super_admin' | 'editor' | 'contributor')
              }
              className="w-full sm:w-auto nn-input rounded-xl px-3 py-2 font-display text-xs"
            >
              <option value="contributor">Contributor (Own Drafts)</option>
              <option value="editor">Editor (Full Editorial Access)</option>
              <option value="super_admin">Super Admin</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#DC3322] text-[#FFFFFF] hover:opacity-90 active:scale-[0.98] transition-all font-display text-xs font-bold uppercase min-h-[40px]"
            >
              Assign Role
            </button>
          </form>

          <div className="divide-y divide-[#0C1F1E]/15 dark:divide-[#E6EFEC]/15">
            {staffRoles.map((sr) => (
              <div
                key={sr.uid}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-display text-[#0C1F1E] dark:text-[#E6EFEC] min-w-0"
              >
                <span className="min-w-0 break-all">
                  <strong>{sr.email}</strong> · {sr.role} ·{' '}
                  <span className="font-mono-tabular text-[#4E605D] dark:text-[#8FA6A2]">{sr.uid}</span>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await removeStaffRole(sr.uid);
                    void logEditorialActivity({
                      action: 'Revoked staff role',
                      targetType: 'role',
                      targetId: sr.uid,
                      targetTitle: sr.email,
                      details: `Previous role: ${sr.role}`,
                    });
                    await onReload();
                  }}
                  className="px-2.5 py-1 rounded-lg border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/35 text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#DC3322] hover:text-[#FFFFFF] hover:border-[#DC3322] active:scale-[0.98] transition-all font-bold shrink-0"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
