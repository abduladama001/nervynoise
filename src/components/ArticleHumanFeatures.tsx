import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Disc3,
  FileText,
  Headphones,
  MessageSquare,
  Pause,
  Play,
  Shuffle,
  Volume2,
} from 'lucide-react';
import {
  fetchArticleReactions,
  getLocalReactionVote,
  isSavedOnShelf,
  pickRandomArticle,
  saveLocalQuoteHighlight,
  submitArticleReaction,
  syncSavedSlugToReaderLibrary,
  toggleSavedShelfSlug,
} from '../services/editorialService';
import { useAuth } from '../context/AuthContext';
import {
  sanitizeUrl,
  type Article,
  type ArticleFieldNote,
  type ArticleListeningPairing,
  type ArticleReactionCounts,
  type ArticleReactionKey,
  type ArticleVoiceNote,
} from '../types/editorial';
import { EDITORIAL_EASE, ScrollCard } from './EditorialMotion';

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function parseDurationLabel(label: string): number {
  const parts = label.split(':').map((n) => Number(n));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return 180;
}

// ---------- 1. No-Account Sunday Reading Shelf Toggle ----------
export function SaveForSundayButton({
  slug,
  compact = false,
  className = '',
}: {
  slug: string;
  compact?: boolean;
  className?: string;
}) {
  const { user } = useAuth();
  const [saved, setSaved] = useState<boolean>(() => isSavedOnShelf(slug));

  useEffect(() => {
    setSaved(isSavedOnShelf(slug));
    const onSync = () => setSaved(isSavedOnShelf(slug));
    window.addEventListener('nn-shelf-updated', onSync);
    return () => window.removeEventListener('nn-shelf-updated', onSync);
  }, [slug]);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleSavedShelfSlug(slug);
    setSaved(res.saved);
    if (user?.emailVerified) {
      void syncSavedSlugToReaderLibrary(user.uid, res.slugs);
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={saved}
        aria-label={saved ? 'Remove from Sunday shelf' : 'Save for Sunday reading shelf'}
        title={saved ? 'Saved on Sunday shelf' : 'Save for Sunday'}
        className={`no-print rounded-lg inline-flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider transition-all active:scale-95 min-h-[38px] px-3 py-1.5 border ${
          saved
            ? 'border-[#07524C] text-[#07524C] dark:border-[#C9A24B] dark:text-[#C9A24B] bg-[#07524C]/12 dark:bg-[#C9A24B]/14'
            : 'border-[#0C1F1E]/22 dark:border-[#E6EFEC]/22 bg-[#F6F2EA]/65 dark:bg-[#102826]/60 text-[#4E605D] dark:text-[#8FA6A2] hover:border-[#0C1F1E] dark:hover:border-[#E6EFEC] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC]'
        } ${className}`}
      >
        <Bookmark
          className="w-3.5 h-3.5"
          fill={saved ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
        <span>{saved ? 'Saved' : 'Save'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from Sunday shelf' : 'Save for Sunday reading shelf'}
      className={`no-print rounded-xl inline-flex items-center gap-1.5 px-3 py-1.5 border font-display text-xs font-semibold transition-all active:scale-95 h-[38px] whitespace-nowrap shrink-0 ${
        saved
          ? 'border-[#07524C] bg-[#07524C] text-[#F6F2EA] dark:border-[#C9A24B] dark:bg-[#C9A24B] dark:text-[#0C1F1E] shadow-sm'
          : 'border-[#0C1F1E]/25 dark:border-[#E6EFEC]/22 bg-[#F6F2EA]/70 dark:bg-[#102826]/65 text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B]'
      } ${className}`}
    >
      <Bookmark
        className="w-3.5 h-3.5 shrink-0"
        fill={saved ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      <span>{saved ? 'Saved for Sunday' : 'Save for Sunday'}</span>
    </button>
  );
}

// ---------- 2. Random Dispatch Discovery Action ----------
export function RandomDispatchButton({
  articles,
  excludeSlug,
  variant = 'outline',
  label = 'Random Dispatch',
  className = '',
}: {
  articles: Article[];
  excludeSlug?: string;
  variant?: 'outline' | 'subtle';
  label?: string;
  className?: string;
}) {
  const navigate = useNavigate();

  if (articles.length === 0) return null;

  const handleOpenRandom = () => {
    const picked = pickRandomArticle(articles, excludeSlug);
    if (picked) {
      navigate(`/stories/${picked.slug}`);
    }
  };

  return (
    <button
      type="button"
      onClick={handleOpenRandom}
      className={
        variant === 'subtle'
          ? `no-print inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.12em] editorial-link min-h-[36px] whitespace-nowrap shrink-0 ${className}`
          : `no-print nn-glass nn-card-interactive rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] hover:text-[#07524C] dark:hover:border-[#C9A24B] dark:hover:text-[#C9A24B] active:scale-[0.98] min-h-[36px] whitespace-nowrap shrink-0 ${className}`
      }
    >
      <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

// ---------- 3. Author Voice Note ("Before You Read") ----------
export function VoiceNotePlayer({ voiceNote }: { voiceNote: ArticleVoiceNote }) {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const safeAudioUrl = sanitizeUrl(voiceNote.audioUrl);
  const totalSec = Math.max(5, voiceNote.durationSec || 35);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [voiceNote.transcript, safeAudioUrl]);

  useEffect(() => {
    if (!playing || safeAudioUrl) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= totalSec) {
          setPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playing, safeAudioUrl, totalSec]);

  const stopPlayback = () => {
    setPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  };

  const togglePlay = () => {
    if (playing) {
      stopPlayback();
      return;
    }

    if (safeAudioUrl) {
      try {
        if (!audioRef.current) {
          const el = new Audio(safeAudioUrl);
          el.addEventListener('timeupdate', () => setElapsed(Math.floor(el.currentTime)));
          el.addEventListener('ended', () => {
            setPlaying(false);
            setElapsed(0);
          });
          audioRef.current = el;
        }
        void audioRef.current.play();
        setPlaying(true);
        return;
      } catch {
        // fall through to spoken/simulated playback
      }
    }

    setPlaying(true);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(voiceNote.transcript);
        utter.rate = 0.98;
        utter.onend = () => {
          setPlaying(false);
          setElapsed(0);
        };
        utter.onerror = () => {
          // Keep visual timer running cleanly even if TTS voice unavailable in sandbox
        };
        window.speechSynthesis.speak(utter);
      } catch {
        // Simulated timer continues seamlessly
      }
    }
  };

  const progressPct = Math.min(100, Math.round((elapsed / totalSec) * 100));

  return (
    <ScrollCard>
      <section
        aria-label="Before You Read author voice note"
        className="no-print mb-8 nn-glass rounded-xl p-4 sm:p-5 overflow-hidden min-w-0"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4 min-w-0">
          <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause author voice note' : 'Play author voice note'}
              className="w-11 h-11 rounded-xl shrink-0 flex items-center justify-center bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-95"
            >
              {playing ? (
                <Pause className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-display font-bold uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] break-words">
                <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Before You Read</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#4E605D] dark:text-[#8FA6A2] break-words">
                  Voice Note by {voiceNote.speaker}
                </span>
              </div>
              <p className="mt-1 font-serif-body text-sm text-[#0C1F1E]/90 dark:text-[#E6EFEC]/90 leading-snug break-words">
                {voiceNote.summary}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            <span className="font-mono-tabular text-xs font-semibold text-[#4E605D] dark:text-[#8FA6A2]">
              {formatSeconds(elapsed)} / {formatSeconds(totalSec)}
            </span>
            <button
              type="button"
              aria-expanded={transcriptOpen}
              onClick={() => setTranscriptOpen((prev) => !prev)}
              className="rounded-xl inline-flex items-center gap-1 px-3 py-1.5 border border-[#0C1F1E]/25 dark:border-[#E6EFEC]/22 bg-[#F6F2EA]/75 dark:bg-[#071716]/65 font-display text-[11px] font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] hover:border-[#07524C] dark:hover:border-[#C9A24B] min-h-[34px] transition-colors whitespace-nowrap"
            >
              <span>{transcriptOpen ? 'Hide Note' : 'Read Note'}</span>
              {transcriptOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Voice note playback progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          className="mt-4 h-1 w-full rounded-full bg-[#0C1F1E]/15 dark:bg-[#E6EFEC]/15 overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-[#07524C] dark:bg-[#C9A24B] transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        <AnimatePresence initial={false}>
          {transcriptOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-[#0C1F1E]/15 dark:border-[#E6EFEC]/15 font-serif-body italic text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                “{voiceNote.transcript}”
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </ScrollCard>
  );
}

// ---------- 4. Curated Listening Pairings ----------
export function ListeningPairingBox({ pairing }: { pairing: ArticleListeningPairing }) {
  const [activeTrackIdx, setActiveTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const tracks = pairing.tracks || [];
  const activeTrack = tracks[activeTrackIdx] || tracks[0];
  const activeDurationSec = activeTrack ? parseDurationLabel(activeTrack.duration) : 180;

  useEffect(() => {
    if (!playing || !activeTrack) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= activeDurationSec) {
          if (activeTrackIdx + 1 < tracks.length) {
            setActiveTrackIdx(activeTrackIdx + 1);
            return 0;
          }
          setPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playing, activeTrackIdx, activeTrack, activeDurationSec, tracks.length]);

  if (tracks.length === 0) return null;

  const triggerGentleCue = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch {
      // ignore sandbox audio context limits
    }
  };

  const handleTogglePlay = () => {
    if (!playing) {
      triggerGentleCue();
    }
    setPlaying((p) => !p);
  };

  const handleSelectTrack = (idx: number) => {
    setActiveTrackIdx(idx);
    setElapsed(0);
    setPlaying(true);
    triggerGentleCue();
  };

  return (
    <ScrollCard>
      <section
        aria-label="Curated listening pairing"
        className="no-print mt-10 nn-glass rounded-xl p-4 sm:p-6 overflow-hidden min-w-0"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4 pb-4 border-b border-[#0C1F1E]/15 dark:border-[#E6EFEC]/15 min-w-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] break-words">
              <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Listening Pairing · Desk Soundtrack</span>
            </div>
            <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              {pairing.title}
            </h3>
            <p className="mt-1 font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] break-words">
              {pairing.curatorNote}
            </p>
          </div>

          <button
            type="button"
            onClick={handleTogglePlay}
            className="rounded-xl inline-flex items-center gap-2 px-4 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-95 min-h-[40px] shrink-0 whitespace-nowrap"
          >
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" /> Pause Deck
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" /> Listen Along
              </>
            )}
          </button>
        </div>

        {activeTrack && (
          <div className="py-3 flex items-center justify-between gap-3 font-mono-tabular text-xs text-[#4E605D] dark:text-[#8FA6A2] min-w-0">
            <span className="min-w-0 flex-1 truncate flex items-center gap-2">
              <Disc3 className={`w-3.5 h-3.5 shrink-0 text-[#DC3322] dark:text-[#FF5A45] ${playing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <strong className="text-[#0C1F1E] dark:text-[#E6EFEC] truncate">{activeTrack.title}</strong>
              <span className="truncate">— {activeTrack.artist}</span>
            </span>
            <span className="shrink-0">
              {formatSeconds(elapsed)} / {activeTrack.duration}
            </span>
          </div>
        )}

        <ol className="space-y-1">
          {tracks.map((track, idx) => {
            const isCurrent = idx === activeTrackIdx;
            return (
              <li key={`${track.title}-${idx}`}>
                <button
                  type="button"
                  onClick={() => handleSelectTrack(idx)}
                  className={`w-full rounded-xl py-2.5 sm:py-3 px-2.5 sm:px-3 text-left flex items-start justify-between gap-3 sm:gap-4 transition-colors min-w-0 overflow-hidden ${
                    isCurrent
                      ? 'bg-[#F6F2EA]/85 dark:bg-[#071716]/75 shadow-sm'
                      : 'hover:bg-[#F6F2EA]/50 dark:hover:bg-[#071716]/45'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                      <span className="font-mono-tabular text-xs font-bold text-[#07524C] dark:text-[#C9A24B] shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                        {track.title}
                      </span>
                      <span className="font-display text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                        {track.artist}
                      </span>
                    </div>
                    {track.note && (
                      <p className="mt-1 pl-5 sm:pl-6 font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                        {track.note}
                      </p>
                    )}
                  </div>
                  <span className="font-mono-tabular text-xs text-[#4E605D] dark:text-[#8FA6A2] shrink-0">
                    {track.duration}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </ScrollCard>
  );
}

// ---------- 5. "Behind the Desk" Field Notes (Solid Card for Dense Reading) ----------
export function BehindTheDeskNotes({ notes }: { notes: ArticleFieldNote[] }) {
  const [open, setOpen] = useState(true);

  if (!notes || notes.length === 0) return null;

  return (
    <ScrollCard>
      <section
        aria-label="Behind the Desk field notes"
        className="mt-10 nn-card-solid rounded-xl p-4 sm:p-6 overflow-hidden min-w-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 min-w-0">
          <div className="min-w-0 flex-1 flex items-center gap-2 font-display text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B] break-words">
            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">
              Behind the Desk · Reporting & Margin Notes ({notes.length})
            </span>
          </div>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((p) => !p)}
            className="no-print rounded-lg px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-[#4E605D] dark:text-[#8FA6A2] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC] hover:bg-[#E4ECE9]/70 dark:hover:bg-[#071716]/55 inline-flex items-center gap-1 min-h-[32px] transition-colors shrink-0 whitespace-nowrap"
          >
            {open ? 'Collapse' : 'Expand'}
            {open ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.dl
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="mt-4 divide-y divide-[#0C1F1E]/12 dark:divide-[#E6EFEC]/12 overflow-hidden"
            >
              {notes.map((fn) => (
                <div key={fn.id} className="py-3 first:pt-1 last:pb-0 min-w-0">
                  <dt className="font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    {fn.label}
                  </dt>
                  <dd className="mt-1 font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
                    {fn.note}
                  </dd>
                </div>
              ))}
            </motion.dl>
          )}
        </AnimatePresence>
      </section>
    </ScrollCard>
  );
}

// ---------- 6. "Did This Land?" Editorial Reactions ----------
const REACTION_OPTIONS: Array<{
  key: ArticleReactionKey;
  label: string;
  hint: string;
}> = [
  { key: 'convinced', label: 'Convinced me', hint: 'The argument held up cleanly.' },
  { key: 'other_side', label: 'Want the other side', hint: 'Needs a counter-argument or reply.' },
  { key: 'hit_close', label: 'Hit too close', hint: 'Recognised this immediately.' },
];

export function DidThisLandReactions({
  slug,
  title,
}: {
  slug: string;
  title: string;
}) {
  const [counts, setCounts] = useState<ArticleReactionCounts>({
    slug,
    convinced: 0,
    other_side: 0,
    hit_close: 0,
  });
  const [selected, setSelected] = useState<ArticleReactionKey | null>(() =>
    getLocalReactionVote(slug)
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelected(getLocalReactionVote(slug));
    let active = true;
    void fetchArticleReactions(slug).then((data) => {
      if (active) setCounts(data);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const total = counts.convinced + counts.other_side + counts.hit_close;

  const handleReact = async (key: ArticleReactionKey) => {
    if (selected || submitting) return;
    setSubmitting(true);
    try {
      const updated = await submitArticleReaction(slug, key);
      setCounts(updated);
      setSelected(key);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollCard>
      <section
        aria-label="Reader reaction to this essay"
        className="no-print mt-10 p-4 sm:p-6 nn-glass rounded-xl overflow-hidden min-w-0"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Reader Resonance
            </span>
            <h3 className="mt-1 font-display text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
              Did this essay land?
            </h3>
          </div>
          <span className="font-mono-tabular text-xs text-[#4E605D] dark:text-[#8FA6A2] shrink-0">
            {total} {total === 1 ? 'reader signal' : 'reader signals'}
          </span>
        </div>

        <div
          role="group"
          aria-label={`Reactions for ${title}`}
          className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {REACTION_OPTIONS.map((opt) => {
            const count = counts[opt.key];
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            const isChosen = selected === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={isChosen}
                disabled={Boolean(selected) || submitting}
                onClick={() => handleReact(opt.key)}
                className={`relative overflow-hidden text-left rounded-xl border px-3.5 sm:px-4 py-3 transition-all duration-150 min-h-[54px] min-w-0 ${
                  isChosen
                    ? 'border-[#07524C] dark:border-[#C9A24B] bg-[#F6F2EA]/90 dark:bg-[#071716]/85 shadow-sm'
                    : 'border-[#0C1F1E]/24 dark:border-[#E6EFEC]/22 bg-[#F6F2EA]/75 dark:bg-[#071716]/65 hover:border-[#07524C] dark:hover:border-[#C9A24B]'
                }`}
              >
                {selected && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: pct / 100 }}
                    transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                    style={{ originX: 0 }}
                    className="absolute inset-0 rounded-xl bg-[#C9A24B]/50 dark:bg-[#C9A24B]/30"
                  />
                )}
                <div className="relative flex items-center justify-between gap-2 min-w-0">
                  <span className="min-w-0 flex-1 font-display text-xs font-bold text-[#0C1F1E] dark:text-[#E6EFEC] flex items-center gap-1.5 break-words">
                    {isChosen && (
                      <Check
                        className="w-3.5 h-3.5 text-[#07524C] dark:text-[#C9A24B] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span className="min-w-0 break-words">{opt.label}</span>
                  </span>
                  {selected && (
                    <span className="rounded-md px-1.5 py-0.5 bg-[#C9A24B] text-[#0C1F1E] font-mono-tabular text-[11px] font-bold shrink-0">
                      {pct}%
                    </span>
                  )}
                </div>
                <p className="relative mt-0.5 font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
                  {opt.hint}
                </p>
              </button>
            );
          })}
        </div>

        {selected === 'other_side' && (
          <div className="mt-4 pt-3 border-t border-[#0C1F1E]/15 dark:border-[#E6EFEC]/15 flex flex-wrap items-center justify-between gap-3">
            <p className="font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2] break-words">
              Think an angle is missing? Send a reasoned counter-argument straight to our editors.
            </p>
            <Link
              to={`/submit?tab=mailroom&story=${encodeURIComponent(slug)}`}
              className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider editorial-link whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              Write to The Mailroom →
            </Link>
          </div>
        )}
      </section>
    </ScrollCard>
  );
}

// ---------- 7. Text-Selection Highlight & Quote Marginalia Bar ----------
export function SelectionQuoteToolbar({
  containerRef,
  slug,
  title,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
  slug: string;
  title: string;
}) {
  const [selectionText, setSelectionText] = useState('');
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const [feedback, setFeedback] = useState('');

  const clearSelectionState = () => {
    setSelectionText('');
    setCoords(null);
  };

  useEffect(() => {
    const checkSelection = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        clearSelectionState();
        return;
      }
      const text = sel.toString().trim().replace(/\s+/g, ' ');
      if (text.length < 18 || text.length > 420) {
        clearSelectionState();
        return;
      }
      const container = containerRef.current;
      if (!container || !sel.anchorNode || !container.contains(sel.anchorNode)) {
        clearSelectionState();
        return;
      }
      try {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        setSelectionText(text);
        setCoords({
          top: Math.max(64, rect.top - 48),
          left: Math.min(window.innerWidth - 260, Math.max(16, rect.left)),
        });
      } catch {
        clearSelectionState();
      }
    };

    document.addEventListener('mouseup', checkSelection);
    document.addEventListener('keyup', checkSelection);
    return () => {
      document.removeEventListener('mouseup', checkSelection);
      document.removeEventListener('keyup', checkSelection);
    };
  }, [containerRef]);

  const handleSaveQuote = () => {
    if (!selectionText) return;
    saveLocalQuoteHighlight({ slug, title, quote: selectionText });
    setFeedback('Saved to Marginalia');
    window.setTimeout(() => {
      setFeedback('');
      clearSelectionState();
    }, 1200);
  };

  const handleCopyQuote = async () => {
    if (!selectionText) return;
    try {
      await navigator.clipboard.writeText(`“${selectionText}” — ${title} (Nervy Noise)`);
      setFeedback('Copied');
      window.setTimeout(() => {
        setFeedback('');
        clearSelectionState();
      }, 1200);
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {selectionText && coords && (
        <motion.div
          key="selection-quote-toolbar"
          role="toolbar"
          aria-label="Selected passage tools"
          initial={{ opacity: 0, y: 6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.96 }}
          transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
          style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
          className="no-print fixed z-40 nn-glass-petrol rounded-full flex items-center gap-1 text-[#F6F2EA] px-3 py-1.5 shadow-xl"
        >
          {feedback ? (
            <span className="px-2 py-1 font-display text-[11px] font-bold uppercase tracking-wider">
              {feedback}
            </span>
          ) : (
            <>
              <button
                type="button"
                onClick={handleSaveQuote}
                className="rounded-full inline-flex items-center gap-1 px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider hover:text-[#C9A24B] transition-colors"
              >
                <Bookmark className="w-3 h-3" aria-hidden="true" />
                Save Line
              </button>
              <span className="opacity-40" aria-hidden="true">
                |
              </span>
              <button
                type="button"
                onClick={handleCopyQuote}
                className="rounded-full inline-flex items-center gap-1 px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider hover:text-[#C9A24B] transition-colors"
              >
                <Copy className="w-3 h-3" aria-hidden="true" />
                Copy
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
