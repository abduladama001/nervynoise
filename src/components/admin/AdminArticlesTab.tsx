import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Plus, Trash2 } from 'lucide-react';
import { EDITORIAL_EASE } from '../EditorialMotion';
import { useAuth } from '../../context/AuthContext';
import { usePublicationData } from '../../context/PublicationDataContext';
import { DEMO_ARTICLE_BODIES } from '../../data/demoSeedData';
import {
  deleteArticle,
  fetchArticleMemberBody,
  saveArticle,
  updateArticleStatus,
} from '../../services/editorialService';
import {
  type Article,
  type ArticleListeningTrack,
  type ArticleStatus,
  EDITORIAL_MOODS,
  estimateReadingTime,
  sanitizeUrl,
  slugify,
} from '../../types/editorial';

const ALL_STATUSES: ArticleStatus[] = [
  'draft',
  'in_editing',
  'ready_for_review',
  'approved',
  'scheduled',
  'published',
  'archived',
];

const CONTRIBUTOR_STATUSES: ArticleStatus[] = [
  'draft',
  'in_editing',
  'ready_for_review',
];

export function AdminArticlesTab({
  articles,
  initialStatusFilter = 'all',
  onReload,
}: {
  articles: Article[];
  initialStatusFilter?: 'all' | ArticleStatus;
  onReload: () => Promise<void>;
}) {
  const { user, isEditor } = useAuth();
  const { departments, contributors, issues, refreshData } = usePublicationData();

  const [editing, setEditing] = useState<Partial<Article> | null>(null);
  const [memberFullBody, setMemberFullBody] = useState('');
  const [loadingMemberBody, setLoadingMemberBody] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [previewArticle, setPreviewArticle] = useState<Partial<Article> | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ArticleStatus>(initialStatusFilter);
  const [tracksInput, setTracksInput] = useState('');
  const closePreviewBtnRef = useRef<HTMLButtonElement | null>(null);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => {
    if (!previewArticle) return;
    closePreviewBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPreviewArticle(null);
        previewTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewArticle]);

  const formatTracksText = (tracks?: ArticleListeningTrack[]) =>
    (tracks || [])
      .map((t) => [t.title, t.artist, t.duration, t.note || ''].join(' | '))
      .join('\n');

  const parseTracksText = (raw: string): ArticleListeningTrack[] =>
    raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [tTitle = '', tArtist = '', tDur = '03:30', tNote = ''] = line
          .split('|')
          .map((part) => part.trim());
        return {
          title: tTitle || 'Untitled Track',
          artist: tArtist || 'Various',
          duration: tDur || '03:30',
          ...(tNote ? { note: tNote } : {}),
        };
      });

  const startNew = () => {
    const defaultDept = departments[0]?.slug || 'opinion-desk';
    const matchingContributor = contributors.find((c) => c.uid === user?.uid) || contributors[0];
    setIsNew(true);
    setFeedback('');
    setTracksInput('');
    setMemberFullBody('');
    setEditing({
      title: '',
      slug: '',
      deck: '',
      departmentSlug: defaultDept,
      franchise: 'The Feature',
      authorSlug: matchingContributor?.slug || 'editorial-desk',
      authorName: user?.displayName || matchingContributor?.name || 'Nervy Noise Contributor',
      authorUid: user?.uid || 'unknown',
      issueNumber: null,
      status: 'draft',
      featured: false,
      accessTier: 'free',
      isFiction: false,
      heroImage: '',
      imageCredit: '',
      imageAlt: '',
      body: '',
      pullQuotes: [],
      references: [],
      tags: [],
      moods: [],
      city: '',
      voiceNote: undefined,
      fieldNotes: [],
      listeningPairing: undefined,
      editorChecklist: { factChecked: false, copyEdited: false, rightsCleared: false },
      correctionNote: '',
      seoTitle: '',
      seoDescription: '',
      isDemo: false,
      publishedAt: '',
      scheduledFor: '',
    });
  };

  const startEdit = (art: Article) => {
    setIsNew(false);
    setFeedback('');
    setTracksInput(formatTracksText(art.listeningPairing?.tracks));
    setMemberFullBody('');
    setEditing({
      ...art,
      accessTier: art.accessTier || 'free',
      isFiction: Boolean(art.isFiction),
      moods: art.moods || [],
      fieldNotes: art.fieldNotes || [],
      editorChecklist: art.editorChecklist || {
        factChecked: false,
        copyEdited: false,
        rightsCleared: false,
      },
    });
    if (art.accessTier === 'members') {
      setLoadingMemberBody(true);
      fetchArticleMemberBody(art.id)
        .then((remote) => {
          setMemberFullBody(remote || (art.isDemo ? DEMO_ARTICLE_BODIES[art.id] || '' : ''));
        })
        .finally(() => setLoadingMemberBody(false));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !user) return;
    if (!editing.title || editing.title.trim().length < 3) {
      setFeedback('Title must be at least 3 characters.');
      return;
    }
    if (!editing.deck || editing.deck.trim().length < 5) {
      setFeedback('Deck must be at least 5 characters.');
      return;
    }
    if (!editing.body || editing.body.trim().length < 20) {
      setFeedback('Body / public teaser must be at least 20 characters.');
      return;
    }
    if (editing.accessTier === 'members' && memberFullBody.trim().length < 20) {
      setFeedback('Members-only full story body must be at least 20 characters.');
      return;
    }

    setSaving(true);
    setFeedback('');
    try {
      const status = (editing.status || 'draft') as ArticleStatus;
      const bodyStr = editing.body || '';
      const fullBodyStr = editing.accessTier === 'members' ? memberFullBody : undefined;
      const parsedTracks = parseTracksText(tracksInput);
      const hasVoiceNote = Boolean(editing.voiceNote?.transcript?.trim());
      const cleanFieldNotes = (editing.fieldNotes || []).filter(
        (fn) => fn.label.trim() && fn.note.trim()
      );
      const hasListeningPairing =
        Boolean(editing.listeningPairing?.title?.trim()) && parsedTracks.length > 0;

      await saveArticle(
        {
          id: editing.id,
          slug: editing.slug || slugify(editing.title || ''),
          title: editing.title || '',
          deck: editing.deck || '',
          departmentSlug: editing.departmentSlug || 'opinion-desk',
          franchise: editing.franchise || '',
          authorSlug: editing.authorSlug || 'editorial-desk',
          authorName: editing.authorName || user.displayName || 'Contributor',
          authorUid: editing.authorUid || user.uid,
          issueNumber: editing.issueNumber ? Number(editing.issueNumber) : null,
          status,
          featured: Boolean(editing.featured),
          accessTier: editing.accessTier === 'members' ? 'members' : 'free',
          isFiction: Boolean(editing.isFiction),
          heroImage: editing.heroImage || '',
          imageCredit: editing.imageCredit || '',
          imageAlt: editing.imageAlt || '',
          body: bodyStr,
          fullBody: fullBodyStr,
          pullQuotes: editing.pullQuotes || [],
          references: editing.references || [],
          correctionNote: editing.correctionNote || '',
          tags: editing.tags || [],
          moods: editing.moods || [],
          city: editing.city?.trim() || '',
          voiceNote: hasVoiceNote
            ? {
                speaker: editing.voiceNote?.speaker || editing.authorName || 'Staff',
                durationSec: Number(editing.voiceNote?.durationSec) || 35,
                summary: editing.voiceNote?.summary || 'Before You Read',
                transcript: editing.voiceNote?.transcript || '',
                audioUrl: sanitizeUrl(editing.voiceNote?.audioUrl) || undefined,
              }
            : undefined,
          fieldNotes: cleanFieldNotes,
          listeningPairing: hasListeningPairing
            ? {
                title: editing.listeningPairing?.title || 'Editorial Listening Pairing',
                curatorNote: editing.listeningPairing?.curatorNote || '',
                tracks: parsedTracks,
              }
            : undefined,
          // Strictly only include editorChecklist for Editors/Super Admins to comply with Firestore contributor field allowlist
          ...(isEditor
            ? {
                editorChecklist: {
                  factChecked: Boolean(editing.editorChecklist?.factChecked),
                  copyEdited: Boolean(editing.editorChecklist?.copyEdited),
                  rightsCleared: Boolean(editing.editorChecklist?.rightsCleared),
                },
              }
            : {}),
          readingTimeMinutes: estimateReadingTime(fullBodyStr || bodyStr),
          seoTitle: editing.seoTitle || '',
          seoDescription: editing.seoDescription || '',
          isDemo: Boolean(editing.isDemo),
          publishedAt:
            status === 'published'
              ? editing.publishedAt || new Date().toISOString().slice(0, 10)
              : editing.publishedAt || '',
          scheduledFor: editing.scheduledFor || '',
        },
        isNew
      );
      setEditing(null);
      setMemberFullBody('');
      await onReload();
      await refreshData();
      setFeedback('Article saved to Firestore.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save article.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (id: string, nextStatus: ArticleStatus) => {
    setFeedback('');
    try {
      await updateArticleStatus(id, nextStatus);
      await onReload();
      await refreshData();
      setFeedback(`Article moved to ${nextStatus.replace(/_/g, ' ')}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteArticle(id);
      await onReload();
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to delete article.');
    }
  };

  const visibleArticles =
    statusFilter === 'all' ? articles : articles.filter((a) => a.status === statusFilter);

  const allowedStatuses = isEditor ? ALL_STATUSES : CONTRIBUTOR_STATUSES;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            Article Workflow
          </h2>
          <p className="font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC]">
            Create, edit, preview, schedule, publish, unpublish, and archive editorial pieces.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all min-h-[44px]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" /> New Article
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="p-3.5 rounded-xl nn-glass text-[#07524C] dark:text-[#FFC45B] font-display text-xs font-semibold break-words"
        >
          {feedback}
        </div>
      )}

      {/* Editor Form */}
      <AnimatePresence>
        {editing && (
          <motion.form
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            onSubmit={handleSave}
            className="nn-glass rounded-xl p-5 sm:p-6 space-y-5 overflow-hidden min-w-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0C1F1E]/18 dark:border-white/10 pb-3">
              <h3 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words min-w-0">
                {isNew ? 'Draft New Article' : `Editing: ${editing.title}`}
              </h3>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  ref={previewTriggerRef}
                  type="button"
                  onClick={() => setPreviewArticle(editing)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-bold hover:border-[#07524C] dark:hover:border-[#FFC45B] active:scale-[0.98] transition-all min-h-[38px]"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-3 py-1.5 rounded-xl font-display text-xs font-bold text-[#465653] dark:text-[#9CB2AC] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC] min-h-[38px]"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="art-title" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Title *
                </label>
                <input
                  id="art-title"
                  type="text"
                  required
                  value={editing.title || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      title: e.target.value,
                      slug: isNew ? slugify(e.target.value) : editing.slug,
                    })
                  }
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                />
              </div>
              <div>
                <label htmlFor="art-slug" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Slug *
                </label>
                <input
                  id="art-slug"
                  type="text"
                  required
                  value={editing.slug || ''}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-mono-tabular text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="art-deck" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                Deck / Standfirst *
              </label>
              <input
                id="art-deck"
                type="text"
                required
                value={editing.deck || ''}
                onChange={(e) => setEditing({ ...editing, deck: e.target.value })}
                className="w-full nn-input rounded-xl px-3 py-2.5 font-serif-body text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="art-dept" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Department
                </label>
                <select
                  id="art-dept"
                  value={editing.departmentSlug || 'opinion-desk'}
                  onChange={(e) => setEditing({ ...editing, departmentSlug: e.target.value })}
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                >
                  {departments.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="art-franchise" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Franchise
                </label>
                <input
                  id="art-franchise"
                  type="text"
                  value={editing.franchise || ''}
                  onChange={(e) => setEditing({ ...editing, franchise: e.target.value })}
                  placeholder="The Feature, Local Files..."
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                />
              </div>

              <div>
                <label htmlFor="art-author" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Contributor
                </label>
                <select
                  id="art-author"
                  value={editing.authorSlug || ''}
                  onChange={(e) => {
                    const found = contributors.find((c) => c.slug === e.target.value);
                    setEditing({
                      ...editing,
                      authorSlug: e.target.value,
                      authorName: found?.name || editing.authorName,
                    });
                  }}
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                >
                  {contributors.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="art-issue" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Issue Association
                </label>
                <select
                  id="art-issue"
                  value={editing.issueNumber ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      issueNumber: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                >
                  <option value="">Web Only (No Issue)</option>
                  {issues.map((iss) => (
                    <option key={iss.id} value={iss.number}>
                      Issue {String(iss.number).padStart(2, '0')} — {iss.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="art-status" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Workflow Status
                </label>
                <select
                  id="art-status"
                  value={editing.status || 'draft'}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as ArticleStatus })
                  }
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                >
                  {allowedStatuses.map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="art-schedule" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Schedule Date (Optional)
                </label>
                <input
                  id="art-schedule"
                  type="date"
                  value={editing.scheduledFor || ''}
                  onChange={(e) => setEditing({ ...editing, scheduledFor: e.target.value })}
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-mono-tabular text-sm"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 font-display text-xs font-bold uppercase cursor-pointer text-[#0C1F1E] dark:text-[#E6EFEC]">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featured)}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    className="w-4 h-4 accent-[#DC3322] dark:accent-[#FF5A45]"
                  />
                  Feature as Homepage Lead
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-[#0C1F1E]/18 dark:border-white/10 bg-[#F6F2EA]/75 dark:bg-[#102826]/70">
              <div>
                <label htmlFor="art-access-tier" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Access &amp; Paywall Tier
                </label>
                <select
                  id="art-access-tier"
                  value={editing.accessTier || 'free'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      accessTier: e.target.value as 'free' | 'members',
                    })
                  }
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                >
                  <option value="free">Free (Open to All Readers)</option>
                  <option value="members">Members Only (Fiction Paywall)</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 font-display text-xs font-bold uppercase cursor-pointer text-[#0C1F1E] dark:text-[#E6EFEC]">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isFiction)}
                    onChange={(e) => setEditing({ ...editing, isFiction: e.target.checked })}
                    className="w-4 h-4 accent-[#07524C] dark:accent-[#FFC45B]"
                  />
                  Fiction Writing (Fiction Desk Catalog)
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="art-hero" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Hero Image URL
                </label>
                <input
                  id="art-hero"
                  type="text"
                  value={editing.heroImage || ''}
                  onChange={(e) => setEditing({ ...editing, heroImage: e.target.value })}
                  placeholder="/src/assets/images/... or https://..."
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                />
              </div>
              <div>
                <label htmlFor="art-credit" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Image Credit
                </label>
                <input
                  id="art-credit"
                  type="text"
                  value={editing.imageCredit || ''}
                  onChange={(e) => setEditing({ ...editing, imageCredit: e.target.value })}
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                />
              </div>
              <div>
                <label htmlFor="art-alt" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Image Alt Text
                </label>
                <input
                  id="art-alt"
                  type="text"
                  value={editing.imageAlt || ''}
                  onChange={(e) => setEditing({ ...editing, imageAlt: e.target.value })}
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="art-body" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                {editing.accessTier === 'members'
                  ? 'Public Teaser Preview * (Opening paragraphs visible before the paywall)'
                  : 'Article Body * (Use ## for section headings, blank lines between paragraphs)'}
              </label>
              <textarea
                id="art-body"
                rows={editing.accessTier === 'members' ? 6 : 10}
                required
                value={editing.body || ''}
                onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                className="w-full nn-input rounded-xl px-4 py-3 font-serif-body text-base"
              />
            </div>

            {editing.accessTier === 'members' && (
              <div className="p-4 rounded-xl border-2 border-[#07524C]/70 dark:border-[#FFC45B]/70 bg-[#F6F2EA]/80 dark:bg-[#102826]/80 space-y-2">
                <label
                  htmlFor="art-member-body"
                  className="block font-display text-xs font-bold uppercase text-[#07524C] dark:text-[#FFC45B]"
                >
                  Full Member-Only Story Body * (Protected in Firestore · Includes opening + complete story)
                </label>
                {loadingMemberBody && (
                  <p className="font-display text-xs text-[#465653] dark:text-[#9CB2AC]">
                    Loading stored member story body...
                  </p>
                )}
                <textarea
                  id="art-member-body"
                  rows={12}
                  required
                  value={memberFullBody}
                  onChange={(e) => setMemberFullBody(e.target.value)}
                  placeholder="Paste the complete story (teaser opening + remaining chapters/sections)..."
                  className="w-full nn-input rounded-xl px-4 py-3 font-serif-body text-base"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="art-quotes" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Pull Quotes (One per line)
                </label>
                <textarea
                  id="art-quotes"
                  rows={2}
                  value={(editing.pullQuotes || []).join('\n')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      pullQuotes: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-sm"
                />
              </div>
              <div>
                <label htmlFor="art-tags" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Tags (Comma separated)
                </label>
                <input
                  id="art-tags"
                  type="text"
                  value={(editing.tags || []).join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      tags: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full nn-input rounded-xl px-3 py-2.5 font-display text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="art-seo-title" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  SEO Title
                </label>
                <input
                  id="art-seo-title"
                  type="text"
                  value={editing.seoTitle || ''}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
                />
              </div>
              <div>
                <label htmlFor="art-correction" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Correction Note (If applicable)
                </label>
                <input
                  id="art-correction"
                  type="text"
                  value={editing.correctionNote || ''}
                  onChange={(e) => setEditing({ ...editing, correctionNote: e.target.value })}
                  className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
                />
              </div>
            </div>

            {/* Human & Reader Experience Fields */}
            <div className="border-t border-[#0C1F1E]/20 dark:border-white/10 pt-5 space-y-5">
              <div>
                <h4 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Human &amp; Reader Experience Fields
                </h4>
                <p className="font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC]">
                  Enrich essays with place context, reading moods, author voice notes, behind-the-desk notes, and soundtracks.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="art-city" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                    City / Neighbourhood
                  </label>
                  <input
                    id="art-city"
                    type="text"
                    value={editing.city || ''}
                    onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                    placeholder="Lagos · Yaba, Surulere, Abuja..."
                    className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
                  />
                </div>

                <div>
                  <span className="block font-display text-xs font-bold uppercase mb-1.5 text-[#0C1F1E] dark:text-[#E6EFEC]">
                    Reading Moods
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {EDITORIAL_MOODS.map((m) => {
                      const active = (editing.moods || []).includes(m);
                      return (
                        <label
                          key={m}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-display font-semibold cursor-pointer transition-all ${
                            active
                              ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] border-[#07524C] dark:border-[#FFC45B] shadow-sm'
                              : 'border-[#0C1F1E]/30 dark:border-white/20 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#FFC45B]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={(e) => {
                              const prev = editing.moods || [];
                              const next = e.target.checked
                                ? [...prev, m]
                                : prev.filter((item) => item !== m);
                              setEditing({ ...editing, moods: next });
                            }}
                            className="sr-only"
                          />
                          {m}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Author Voice Note ("Before You Read") */}
              <div className="p-4 rounded-xl border border-[#0C1F1E]/18 dark:border-white/10 bg-[#F6F2EA]/75 dark:bg-[#102826]/70 space-y-3">
                <div className="font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#FFC45B]">
                  Voice Note (&ldquo;Before You Read&rdquo;)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    aria-label="Voice note speaker"
                    value={editing.voiceNote?.speaker || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        voiceNote: {
                          speaker: e.target.value,
                          durationSec: editing.voiceNote?.durationSec ?? 35,
                          summary: editing.voiceNote?.summary || '',
                          transcript: editing.voiceNote?.transcript || '',
                          audioUrl: editing.voiceNote?.audioUrl || '',
                        },
                      })
                    }
                    placeholder="Speaker name"
                    className="nn-input rounded-xl px-3 py-2 font-display text-xs"
                  />
                  <input
                    type="number"
                    aria-label="Voice note duration seconds"
                    min={5}
                    max={1800}
                    value={editing.voiceNote?.durationSec ?? 35}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        voiceNote: {
                          speaker: editing.voiceNote?.speaker || editing.authorName || '',
                          durationSec: Number(e.target.value) || 35,
                          summary: editing.voiceNote?.summary || '',
                          transcript: editing.voiceNote?.transcript || '',
                          audioUrl: editing.voiceNote?.audioUrl || '',
                        },
                      })
                    }
                    placeholder="Seconds (e.g. 38)"
                    className="nn-input rounded-xl px-3 py-2 font-mono-tabular text-xs"
                  />
                  <input
                    type="text"
                    aria-label="Voice note audio URL"
                    value={editing.voiceNote?.audioUrl || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        voiceNote: {
                          speaker: editing.voiceNote?.speaker || editing.authorName || '',
                          durationSec: editing.voiceNote?.durationSec ?? 35,
                          summary: editing.voiceNote?.summary || '',
                          transcript: editing.voiceNote?.transcript || '',
                          audioUrl: e.target.value,
                        },
                      })
                    }
                    placeholder="Optional MP3/WAV URL (uses voice narration if empty)"
                    className="nn-input rounded-xl px-3 py-2 font-display text-xs"
                  />
                </div>
                <input
                  type="text"
                  aria-label="Voice note summary"
                  value={editing.voiceNote?.summary || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      voiceNote: {
                        speaker: editing.voiceNote?.speaker || editing.authorName || '',
                        durationSec: editing.voiceNote?.durationSec ?? 35,
                        summary: e.target.value,
                        transcript: editing.voiceNote?.transcript || '',
                        audioUrl: editing.voiceNote?.audioUrl || '',
                      },
                    })
                  }
                  placeholder="One-line intro hook (e.g. Recorded after two rainy mornings on Third Mainland)"
                  className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-xs"
                />
                <textarea
                  rows={2}
                  aria-label="Voice note verbatim transcript"
                  value={editing.voiceNote?.transcript || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      voiceNote: {
                        speaker: editing.voiceNote?.speaker || editing.authorName || '',
                        durationSec: editing.voiceNote?.durationSec ?? 35,
                        summary: editing.voiceNote?.summary || '',
                        transcript: e.target.value,
                        audioUrl: editing.voiceNote?.audioUrl || '',
                      },
                    })
                  }
                  placeholder="Verbatim spoken intro transcript (leave empty to omit voice note)"
                  className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-xs"
                />
              </div>

              {/* Field Notes ("Behind the Desk") */}
              <div className="p-4 rounded-xl border border-[#0C1F1E]/18 dark:border-white/10 bg-[#F6F2EA]/75 dark:bg-[#102826]/70 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#FFC45B]">
                    Field Notes (&ldquo;Behind the Desk&rdquo;)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        fieldNotes: [
                          ...(editing.fieldNotes || []),
                          { id: `fn-${Date.now()}`, label: '', note: '' },
                        ],
                      })
                    }
                    className="px-3 py-1.5 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 font-display text-[11px] font-bold uppercase text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#FFC45B] active:scale-[0.98] transition-all"
                  >
                    + Add Field Note
                  </button>
                </div>
                {(editing.fieldNotes || []).map((fn, idx) => (
                  <div key={fn.id || idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                    <input
                      type="text"
                      aria-label={`Field note ${idx + 1} label`}
                      value={fn.label}
                      onChange={(e) => {
                        const next = [...(editing.fieldNotes || [])];
                        next[idx] = { ...fn, label: e.target.value };
                        setEditing({ ...editing, fieldNotes: next });
                      }}
                      placeholder="Label (e.g. Reporting Context)"
                      className="sm:col-span-4 nn-input rounded-xl px-2.5 py-2 font-display text-xs"
                    />
                    <input
                      type="text"
                      aria-label={`Field note ${idx + 1} text`}
                      value={fn.note}
                      onChange={(e) => {
                        const next = [...(editing.fieldNotes || [])];
                        next[idx] = { ...fn, note: e.target.value };
                        setEditing({ ...editing, fieldNotes: next });
                      }}
                      placeholder="Behind-the-scenes observation or reporting detail..."
                      className="sm:col-span-7 nn-input rounded-xl px-2.5 py-2 font-serif-body text-xs"
                    />
                    <button
                      type="button"
                      aria-label={`Remove field note ${idx + 1}`}
                      onClick={() =>
                        setEditing({
                          ...editing,
                          fieldNotes: (editing.fieldNotes || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="sm:col-span-1 px-2 py-2 rounded-lg text-xs font-display font-bold text-[#0C1F1E] dark:text-[#FF5A45] hover:bg-[#DC3322]/10"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              {/* Listening Pairing */}
              <div className="p-4 rounded-xl border border-[#0C1F1E]/18 dark:border-white/10 bg-[#F6F2EA]/75 dark:bg-[#102826]/70 space-y-3">
                <div className="font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Listening Pairing (Soundtrack Box)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    aria-label="Listening pairing title"
                    value={editing.listeningPairing?.title || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        listeningPairing: {
                          title: e.target.value,
                          curatorNote: editing.listeningPairing?.curatorNote || '',
                          tracks: editing.listeningPairing?.tracks || [],
                        },
                      })
                    }
                    placeholder="Pairing Title (e.g. Tape Deck: Late Night Surulere)"
                    className="nn-input rounded-xl px-3 py-2 font-display text-xs"
                  />
                  <input
                    type="text"
                    aria-label="Listening pairing curator note"
                    value={editing.listeningPairing?.curatorNote || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        listeningPairing: {
                          title: editing.listeningPairing?.title || '',
                          curatorNote: e.target.value,
                          tracks: editing.listeningPairing?.tracks || [],
                        },
                      })
                    }
                    placeholder="Curator note explaining why these tracks pair with the essay"
                    className="nn-input rounded-xl px-3 py-2 font-serif-body text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  aria-label="Listening tracks (Title | Artist | 03:30 | Note)"
                  value={tracksInput}
                  onChange={(e) => setTracksInput(e.target.value)}
                  placeholder="One track per line: Track Title | Artist | 03:30 | Optional context note"
                  className="w-full nn-input rounded-xl px-3 py-2 font-mono-tabular text-xs"
                />
              </div>

              {/* Editors-Only Pre-Publication QA Checklist */}
              {isEditor && (
                <div className="p-4 rounded-xl border border-[#07524C]/35 dark:border-[#FFC45B]/35 bg-[#07524C]/8 dark:bg-[#FFC45B]/10 space-y-2">
                  <div className="font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#FFC45B]">
                    Editor Pre-Publication QA Sign-Off
                  </div>
                  <div className="flex flex-wrap gap-5 pt-1">
                    {([
                      ['factChecked', 'Fact Checked'],
                      ['copyEdited', 'Copy Edited'],
                      ['rightsCleared', 'Image & Quote Rights Cleared'],
                    ] as const).map(([key, label]) => (
                      <label
                        key={key}
                        className="inline-flex items-center gap-2 font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(editing.editorChecklist?.[key])}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              editorChecklist: {
                                factChecked: Boolean(editing.editorChecklist?.factChecked),
                                copyEdited: Boolean(editing.editorChecklist?.copyEdited),
                                rightsCleared: Boolean(editing.editorChecklist?.rightsCleared),
                                [key]: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 accent-[#07524C] dark:accent-[#FFC45B]"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all min-h-[44px]"
            >
              {saving ? 'Saving...' : 'Save Article'}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#071716]/75 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Article Preview"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
              className="max-w-3xl w-full max-h-[85vh] overflow-y-auto nn-card-solid rounded-xl border border-[#0C1F1E]/20 dark:border-white/15 shadow-2xl p-6 sm:p-8 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#0C1F1E]/20 dark:border-white/10 pb-3">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#FFC45B]">
                  Editorial Preview · {previewArticle.status}
                </span>
                <button
                  ref={closePreviewBtnRef}
                  type="button"
                  aria-label="Close article preview"
                  onClick={() => {
                    setPreviewArticle(null);
                    previewTriggerRef.current?.focus();
                  }}
                  className="px-3 py-1.5 rounded-xl font-display text-xs font-bold uppercase text-[#0C1F1E] dark:text-[#E6EFEC] border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 hover:border-[#DC3322] dark:hover:border-[#FF5A45] active:scale-[0.98] transition-all min-h-[36px]"
                >
                  Close ✕
                </button>
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {previewArticle.title}
              </h2>
              <p className="font-serif-body text-base sm:text-lg text-[#465653] dark:text-[#9CB2AC] break-words">
                {previewArticle.deck}
              </p>
              <div className="space-y-4 font-serif-body text-base leading-relaxed whitespace-pre-line pt-4 text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {previewArticle.body}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Bar */}
      <div role="group" aria-label="Filter articles by status" className="flex flex-wrap gap-2">
        {(['all', ...ALL_STATUSES] as const).map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              aria-pressed={active}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl font-display text-xs font-bold uppercase tracking-wider active:scale-[0.98] transition-all min-h-[36px] ${
                active
                  ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] shadow-sm'
                  : 'nn-glass text-[#465653] dark:text-[#9CB2AC] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC]'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          );
        })}
      </div>

      {/* Articles Table */}
      <div className="nn-glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#E7EEEB]/85 dark:bg-[#102826]/90 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-[11px] uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Title &amp; Desk</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Author</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0C1F1E]/14 dark:divide-white/10 text-sm">
              {visibleArticles.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center font-serif-body text-[#465653] dark:text-[#9CB2AC]">
                    No articles in Firestore for this filter yet. Use &ldquo;Seed Demonstration
                    Edition&rdquo; on the Overview tab or click &ldquo;New Article&rdquo;.
                  </td>
                </tr>
              ) : (
                visibleArticles.map((art) => (
                  <tr key={art.id} className="hover:bg-[#E7EEEB]/55 dark:hover:bg-[#102826]/65 transition-colors">
                    <td className="p-3.5">
                      <div className="font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                        {art.title}
                      </div>
                      <div className="font-display text-xs text-[#465653] dark:text-[#9CB2AC]">
                        {art.departmentSlug} {art.issueNumber ? `· Issue ${art.issueNumber}` : ''}{' '}
                        {art.accessTier === 'members' ? '· Members Only' : ''}
                        {art.isFiction ? ' · Fiction' : ''}
                        {art.isDemo ? ' · Demo' : ''}
                      </div>
                    </td>
                    <td className="p-3.5 font-display text-xs font-bold uppercase tracking-wider">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md ${
                          art.status === 'published'
                            ? 'bg-[#07524C]/12 text-[#07524C] dark:bg-[#FFC45B]/15 dark:text-[#FFC45B]'
                            : 'text-[#465653] dark:text-[#9CB2AC]'
                        }`}
                      >
                        {art.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 font-display text-xs text-[#465653] dark:text-[#9CB2AC]">
                      {art.authorName}
                    </td>
                    <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEdit(art)}
                        className="px-2.5 py-1 rounded-lg border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-semibold hover:border-[#07524C] dark:hover:border-[#FFC45B] active:scale-[0.98] transition-all"
                      >
                        Edit
                      </button>
                      {isEditor && art.status !== 'published' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(art.id, 'published')}
                          className="px-2.5 py-1 rounded-lg bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-semibold hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all"
                        >
                          Publish
                        </button>
                      )}
                      {isEditor && art.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(art.id, 'draft')}
                          className="px-2.5 py-1 rounded-lg border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] font-display text-xs font-semibold hover:border-[#07524C] dark:hover:border-[#FFC45B] active:scale-[0.98] transition-all"
                        >
                          Unpublish
                        </button>
                      )}
                      {isEditor && art.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(art.id, 'archived')}
                          className="px-2.5 py-1 rounded-lg border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 font-display text-xs font-semibold text-[#465653] dark:text-[#9CB2AC] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC] active:scale-[0.98] transition-all"
                        >
                          Archive
                        </button>
                      )}
                      {isEditor && (
                        <button
                          type="button"
                          aria-label={`Delete ${art.title}`}
                          onClick={() => handleDelete(art.id)}
                          className="p-1.5 rounded-lg text-[#465653] dark:text-[#9CB2AC] hover:text-[#DC3322] dark:hover:text-[#FF5A45] align-middle transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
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
    </div>
  );
}
