import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePublicationData } from '../../context/PublicationDataContext';
import {
  fetchDilemmaReplies,
  logEditorialActivity,
  moderateDilemmaReply,
  registerExternalMediaUrl,
  saveContributor,
  saveDepartment,
  saveDilemma,
  saveIssue,
  savePoll,
  saveRanking,
  saveReview,
  uploadMediaAsset,
} from '../../services/editorialService';
import type {
  Contributor,
  Department,
  Dilemma,
  DilemmaReply,
  Issue,
  MediaAsset,
  Poll,
  Ranking,
  Review,
  ReviewSubjectType,
} from '../../types/editorial';
import { slugify } from '../../types/editorial';

export function AdminIssuesTab({
  issues,
  onReload,
}: {
  issues: Issue[];
  onReload: () => Promise<void>;
}) {
  const { user } = useAuth();
  const { refreshData } = usePublicationData();
  const [editing, setEditing] = useState<Partial<Issue> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState('');

  const startNew = () => {
    setIsNew(true);
    setMsg('');
    setEditing({
      number: (issues[0]?.number || 0) + 1,
      title: '',
      theme: '',
      subtitle: '',
      description: '',
      editorsNote: '',
      coverImage: '',
      pdfUrl: '',
      pdfFileName: '',
      tableOfContents: [],
      status: 'draft',
      isInaugural: false,
      isDemo: false,
      publishedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !editing) return;
    setMsg('');
    try {
      const asset = await uploadMediaAsset(
        file,
        {
          title: `Issue ${editing.number || ''} PDF`,
          uploadedByUid: user.uid,
        },
        (pct) => setPdfProgress(pct)
      );
      setEditing({ ...editing, pdfUrl: asset.url, pdfFileName: file.name });
      setMsg('Genuine PDF uploaded to Firebase Storage and linked.');
    } catch (err) {
      setMsg(
        err instanceof Error
          ? `Storage upload note: ${err.message}. You can also paste an uploaded PDF URL or use /api/issues/${editing.number || 1}/pdf.`
          : 'PDF upload failed.'
      );
    } finally {
      setPdfProgress(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const savedId = await saveIssue(
        {
          id: editing.id,
          number: Number(editing.number) || 1,
          title: editing.title || 'Untitled Issue',
          theme: editing.theme || 'Editorial Edition',
          subtitle: editing.subtitle || '',
          description: editing.description || 'Curated issue of Nervy Noise.',
          editorsNote: editing.editorsNote || '',
          coverImage: editing.coverImage?.trim() || '/favicon.svg',
          pdfUrl: editing.pdfUrl || `/api/issues/${editing.number || 1}/pdf`,
          pdfFileName:
            editing.pdfFileName || `nervy-noise-issue-${editing.number || 1}.pdf`,
          tableOfContents: editing.tableOfContents || [],
          status: (editing.status as Issue['status']) || 'draft',
          isInaugural: Boolean(editing.isInaugural),
          isDemo: Boolean(editing.isDemo),
          publishedAt: editing.publishedAt || '',
        },
        isNew
      );
      void logEditorialActivity({
        action: isNew ? 'Created magazine issue' : 'Updated magazine issue',
        targetType: 'issue',
        targetId: savedId,
        targetTitle: `Issue ${String(editing.number || 1).padStart(2, '0')} — ${editing.title || 'Untitled'}`,
        details: `Status: ${(editing.status as string) || 'draft'}`,
      });
      setEditing(null);
      await onReload();
      await refreshData();
      setMsg('Issue saved.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to save issue.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
          Magazine Issues
        </h2>
        <button
          type="button"
          onClick={startNew}
          className="px-4 py-2.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all min-h-[40px]"
        >
          + Create Issue
        </button>
      </div>
      {msg && (
        <p role="status" className="p-3 rounded-xl nn-glass font-display text-xs font-semibold text-[#07524C] dark:text-[#C9A24B] break-words">
          {msg}
        </p>
      )}

      {editing && (
        <form
          onSubmit={handleSave}
          className="p-5 sm:p-6 rounded-xl nn-glass space-y-4 overflow-hidden min-w-0"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="iss-num" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                Issue Number *
              </label>
              <input
                id="iss-num"
                type="number"
                required
                min={1}
                value={editing.number || 1}
                onChange={(e) => setEditing({ ...editing, number: Number(e.target.value) })}
                className="w-full nn-input rounded-xl px-3 py-2 font-mono-tabular text-sm"
              />
            </div>
            <div>
              <label htmlFor="iss-title" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                Title *
              </label>
              <input
                id="iss-title"
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
              />
            </div>
            <div>
              <label htmlFor="iss-theme" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                Theme *
              </label>
              <input
                id="iss-theme"
                type="text"
                required
                value={editing.theme || ''}
                onChange={(e) => setEditing({ ...editing, theme: e.target.value })}
                className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="iss-cover" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                Cover Image URL *
              </label>
              <input
                id="iss-cover"
                type="text"
                required
                value={editing.coverImage || ''}
                onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
              />
            </div>
            <div>
              <label htmlFor="iss-status" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                Status
              </label>
              <select
                id="iss-status"
                value={editing.status || 'draft'}
                onChange={(e) =>
                  setEditing({ ...editing, status: e.target.value as Issue['status'] })
                }
                className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
              >
                <option value="draft">draft</option>
                <option value="published">published</option>
                <option value="archived">archived</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="iss-desc" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
              Description *
            </label>
            <textarea
              id="iss-desc"
              rows={2}
              required
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-sm"
            />
          </div>

          <div>
            <label htmlFor="iss-note" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
              Editor’s Note
            </label>
            <textarea
              id="iss-note"
              rows={4}
              value={editing.editorsNote || ''}
              onChange={(e) => setEditing({ ...editing, editorsNote: e.target.value })}
              className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-sm"
            />
          </div>

          <div>
            <label htmlFor="iss-toc" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
              Table of Contents (One line per entry)
            </label>
            <textarea
              id="iss-toc"
              rows={3}
              value={(editing.tableOfContents || []).join('\n')}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  tableOfContents: e.target.value
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full nn-input rounded-xl px-3 py-2 font-display text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label htmlFor="iss-pdf" className="block font-display text-xs font-bold uppercase mb-1 text-[#0C1F1E] dark:text-[#E6EFEC]">
                PDF Asset URL
              </label>
              <input
                id="iss-pdf"
                type="text"
                value={editing.pdfUrl || ''}
                onChange={(e) => setEditing({ ...editing, pdfUrl: e.target.value })}
                placeholder="/api/issues/1/pdf or Firebase Storage URL"
                className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
              />
            </div>
            <div>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B] font-display text-xs font-bold uppercase cursor-pointer transition-colors min-h-[40px]">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                {pdfProgress !== null ? `Uploading ${pdfProgress}%` : 'Upload Genuine PDF'}
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handlePdfUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all min-h-[44px]"
            >
              Save Issue
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2.5 rounded-xl font-display text-xs font-bold uppercase text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC] min-h-[44px]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {issues.map((iss) => (
          <div
            key={iss.id}
            className="p-5 rounded-xl nn-glass flex items-start justify-between gap-4 overflow-hidden min-w-0"
          >
            <div className="min-w-0">
              <span className="font-mono-tabular text-xs font-bold text-[#07524C] dark:text-[#C9A24B]">
                ISSUE {String(iss.number).padStart(2, '0')} · {iss.status.toUpperCase()}
              </span>
              <h3 className="font-display text-lg font-bold mt-1 text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                {iss.title}
              </h3>
              <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">{iss.theme}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsNew(false);
                setEditing({ ...iss });
              }}
              className="px-3 py-1.5 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B] font-display text-xs font-semibold active:scale-[0.98] transition-all min-h-[36px] shrink-0"
            >
              Edit
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminMediaTab({
  media,
  onReload,
}: {
  media: MediaAsset[];
  onReload: () => Promise<void>;
}) {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [credit, setCredit] = useState('');
  const [altText, setAltText] = useState('');
  const [extUrl, setExtUrl] = useState('');
  const [extKind, setExtKind] = useState<'image' | 'pdf'>('image');
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setMsg('');
    try {
      await uploadMediaAsset(
        file,
        {
          title: title || file.name,
          credit,
          altText,
          uploadedByUid: user.uid,
        },
        setProgress
      );
      setTitle('');
      setCredit('');
      setAltText('');
      await onReload();
      setMsg('Uploaded and catalogued in Media Library.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setProgress(null);
    }
  };

  const handleRegisterUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !extUrl.trim() || !title.trim()) return;
    try {
      await registerExternalMediaUrl({
        title: title.trim(),
        url: extUrl.trim(),
        mimeType: extKind === 'pdf' ? 'application/pdf' : 'image/jpeg',
        kind: extKind,
        credit,
        altText,
        uploadedByUid: user.uid,
      });
      setTitle('');
      setExtUrl('');
      setCredit('');
      setAltText('');
      await onReload();
      setMsg('Media asset registered.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to register asset.');
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
        Media Library
      </h2>
      {msg && (
        <p role="status" className="p-3 rounded-xl nn-glass font-display text-xs font-semibold text-[#07524C] dark:text-[#C9A24B] break-words">
          {msg}
        </p>
      )}

      <div className="p-5 sm:p-6 rounded-xl nn-glass space-y-4 overflow-hidden min-w-0">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            aria-label="Asset Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Asset Title *"
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
          <input
            type="text"
            aria-label="Photographer or Credit"
            value={credit}
            onChange={(e) => setCredit(e.target.value)}
            placeholder="Photographer / Credit"
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
          <input
            type="text"
            aria-label="Alt description"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Alt description"
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] font-display text-xs font-bold uppercase cursor-pointer active:scale-[0.98] transition-all min-h-[44px]">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            {progress !== null ? `Uploading ${progress}%` : 'Upload Image or PDF to Storage'}
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFile}
              className="sr-only"
            />
          </label>
        </div>

        <form onSubmit={handleRegisterUrl} className="pt-3 border-t border-[#0C1F1E]/18 dark:border-white/10 flex flex-wrap gap-3">
          <input
            type="text"
            aria-label="Existing image or PDF URL"
            value={extUrl}
            onChange={(e) => setExtUrl(e.target.value)}
            placeholder="Or register existing image/PDF URL..."
            className="flex-1 min-w-[200px] nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
          <select
            aria-label="Asset kind"
            value={extKind}
            onChange={(e) => setExtKind(e.target.value as 'image' | 'pdf')}
            className="nn-input rounded-xl px-3 py-2 font-display text-sm"
          >
            <option value="image">Image</option>
            <option value="pdf">PDF</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B] font-display text-xs font-bold uppercase active:scale-[0.98] transition-all min-h-[40px]"
          >
            Register URL
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {media.map((m) => (
          <div key={m.id} className="p-4 rounded-xl nn-glass space-y-2 overflow-hidden min-w-0">
            <div className="font-display text-xs font-bold uppercase text-[#07524C] dark:text-[#C9A24B]">
              {m.kind}
            </div>
            <div className="font-display font-bold text-sm text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              {m.title}
            </div>
            {m.credit && (
              <div className="font-display text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                Credit: {m.credit}
              </div>
            )}
            <input
              type="text"
              aria-label={`URL for ${m.title}`}
              readOnly
              value={m.url}
              onClick={(e) => e.currentTarget.select()}
              className="w-full nn-input rounded-lg px-2.5 py-1.5 font-mono-tabular text-[11px]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminDesksAndContributorsTab({
  onReload,
}: {
  onReload: () => Promise<void>;
}) {
  const { departments, contributors, refreshData } = usePublicationData();
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [editingContrib, setEditingContrib] = useState<Partial<Contributor> | null>(null);
  const [isNewContrib, setIsNewContrib] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDept) return;
    await saveDepartment(editingDept);
    setEditingDept(null);
    await onReload();
    await refreshData();
    setMsg('Department updated.');
  };

  const handleSaveContrib = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContrib || !editingContrib.name) return;
    await saveContributor(
      {
        slug: editingContrib.slug || slugify(editingContrib.name),
        name: editingContrib.name,
        roleTitle: editingContrib.roleTitle || 'Contributor',
        bio: editingContrib.bio || 'Editorial contributor to Nervy Noise.',
        location: editingContrib.location || 'Lagos, Nigeria',
        socialHandle: editingContrib.socialHandle || '',
        isSpotlight: Boolean(editingContrib.isSpotlight),
        isDemo: Boolean(editingContrib.isDemo),
      },
      isNewContrib
    );
    setEditingContrib(null);
    await onReload();
    await refreshData();
    setMsg('Contributor saved.');
  };

  return (
    <div className="space-y-10">
      {msg && (
        <p role="status" className="p-3 rounded-xl nn-glass font-display text-xs font-semibold text-[#07524C] dark:text-[#C9A24B] break-words">
          {msg}
        </p>
      )}

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
          Six Editorial Departments
        </h2>
        {editingDept && (
          <form
            onSubmit={handleSaveDept}
            className="p-5 rounded-xl nn-glass space-y-3 overflow-hidden min-w-0"
          >
            <h3 className="font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
              {editingDept.name}
            </h3>
            <input
              type="text"
              aria-label="Department tagline"
              value={editingDept.tagline}
              onChange={(e) => setEditingDept({ ...editingDept, tagline: e.target.value })}
              className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
            />
            <textarea
              rows={2}
              aria-label="Department description"
              value={editingDept.description}
              onChange={(e) => setEditingDept({ ...editingDept, description: e.target.value })}
              className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-sm"
            />
            <div className="flex gap-3">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase active:scale-[0.98] transition-all min-h-[40px]"
              >
                Save Department
              </button>
              <button
                type="button"
                onClick={() => setEditingDept(null)}
                className="px-3 py-2 rounded-xl font-display text-xs font-bold text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((d) => (
            <div
              key={d.slug}
              className="p-4 rounded-xl nn-glass space-y-2 overflow-hidden min-w-0"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC] truncate">
                  {d.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingDept({ ...d })}
                  className="text-xs font-display font-bold text-[#07524C] dark:text-[#C9A24B] hover:underline shrink-0"
                >
                  Edit
                </button>
              </div>
              <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">{d.tagline}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            Contributors
          </h2>
          <button
            type="button"
            onClick={() => {
              setIsNewContrib(true);
              setEditingContrib({
                name: '',
                slug: '',
                roleTitle: '',
                bio: '',
                location: 'Lagos, Nigeria',
                isSpotlight: false,
                isDemo: false,
              });
            }}
            className="px-4 py-2 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] active:scale-[0.98] transition-all min-h-[40px]"
          >
            + Add Contributor
          </button>
        </div>

        {editingContrib && (
          <form
            onSubmit={handleSaveContrib}
            className="p-5 rounded-xl nn-glass space-y-3 overflow-hidden min-w-0"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                aria-label="Contributor full name"
                required
                value={editingContrib.name || ''}
                onChange={(e) =>
                  setEditingContrib({
                    ...editingContrib,
                    name: e.target.value,
                    slug: isNewContrib ? slugify(e.target.value) : editingContrib.slug,
                  })
                }
                placeholder="Full Name *"
                className="nn-input rounded-xl px-3 py-2 font-display text-sm"
              />
              <input
                type="text"
                aria-label="Contributor role or beat"
                required
                value={editingContrib.roleTitle || ''}
                onChange={(e) => setEditingContrib({ ...editingContrib, roleTitle: e.target.value })}
                placeholder="Role / Beat *"
                className="nn-input rounded-xl px-3 py-2 font-display text-sm"
              />
            </div>
            <textarea
              rows={2}
              aria-label="Contributor bio"
              required
              value={editingContrib.bio || ''}
              onChange={(e) => setEditingContrib({ ...editingContrib, bio: e.target.value })}
              placeholder="Contributor bio *"
              className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-sm"
            />
            <label className="flex items-center gap-2 font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
              <input
                type="checkbox"
                checked={Boolean(editingContrib.isSpotlight)}
                onChange={(e) => setEditingContrib({ ...editingContrib, isSpotlight: e.target.checked })}
                className="w-4 h-4 accent-[#07524C] dark:accent-[#C9A24B]"
              />
              Homepage Contributor Spotlight
            </label>
            <div className="flex gap-3">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase active:scale-[0.98] transition-all min-h-[40px]"
              >
                Save Contributor
              </button>
              <button
                type="button"
                onClick={() => setEditingContrib(null)}
                className="px-3 py-2 rounded-xl font-display text-xs font-bold text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contributors.map((c) => (
            <div
              key={c.slug}
              className="p-4 rounded-xl nn-glass flex items-start justify-between gap-3 overflow-hidden min-w-0"
            >
              <div className="min-w-0">
                <h3 className="font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">{c.name}</h3>
                <p className="font-display text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">{c.roleTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsNewContrib(false);
                  setEditingContrib({ ...c });
                }}
                className="text-xs font-display font-bold text-[#07524C] dark:text-[#C9A24B] hover:underline shrink-0"
              >
                Edit
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function AdminReviewsRankingsDilemmasTab({
  reviews,
  rankings,
  dilemmas,
  polls,
  onReload,
}: {
  reviews: Review[];
  rankings: Ranking[];
  dilemmas: Dilemma[];
  polls: Poll[];
  onReload: () => Promise<void>;
}) {
  const { user } = useAuth();
  const { refreshData } = usePublicationData();
  const [msg, setMsg] = useState('');

  // Quick Review creator
  const [revTitle, setRevTitle] = useState('');
  const [revType, setRevType] = useState<ReviewSubjectType>('Album');
  const [revCreator, setRevCreator] = useState('');
  const [revScore, setRevScore] = useState('8.0');
  const [revSummary, setRevSummary] = useState('');
  const [revStandout, setRevStandout] = useState('');
  const [revBody, setRevBody] = useState('');

  // Quick Ranking creator
  const [rnkTitle, setRnkTitle] = useState('');
  const [rnkDeck, setRnkDeck] = useState('');
  const [rnkItems, setRnkItems] = useState('');

  // Quick Poll creator
  const [pollQ, setPollQ] = useState('');
  const [pollOpts, setPollOpts] = useState('');

  // Dilemma replies moderation
  const [activeDilemmaId, setActiveDilemmaId] = useState<string | null>(null);
  const [pendingReplies, setPendingReplies] = useState<DilemmaReply[]>([]);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = await saveReview(
      {
        slug: slugify(revTitle),
        title: revTitle,
        subjectType: revType,
        creator: revCreator,
        verdictSummary: revSummary,
        standoutLine: revStandout.trim() || undefined,
        score: Number(revScore) || 7.5,
        body:
          revBody.trim().length >= 20
            ? revBody.trim()
            : revSummary + '\n\nFull critical notes published by The Verdict Desk.',
        authorSlug: slugify(user?.displayName || 'editorial-desk'),
        authorName: user?.displayName || 'Editorial Desk',
        status: 'published',
        isDemo: false,
        publishedAt: new Date().toISOString().slice(0, 10),
      },
      true
    );
    void logEditorialActivity({
      action: 'Published Verdict review',
      targetType: 'review',
      targetId: id,
      targetTitle: `${revTitle} (${revScore}/10)`,
    });
    setRevTitle('');
    setRevCreator('');
    setRevSummary('');
    setRevStandout('');
    setRevBody('');
    await onReload();
    await refreshData();
    setMsg('Verdict review published.');
  };

  const handleAddRanking = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = rnkItems
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!lines.length) return;
    const id = await saveRanking(
      {
        slug: slugify(rnkTitle),
        title: rnkTitle,
        deck: rnkDeck,
        departmentSlug: 'the-verdict',
        entries: lines.map((line, i) => ({
          rank: i + 1,
          title: line,
          subtitle: 'Editorial Pick',
          note: 'Curated via Editorial Desk.',
          movement: 'new',
        })),
        status: 'published',
        isDemo: false,
        publishedAt: new Date().toISOString().slice(0, 10),
      },
      true
    );
    void logEditorialActivity({
      action: 'Published Ranking list',
      targetType: 'review',
      targetId: id,
      targetTitle: rnkTitle,
    });
    setRnkTitle('');
    setRnkDeck('');
    setRnkItems('');
    await onReload();
    await refreshData();
    setMsg('Ranking list published.');
  };

  const handleAddPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const opts = pollOpts
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);
    if (opts.length < 2) {
      setMsg('Enter at least 2 poll options (one per line).');
      return;
    }
    const id = await savePoll(
      {
        question: pollQ,
        departmentSlug: 'opinion-desk',
        options: opts.map((label, i) => ({ id: `opt-${i + 1}`, label, votes: 0 })),
        status: 'active',
        isDemo: false,
      },
      true
    );
    void logEditorialActivity({
      action: 'Launched reader poll',
      targetType: 'dilemma',
      targetId: id,
      targetTitle: pollQ,
    });
    setPollQ('');
    setPollOpts('');
    await onReload();
    await refreshData();
    setMsg('Reader poll activated.');
  };

  const loadReplies = async (dilemmaId: string) => {
    setActiveDilemmaId(dilemmaId);
    const list = await fetchDilemmaReplies(dilemmaId, true);
    setPendingReplies(list);
  };

  const handleModerateReply = async (
    dilemmaId: string,
    replyId: string,
    next: 'approved' | 'rejected'
  ) => {
    await moderateDilemmaReply(dilemmaId, replyId, next);
    void logEditorialActivity({
      action: `Moderated dilemma reply (${next})`,
      targetType: 'dilemma',
      targetId: dilemmaId,
      targetTitle: `Reply ${replyId}`,
    });
    await loadReplies(dilemmaId);
    setMsg(`Reply marked ${next}.`);
  };

  const handlePublishDilemma = async (dil: Dilemma) => {
    await saveDilemma({ ...dil, status: 'published' }, false);
    void logEditorialActivity({
      action: 'Published reader dilemma',
      targetType: 'dilemma',
      targetId: dil.id,
      targetTitle: dil.title,
    });
    await onReload();
    await refreshData();
    setMsg('Dilemma published.');
  };

  return (
    <div className="space-y-10">
      {msg && (
        <p role="status" className="p-3 rounded-xl nn-glass font-display text-xs font-semibold text-[#07524C] dark:text-[#C9A24B] break-words">
          {msg}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Reviews */}
        <form
          onSubmit={handleAddReview}
          className="p-5 rounded-xl nn-glass space-y-3 overflow-hidden min-w-0"
        >
          <h3 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            Publish Verdict Review ({reviews.length})
          </h3>
          <input
            type="text"
            aria-label="Review Title"
            required
            value={revTitle}
            onChange={(e) => setRevTitle(e.target.value)}
            placeholder="Review Title *"
            className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              aria-label="Review Subject Type"
              value={revType}
              onChange={(e) => setRevType(e.target.value as ReviewSubjectType)}
              className="nn-input rounded-xl px-2 py-2 font-display text-xs"
            >
              {(['Album', 'Film', 'Book', 'Exhibition', 'Restaurant', 'Tech', 'Series'] as const).map(
                (t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                )
              )}
            </select>
            <input
              type="text"
              aria-label="Creator"
              required
              value={revCreator}
              onChange={(e) => setRevCreator(e.target.value)}
              placeholder="Creator *"
              className="nn-input rounded-xl px-2 py-2 font-display text-xs"
            />
            <input
              type="number"
              aria-label="Score out of 10"
              step="0.1"
              min="0"
              max="10"
              value={revScore}
              onChange={(e) => setRevScore(e.target.value)}
              className="nn-input rounded-xl px-2 py-2 font-mono-tabular text-xs"
            />
          </div>
          <textarea
            rows={2}
            aria-label="Verdict summary"
            required
            value={revSummary}
            onChange={(e) => setRevSummary(e.target.value)}
            placeholder="Verdict summary (min 10 chars) *"
            className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-sm"
          />
          <input
            type="text"
            aria-label="Standout detail (optional)"
            value={revStandout}
            onChange={(e) => setRevStandout(e.target.value)}
            placeholder="Standout line (optional)"
            className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-sm"
          />
          <textarea
            rows={5}
            aria-label="Full review essay"
            value={revBody}
            onChange={(e) => setRevBody(e.target.value)}
            placeholder="Full review essay (supports ## headings and > blockquotes)"
            className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#DC3322] dark:hover:text-[#FFFFFF] font-display text-xs font-bold uppercase active:scale-[0.98] transition-all min-h-[40px]"
          >
            Publish Review
          </button>
        </form>

        {/* Rankings */}
        <form
          onSubmit={handleAddRanking}
          className="p-5 rounded-xl nn-glass space-y-3 overflow-hidden min-w-0"
        >
          <h3 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
            Publish Ranking ({rankings.length})
          </h3>
          <input
            type="text"
            aria-label="Ranking Title"
            required
            value={rnkTitle}
            onChange={(e) => setRnkTitle(e.target.value)}
            placeholder="Ranking Title *"
            className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
          />
          <input
            type="text"
            aria-label="Ranking short deck"
            required
            value={rnkDeck}
            onChange={(e) => setRnkDeck(e.target.value)}
            placeholder="Short deck *"
            className="w-full nn-input rounded-xl px-3 py-2 font-serif-body text-sm"
          />
          <textarea
            rows={3}
            aria-label="Ranked entries, one per line"
            required
            value={rnkItems}
            onChange={(e) => setRnkItems(e.target.value)}
            placeholder="Ranked entries (one per line) *"
            className="w-full nn-input rounded-xl px-3 py-2 font-display text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#DC3322] text-[#FFFFFF] hover:bg-[#07524C] hover:text-[#F6F2EA] dark:hover:bg-[#C9A24B] dark:hover:text-[#0C1F1E] font-display text-xs font-bold uppercase active:scale-[0.98] transition-all min-h-[40px]"
          >
            Publish Ranking
          </button>
        </form>
      </div>

      {/* Polls */}
      <form
        onSubmit={handleAddPoll}
        className="p-5 rounded-xl nn-glass space-y-3 max-w-2xl overflow-hidden min-w-0"
      >
        <h3 className="font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
          Create Reader Poll ({polls.length})
        </h3>
        <input
          type="text"
          aria-label="Poll question"
          required
          value={pollQ}
          onChange={(e) => setPollQ(e.target.value)}
          placeholder="Poll question *"
          className="w-full nn-input rounded-xl px-3 py-2 font-display text-sm"
        />
        <textarea
          rows={3}
          aria-label="Poll options, 2 to 6, one per line"
          required
          value={pollOpts}
          onChange={(e) => setPollOpts(e.target.value)}
          placeholder="Options (2-6, one per line) *"
          className="w-full nn-input rounded-xl px-3 py-2 font-display text-xs"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-[#C9A24B] text-[#0C1F1E] hover:brightness-95 font-display text-xs font-bold uppercase active:scale-[0.98] transition-all min-h-[40px]"
        >
          Launch Poll
        </button>
      </form>

      {/* Dilemmas & Reply Moderation */}
      <section className="space-y-4">
        <h3 className="font-display text-xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
          Dilemmas &amp; Reply Moderation ({dilemmas.length})
        </h3>
        {dilemmas.map((dil) => (
          <div key={dil.id} className="p-5 rounded-xl nn-glass space-y-3 overflow-hidden min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-display text-xs font-bold uppercase text-[#07524C] dark:text-[#C9A24B]">
                  {dil.status} · {dil.submittedByLabel}
                </span>
                <h4 className="font-display font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  {dil.title}
                </h4>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {dil.status !== 'published' && (
                  <button
                    type="button"
                    onClick={() => handlePublishDilemma(dil)}
                    className="px-3 py-1 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase active:scale-[0.98] transition-all min-h-[36px]"
                  >
                    Publish
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => loadReplies(dil.id)}
                  className="px-3 py-1 rounded-xl border border-[#0C1F1E]/35 dark:border-[#E6EFEC]/30 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B] font-display text-xs font-bold active:scale-[0.98] transition-all min-h-[36px]"
                >
                  Moderate Replies
                </button>
              </div>
            </div>

            {activeDilemmaId === dil.id && (
              <div className="pt-3 border-t border-[#0C1F1E]/18 dark:border-white/10 space-y-2">
                {pendingReplies.length === 0 ? (
                  <p className="text-xs font-display text-[#4E605D] dark:text-[#8FA6A2]">
                    No reader replies in Firestore for this dilemma.
                  </p>
                ) : (
                  pendingReplies.map((rep) => (
                    <div
                      key={rep.id}
                      className="nn-card-solid p-3.5 rounded-xl border border-[#0C1F1E]/15 dark:border-white/10 flex flex-wrap items-center justify-between gap-4 overflow-hidden min-w-0"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                          {rep.authorLabel} ({rep.status})
                        </span>
                        <p className="font-serif-body text-sm text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                          {rep.body}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleModerateReply(dil.id, rep.id, 'approved')}
                          className="px-2.5 py-1 rounded-lg bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold active:scale-[0.98] transition-all"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerateReply(dil.id, rep.id, 'rejected')}
                          className="px-2.5 py-1 rounded-lg bg-[#DC3322] text-[#FFFFFF] font-display text-xs font-bold active:scale-[0.98] transition-all"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
