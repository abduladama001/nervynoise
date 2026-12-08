import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_SETTINGS,
  DEMO_ARTICLE_BODIES,
  DEMO_ARTICLES,
  DEMO_CONTRIBUTORS,
  DEMO_DEPARTMENTS,
  DEMO_DILEMMAS,
  DEMO_DILEMMA_REPLIES,
  DEMO_IMAGES,
  DEMO_ISSUES,
  DEMO_MAILROOM_LETTERS,
  DEMO_POLLS,
  DEMO_RANKINGS,
  DEMO_REVIEWS,
} from '../data/demoSeedData';
import { db, getAuthLazy, getStorageLazy, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  type Article,
  type ArticleBodyRecord,
  type ArticleReactionCounts,
  type ArticleReactionKey,
  type ArticleStatus,
  clampString,
  type Contributor,
  type Department,
  type Dilemma,
  type DilemmaReply,
  type EditorialActivityEvent,
  type EditorialTask,
  type EditorReviewStatus,
  estimateReadingTime,
  FIELD_LIMITS,
  type Issue,
  type LocalDemoSubmission,
  type LocalNewsletterSubscriber,
  type MailroomLetter,
  type MediaAsset,
  type MembershipSource,
  type MembershipStatus,
  type MembershipTier,
  type NewsletterCadence,
  type NewsletterSubscriber,
  type PaymentPlanSpec,
  type Poll,
  type PublicationSettings,
  type Ranking,
  type ReaderLibrary,
  type ReaderMembership,
  type ReadingProgressMapEntry,
  type Review,
  sanitizeUrl,
  slugify,
  type Submission,
  type SubmissionType,
  type UserAccount,
  type UserRole,
} from '../types/editorial';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// ---------- PUBLIC READS (Firestore with graceful demo fallback when empty) ----------

export async function fetchDepartments(): Promise<Department[]> {
  try {
    const snap = await getDocs(collection(db, 'departments'));
    if (snap.empty) {
      return [...DEMO_DEPARTMENTS].sort((a, b) => a.order - b.order);
    }
    const items = snap.docs.map((d) => d.data() as Department);
    return items.sort((a, b) => a.order - b.order);
  } catch (err) {
    // Public fallback if rules/network momentarily unavailable
    console.warn('Using demonstration departments:', err);
    return [...DEMO_DEPARTMENTS].sort((a, b) => a.order - b.order);
  }
}

export async function fetchPublishedArticles(): Promise<Article[]> {
  try {
    const q = query(collection(db, 'articles'), where('status', '==', 'published'));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEMO_ARTICLES;
    }
    return snap.docs
      .map((d) => ({ ...(d.data() as Article), id: d.id }))
      .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  } catch (err) {
    console.warn('Using demonstration articles:', err);
    return DEMO_ARTICLES;
  }
}

export async function fetchAllArticlesForStaff(uid?: string, isEditor?: boolean): Promise<Article[]> {
  try {
    const q = isEditor
      ? query(collection(db, 'articles'))
      : query(collection(db, 'articles'), where('authorUid', '==', uid || ''));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Article), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'articles');
  }
}

export async function fetchPublishedIssues(): Promise<Issue[]> {
  try {
    const q = query(collection(db, 'issues'), where('status', '==', 'published'));
    const snap = await getDocs(q);
    if (snap.empty) return DEMO_ISSUES;
    return snap.docs
      .map((d) => ({ ...(d.data() as Issue), id: d.id }))
      .sort((a, b) => b.number - a.number);
  } catch (err) {
    console.warn('Using demonstration issues:', err);
    return DEMO_ISSUES;
  }
}

export async function fetchAllIssuesForStaff(): Promise<Issue[]> {
  try {
    const snap = await getDocs(collection(db, 'issues'));
    return snap.docs
      .map((d) => ({ ...(d.data() as Issue), id: d.id }))
      .sort((a, b) => b.number - a.number);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'issues');
  }
}

export async function fetchContributors(): Promise<Contributor[]> {
  try {
    const snap = await getDocs(collection(db, 'contributors'));
    if (snap.empty) return DEMO_CONTRIBUTORS;
    return snap.docs.map((d) => d.data() as Contributor);
  } catch (err) {
    console.warn('Using demonstration contributors:', err);
    return DEMO_CONTRIBUTORS;
  }
}

export async function fetchPublishedReviews(): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), where('status', '==', 'published'));
    const snap = await getDocs(q);
    if (snap.empty) return DEMO_REVIEWS;
    return snap.docs
      .map((d) => ({ ...(d.data() as Review), id: d.id }))
      .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  } catch (err) {
    console.warn('Using demonstration reviews:', err);
    return DEMO_REVIEWS;
  }
}

export async function fetchAllReviewsForStaff(): Promise<Review[]> {
  try {
    const snap = await getDocs(collection(db, 'reviews'));
    return snap.docs.map((d) => ({ ...(d.data() as Review), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function fetchPublishedRankings(): Promise<Ranking[]> {
  try {
    const q = query(collection(db, 'rankings'), where('status', '==', 'published'));
    const snap = await getDocs(q);
    if (snap.empty) return DEMO_RANKINGS;
    return snap.docs.map((d) => ({ ...(d.data() as Ranking), id: d.id }));
  } catch (err) {
    console.warn('Using demonstration rankings:', err);
    return DEMO_RANKINGS;
  }
}

export async function fetchAllRankingsForStaff(): Promise<Ranking[]> {
  try {
    const snap = await getDocs(collection(db, 'rankings'));
    return snap.docs.map((d) => ({ ...(d.data() as Ranking), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'rankings');
  }
}

export async function fetchPublishedDilemmas(): Promise<Dilemma[]> {
  try {
    const q = query(collection(db, 'dilemmas'), where('status', '==', 'published'));
    const snap = await getDocs(q);
    if (snap.empty) return DEMO_DILEMMAS;
    return snap.docs.map((d) => ({ ...(d.data() as Dilemma), id: d.id }));
  } catch (err) {
    console.warn('Using demonstration dilemmas:', err);
    return DEMO_DILEMMAS;
  }
}

export async function fetchAllDilemmasForStaff(): Promise<Dilemma[]> {
  try {
    const snap = await getDocs(collection(db, 'dilemmas'));
    return snap.docs.map((d) => ({ ...(d.data() as Dilemma), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'dilemmas');
  }
}

export async function fetchDilemmaReplies(dilemmaId: string, includePending = false): Promise<DilemmaReply[]> {
  try {
    const q = includePending
      ? query(collection(db, 'dilemmas', dilemmaId, 'replies'))
      : query(collection(db, 'dilemmas', dilemmaId, 'replies'), where('status', '==', 'approved'));
    const snap = await getDocs(q);
    if (snap.empty && !includePending && dilemmaId === 'demo-dilemma-01') {
      return DEMO_DILEMMA_REPLIES;
    }
    return snap.docs.map((d) => ({ ...(d.data() as DilemmaReply), id: d.id }));
  } catch (err) {
    if (includePending) {
      handleFirestoreError(err, OperationType.LIST, `dilemmas/${dilemmaId}/replies`);
    }
    return dilemmaId === 'demo-dilemma-01' ? DEMO_DILEMMA_REPLIES : [];
  }
}

export async function fetchPolls(): Promise<Poll[]> {
  try {
    const snap = await getDocs(collection(db, 'polls'));
    if (snap.empty) return DEMO_POLLS;
    return snap.docs.map((d) => ({ ...(d.data() as Poll), id: d.id }));
  } catch (err) {
    console.warn('Using demonstration polls:', err);
    return DEMO_POLLS;
  }
}

export async function fetchPublicationSettings(): Promise<PublicationSettings> {
  try {
    const refDoc = doc(db, 'settings', 'publication');
    const snap = await getDoc(refDoc);
    if (!snap.exists()) return DEFAULT_SETTINGS;
    return snap.data() as PublicationSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// ---------- READER INTERACTIONS (Validated + Moderated) ----------

export async function submitReaderForm(payload: {
  type: SubmissionType;
  name: string;
  email?: string;
  anonymous: boolean;
  location?: string;
  departmentSlug?: string;
  format?: string;
  letterCategory?: MailroomLetter['category'];
  referencedStorySlug?: string;
  referencedStoryTitle?: string;
  subject: string;
  body: string;
  portfolioUrl?: string;
  consentAccepted: boolean;
  honeypot?: string;
}): Promise<LocalDemoSubmission> {
  // 1. Server-side rate limit + honeypot check when reachable
  try {
    const res = await fetch('/api/submissions/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const check = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !check.ok) {
      throw new Error(check.error || 'Submission validation failed.');
    }
  } catch (err) {
    // Re-throw explicit validation/rate-limit errors; allow offline demo fallback
    if (err instanceof Error && !/fetch|network|failed to fetch/i.test(err.message)) {
      throw err;
    }
  }

  // 2. Always store locally in demo browser storage with try/catch
  const localRecord = saveLocalDemoSubmission({
    type: payload.type,
    name: payload.anonymous ? 'Anonymous Reader' : clampString(payload.name, 120) || 'Reader',
    location: payload.location ? clampString(payload.location, 120) : undefined,
    anonymous: Boolean(payload.anonymous),
    departmentSlug: payload.departmentSlug,
    format: payload.format,
    subject: clampString(payload.subject, 220),
    body: clampString(payload.body, FIELD_LIMITS.submissionBodyMax),
    portfolioUrl: payload.portfolioUrl ? sanitizeUrl(payload.portfolioUrl) : undefined,
  });

  if (payload.type === 'mailroom') {
    saveLocalMailroomLetter({
      authorLabel: localRecord.name,
      location: localRecord.location,
      anonymous: localRecord.anonymous,
      category: payload.letterCategory || 'Essay Response',
      referencedStorySlug: payload.referencedStorySlug,
      referencedStoryTitle: payload.referencedStoryTitle,
      subject: localRecord.subject,
      body: localRecord.body,
    });
  }

  // 3. Best-effort persist into private Firestore moderation queue (status strictly 'pending')
  const id = makeId('sub');
  const docPayload: Record<string, unknown> = {
    type: payload.type,
    name: localRecord.name,
    anonymous: Boolean(payload.anonymous),
    subject: localRecord.subject,
    body: localRecord.body,
    consentAccepted: true,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (payload.email && payload.email.trim()) {
    docPayload.email = clampString(payload.email, FIELD_LIMITS.emailMax);
  }
  if (localRecord.location) {
    docPayload.location = localRecord.location;
  }
  if (localRecord.portfolioUrl) {
    docPayload.portfolioUrl = localRecord.portfolioUrl;
  }

  try {
    await setDoc(doc(db, 'submissions', id), docPayload);
  } catch (err) {
    console.warn('Submission stored in local demo queue (Firestore fallback):', err);
  }

  return localRecord;
}

export async function submitDilemmaReply(
  dilemmaId: string,
  authorLabel: string,
  body: string
): Promise<void> {
  const id = makeId('rep');
  try {
    await setDoc(doc(db, 'dilemmas', dilemmaId, 'replies', id), {
      dilemmaId,
      authorLabel: clampString(authorLabel, 100) || 'Anonymous Reader',
      body: clampString(body, FIELD_LIMITS.replyBodyMax),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `dilemmas/${dilemmaId}/replies/${id}`);
  }
}

export const NEWSLETTER_UPDATED_EVENT = 'nn-newsletter-updated';
export const READING_PROGRESS_EVENT = 'nn-progress-updated';

export async function subscribeNewsletter(payload: {
  email: string;
  name?: string;
  consentAccepted: boolean;
  honeypot?: string;
  cadence?: NewsletterCadence;
  uid?: string;
}): Promise<{
  provider: 'editorial-desk' | 'webhook' | 'mock-local';
  externalSynced: boolean;
  firestoreSaved: boolean;
  subscriber: LocalNewsletterSubscriber;
}> {
  if (payload.honeypot && payload.honeypot.trim().length > 0) {
    throw new Error('Automated submission rejected.');
  }

  const normalizedEmail = clampString(payload.email.toLowerCase(), FIELD_LIMITS.emailMax);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid email address.');
  }
  if (!payload.consentAccepted) {
    throw new Error('Please tick the editorial dispatch consent checkbox.');
  }

  const cadence: NewsletterCadence = payload.cadence || 'sunday_dispatch';
  const cleanName = payload.name?.trim() ? clampString(payload.name, 120) : undefined;

  let externalSynced = false;
  try {
    const res = await fetch('/api/newsletter/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: normalizedEmail,
        name: cleanName,
        consentAccepted: true,
        honeypot: payload.honeypot,
        cadence,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok: boolean; externalSynced?: boolean };
      externalSynced = Boolean(data.ok && data.externalSynced);
    } else if (res.status === 400 || res.status === 429) {
      const errData = (await res.json().catch(() => null)) as { error?: string } | null;
      if (errData?.error) {
        throw new Error(errData.error);
      }
    }
  } catch (err) {
    if (err instanceof Error && !err.message.includes('fetch') && !err.message.includes('Failed')) {
      throw err;
    }
    // Network unavailable: proceed cleanly with Firestore & browser cache
  }

  let firestoreSaved = false;
  try {
    const auth = await getAuthLazy();
    const currentUser = auth.currentUser;
    const activeUid =
      payload.uid && currentUser?.uid === payload.uid ? payload.uid : currentUser?.uid;
    const isVerified = Boolean(currentUser?.emailVerified);
    const deterministicId = activeUid ? `sub-${activeUid}` : makeId('news');

    const baseRecord: Record<string, unknown> = {
      email: normalizedEmail,
      consentAccepted: true,
      status: 'active',
      cadence,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanName) baseRecord.name = cleanName;
    if (activeUid) baseRecord.uid = activeUid;

    if (activeUid) {
      const refDoc = doc(db, 'newsletter_subscribers', deterministicId);
      const existingSnap = await getDoc(refDoc);
      if (existingSnap.exists()) {
        const existingEmail = String(existingSnap.data()?.email || '').toLowerCase();
        if (existingEmail === normalizedEmail && isVerified) {
          const updatePayload: Record<string, unknown> = {
            status: 'active',
            cadence,
            updatedAt: serverTimestamp(),
          };
          if (cleanName) updatePayload.name = cleanName;
          await updateDoc(refDoc, updatePayload);
          firestoreSaved = true;
        } else {
          // Different email or unverified session: store as an independent subscription doc
          const extraId = makeId('news');
          await setDoc(doc(db, 'newsletter_subscribers', extraId), baseRecord);
          firestoreSaved = true;
        }
      } else {
        await setDoc(refDoc, baseRecord);
        firestoreSaved = true;
      }

      if (isVerified) {
        try {
          const existingLib = await fetchReaderLibrary(activeUid);
          await saveReaderLibrary(activeUid, {
            savedSlugs: existingLib?.savedSlugs ?? getSavedShelfSlugs(),
            readingProgress: existingLib?.readingProgress ?? getAllSavedReadingProgress(),
            newsletterCadence: cadence,
            newsletterOptIn: true,
          });
        } catch {
          // Non-blocking reader library preference sync
        }
      }
    } else {
      await setDoc(doc(db, 'newsletter_subscribers', deterministicId), baseRecord);
      firestoreSaved = true;
    }
  } catch (err) {
    console.warn('Firestore newsletter subscription fallback:', err);
  }

  const provider: LocalNewsletterSubscriber['provider'] = externalSynced
    ? 'webhook'
    : firestoreSaved
      ? 'editorial-desk'
      : 'mock-local';

  const subscriber: LocalNewsletterSubscriber = {
    id: makeId('disp'),
    email: normalizedEmail,
    name: cleanName,
    cadence,
    provider,
    firestoreSaved,
    createdAt: new Date().toISOString(),
    isDemo: false,
  };

  try {
    const existing = getLocalDispatchSubscribers().filter((s) => s.email !== normalizedEmail);
    const next = [subscriber, ...existing].slice(0, 50);
    window.localStorage.setItem(LOCAL_DISPATCH_SUBSCRIBERS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(NEWSLETTER_UPDATED_EVENT, { detail: subscriber }));
  } catch {
    // ignore storage quota/privacy mode failures
  }

  return {
    provider,
    externalSynced,
    firestoreSaved,
    subscriber,
  };
}

export async function voteOnPoll(poll: Poll, optionId: string): Promise<Poll> {
  const updatedOptions = poll.options.map((opt) =>
    opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt
  );
  const updatedPoll: Poll = { ...poll, options: updatedOptions };

  // Persist locally in browser storage with try/catch
  try {
    window.localStorage.setItem(`${LOCAL_POLL_CHOICE_PREFIX}${poll.id}`, optionId);
    const raw = window.localStorage.getItem(LOCAL_POLL_TALLIES_KEY);
    const tallies = raw ? (JSON.parse(raw) as Record<string, Record<string, number>>) : {};
    const nextPollMap: Record<string, number> = {};
    updatedOptions.forEach((opt) => {
      nextPollMap[opt.id] = opt.votes;
    });
    tallies[poll.id] = nextPollMap;
    window.localStorage.setItem(LOCAL_POLL_TALLIES_KEY, JSON.stringify(tallies));
  } catch {
    // ignore localStorage failures cleanly
  }

  // If this poll exists in Firestore, persist the vote; otherwise keep local demo tally
  try {
    const pollRef = doc(db, 'polls', poll.id);
    const snap = await getDoc(pollRef);
    if (snap.exists()) {
      const voteId = makeId('vote');
      await setDoc(doc(db, 'poll_votes', voteId), {
        pollId: poll.id,
        optionId: clampString(optionId, 64),
        createdAt: serverTimestamp(),
      });
      await updateDoc(pollRef, {
        options: updatedOptions,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn('Poll vote local fallback:', err);
  }

  return updatedPoll;
}

// ---------- STAFF / ADMIN MUTATIONS ----------

export async function fetchArticleMemberBody(articleId: string): Promise<string | null> {
  if (!articleId) return null;
  try {
    const snap = await getDoc(doc(db, 'article_bodies', articleId));
    if (!snap.exists()) return null;
    const data = snap.data() as ArticleBodyRecord;
    return data.fullBody || null;
  } catch {
    return null;
  }
}

export async function saveArticleMemberBody(
  articleId: string,
  slug: string,
  fullBody: string
): Promise<void> {
  const cleanBody = clampString(fullBody, FIELD_LIMITS.bodyMax);
  if (cleanBody.length < 20) {
    throw new Error('Member-only full story body must be at least 20 characters.');
  }
  const cleanSlug = slugify(slug) || articleId;
  const bodyRef = doc(db, 'article_bodies', articleId);
  try {
    const existing = await getDoc(bodyRef);
    if (existing.exists()) {
      await updateDoc(bodyRef, {
        slug: cleanSlug,
        fullBody: cleanBody,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(bodyRef, {
        articleId,
        slug: cleanSlug,
        fullBody: cleanBody,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `article_bodies/${articleId}`);
  }
}

export async function saveArticle(
  article: Omit<Article, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; fullBody?: string },
  isNew: boolean
): Promise<string> {
  const id = article.id && /^[a-zA-Z0-9_-]+$/.test(article.id) ? article.id : makeId('art');
  const cleanSlug = slugify(article.slug || article.title) || id;
  const readingTime =
    article.readingTimeMinutes || estimateReadingTime(article.fullBody || article.body);

  const payload: Record<string, unknown> = {
    slug: cleanSlug,
    title: clampString(article.title, FIELD_LIMITS.titleMax),
    deck: clampString(article.deck, FIELD_LIMITS.deckMax),
    departmentSlug: clampString(article.departmentSlug, 80),
    authorSlug: clampString(article.authorSlug, 100),
    authorName: clampString(article.authorName, 120),
    authorUid: clampString(article.authorUid, 128),
    status: article.status,
    featured: Boolean(article.featured),
    body: clampString(article.body, FIELD_LIMITS.bodyMax),
    readingTimeMinutes: readingTime,
    accessTier: article.accessTier === 'members' ? 'members' : 'free',
    isFiction: Boolean(article.isFiction),
    isDemo: Boolean(article.isDemo),
    updatedAt: serverTimestamp(),
  };

  if (article.franchise) payload.franchise = clampString(article.franchise, 80);
  if (typeof article.issueNumber === 'number') payload.issueNumber = article.issueNumber;
  if (article.heroImage) payload.heroImage = sanitizeUrl(article.heroImage);
  if (article.imageCredit) payload.imageCredit = clampString(article.imageCredit, 200);
  if (article.imageAlt) payload.imageAlt = clampString(article.imageAlt, 300);
  if (article.correctionNote) payload.correctionNote = clampString(article.correctionNote, 800);
  if (article.seoTitle) payload.seoTitle = clampString(article.seoTitle, 120);
  if (article.seoDescription) payload.seoDescription = clampString(article.seoDescription, 240);
  if (article.publishedAt) payload.publishedAt = clampString(article.publishedAt, 64);
  if (article.scheduledFor) payload.scheduledFor = clampString(article.scheduledFor, 64);
  if (article.tags?.length) payload.tags = article.tags.slice(0, FIELD_LIMITS.tagsMax);
  if (article.moods?.length) payload.moods = article.moods.slice(0, 5);
  if (article.city) payload.city = clampString(article.city, 80);
  if (article.voiceNote && article.voiceNote.transcript?.trim()) {
    const cleanAudioUrl = sanitizeUrl(article.voiceNote.audioUrl);
    const vn: Record<string, unknown> = {
      speaker: clampString(article.voiceNote.speaker || article.authorName, 120),
      durationSec: Math.max(5, Math.min(1800, Number(article.voiceNote.durationSec) || 35)),
      summary: clampString(article.voiceNote.summary || 'Author voice introduction', 400),
      transcript: clampString(article.voiceNote.transcript, 4000),
    };
    if (cleanAudioUrl) vn.audioUrl = cleanAudioUrl;
    payload.voiceNote = vn;
  }
  if (article.fieldNotes?.length) {
    payload.fieldNotes = article.fieldNotes.slice(0, 8).map((fn, idx) => ({
      id: clampString(fn.id || `fn-${idx + 1}`, 64),
      label: clampString(fn.label, 140),
      note: clampString(fn.note, 800),
    }));
  }
  if (article.listeningPairing && article.listeningPairing.tracks?.length) {
    payload.listeningPairing = {
      title: clampString(article.listeningPairing.title, 160),
      curatorNote: clampString(article.listeningPairing.curatorNote, 500),
      tracks: article.listeningPairing.tracks.slice(0, 12).map((t) => ({
        title: clampString(t.title, 140),
        artist: clampString(t.artist, 120),
        duration: clampString(t.duration, 24),
        ...(t.note ? { note: clampString(t.note, 260) } : {}),
      })),
    };
  }
  if (article.editorChecklist) {
    payload.editorChecklist = {
      factChecked: Boolean(article.editorChecklist.factChecked),
      copyEdited: Boolean(article.editorChecklist.copyEdited),
      rightsCleared: Boolean(article.editorChecklist.rightsCleared),
    };
  }
  if (article.pullQuotes?.length) payload.pullQuotes = article.pullQuotes.slice(0, FIELD_LIMITS.pullQuotesMax);
  if (article.references?.length) payload.references = article.references.slice(0, FIELD_LIMITS.referencesMax);

  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'articles', id), payload);
    } else {
      await updateDoc(doc(db, 'articles', id), payload);
    }

    if (article.accessTier === 'members' && article.fullBody && article.fullBody.trim().length >= 20) {
      await saveArticleMemberBody(id, cleanSlug, article.fullBody);
    }

    void logEditorialActivity({
      action: isNew ? 'Created article' : 'Updated article',
      targetType: 'article',
      targetId: id,
      targetTitle: String(payload.title || cleanSlug),
      details: `Status: ${article.status}${article.accessTier === 'members' ? ' · Members Only' : ''}`,
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `articles/${id}`);
  }
}

export async function updateArticleStatus(id: string, status: ArticleStatus): Promise<void> {
  try {
    const update: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (status === 'published') {
      update.publishedAt = new Date().toISOString().slice(0, 10);
    }
    await updateDoc(doc(db, 'articles', id), update);
    void logEditorialActivity({
      action: `Moved story to ${status.replace(/_/g, ' ')}`,
      targetType: 'article',
      targetId: id,
      targetTitle: id,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `articles/${id}`);
  }
}

export async function deleteArticle(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'articles', id));
    void logEditorialActivity({
      action: 'Deleted article',
      targetType: 'article',
      targetId: id,
      targetTitle: id,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `articles/${id}`);
  }
}

export async function saveIssue(
  issue: Omit<Issue, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  isNew: boolean
): Promise<string> {
  const id = issue.id && /^[a-zA-Z0-9_-]+$/.test(issue.id) ? issue.id : `issue-${String(issue.number).padStart(2, '0')}`;
  const payload: Record<string, unknown> = {
    number: Number(issue.number),
    title: clampString(issue.title, 160),
    theme: clampString(issue.theme, 180),
    description: clampString(issue.description, 2000),
    coverImage: sanitizeUrl(issue.coverImage) || DEMO_IMAGES.issueCoverOne,
    status: issue.status,
    isInaugural: Boolean(issue.isInaugural),
    isDemo: Boolean(issue.isDemo),
    updatedAt: serverTimestamp(),
  };

  if (issue.subtitle) payload.subtitle = clampString(issue.subtitle, 280);
  if (issue.editorsNote) payload.editorsNote = clampString(issue.editorsNote, 6000);
  if (issue.pdfUrl) payload.pdfUrl = sanitizeUrl(issue.pdfUrl);
  if (issue.pdfFileName) payload.pdfFileName = clampString(issue.pdfFileName, 200);
  if (issue.publishedAt) payload.publishedAt = clampString(issue.publishedAt, 64);
  if (issue.tableOfContents?.length) payload.tableOfContents = issue.tableOfContents.slice(0, 30);

  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'issues', id), payload);
    } else {
      await updateDoc(doc(db, 'issues', id), payload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `issues/${id}`);
  }
}

export async function saveDepartment(dept: Department): Promise<void> {
  const slug = slugify(dept.slug || dept.name);
  const payload: Record<string, unknown> = {
    slug,
    name: clampString(dept.name, 80),
    tagline: clampString(dept.tagline, 200),
    description: clampString(dept.description, 1200),
    accentColor: clampString(dept.accentColor || '#DC3322', 20),
    order: Number(dept.order) || 1,
    updatedAt: serverTimestamp(),
  };
  if (dept.franchise) payload.franchise = clampString(dept.franchise, 80);
  if (dept.coverImage) payload.coverImage = sanitizeUrl(dept.coverImage);

  try {
    await setDoc(doc(db, 'departments', slug), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `departments/${slug}`);
  }
}

export async function saveContributor(contributor: Contributor, isNew: boolean): Promise<void> {
  const slug = slugify(contributor.slug || contributor.name);
  const payload: Record<string, unknown> = {
    slug,
    name: clampString(contributor.name, 120),
    roleTitle: clampString(contributor.roleTitle, 120),
    bio: clampString(contributor.bio, 1500),
    isSpotlight: Boolean(contributor.isSpotlight),
    isDemo: Boolean(contributor.isDemo),
    updatedAt: serverTimestamp(),
  };
  if (contributor.location) payload.location = clampString(contributor.location, 100);
  if (contributor.avatarUrl) payload.avatarUrl = sanitizeUrl(contributor.avatarUrl);
  if (contributor.socialHandle) payload.socialHandle = clampString(contributor.socialHandle, 100);
  if (contributor.uid) payload.uid = clampString(contributor.uid, 128);

  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'contributors', slug), payload);
    } else {
      await updateDoc(doc(db, 'contributors', slug), payload);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `contributors/${slug}`);
  }
}

export async function saveReview(
  review: Omit<Review, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  isNew: boolean
): Promise<string> {
  const id = review.id && /^[a-zA-Z0-9_-]+$/.test(review.id) ? review.id : makeId('rev');
  const payload: Record<string, unknown> = {
    slug: slugify(review.slug || review.title) || id,
    title: clampString(review.title, 180),
    subjectType: review.subjectType,
    creator: clampString(review.creator, 140),
    verdictSummary: clampString(review.verdictSummary, 450),
    score: Math.max(0, Math.min(10, Number(review.score))),
    body: clampString(review.body, 20000),
    authorSlug: clampString(review.authorSlug, 100),
    authorName: clampString(review.authorName, 120),
    status: review.status,
    isDemo: Boolean(review.isDemo),
    updatedAt: serverTimestamp(),
  };
  if (review.standoutLine) payload.standoutLine = clampString(review.standoutLine, 240);
  if (review.heroImage) payload.heroImage = sanitizeUrl(review.heroImage);
  if (review.publishedAt) payload.publishedAt = clampString(review.publishedAt, 64);

  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'reviews', id), payload);
    } else {
      await updateDoc(doc(db, 'reviews', id), payload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `reviews/${id}`);
  }
}

export async function saveRanking(
  ranking: Omit<Ranking, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  isNew: boolean
): Promise<string> {
  const id = ranking.id && /^[a-zA-Z0-9_-]+$/.test(ranking.id) ? ranking.id : makeId('rnk');
  const payload: Record<string, unknown> = {
    slug: slugify(ranking.slug || ranking.title) || id,
    title: clampString(ranking.title, 180),
    deck: clampString(ranking.deck, 400),
    entries: ranking.entries.slice(0, 25),
    status: ranking.status,
    isDemo: Boolean(ranking.isDemo),
    updatedAt: serverTimestamp(),
  };
  if (ranking.departmentSlug) payload.departmentSlug = clampString(ranking.departmentSlug, 80);
  if (ranking.publishedAt) payload.publishedAt = clampString(ranking.publishedAt, 64);

  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'rankings', id), payload);
    } else {
      await updateDoc(doc(db, 'rankings', id), payload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `rankings/${id}`);
  }
}

export async function saveDilemma(
  dilemma: Omit<Dilemma, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  isNew: boolean
): Promise<string> {
  const id = dilemma.id && /^[a-zA-Z0-9_-]+$/.test(dilemma.id) ? dilemma.id : makeId('dil');
  const payload: Record<string, unknown> = {
    title: clampString(dilemma.title, 200),
    question: clampString(dilemma.question, 3000),
    submittedByLabel: clampString(dilemma.submittedByLabel, 120),
    status: dilemma.status,
    allowReplies: Boolean(dilemma.allowReplies),
    isDemo: Boolean(dilemma.isDemo),
    updatedAt: serverTimestamp(),
  };
  if (dilemma.editorialReply) payload.editorialReply = clampString(dilemma.editorialReply, 4000);
  if (dilemma.publishedAt) payload.publishedAt = clampString(dilemma.publishedAt, 64);

  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'dilemmas', id), payload);
    } else {
      await updateDoc(doc(db, 'dilemmas', id), payload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `dilemmas/${id}`);
  }
}

export async function moderateDilemmaReply(
  dilemmaId: string,
  replyId: string,
  status: 'approved' | 'rejected'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'dilemmas', dilemmaId, 'replies', replyId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `dilemmas/${dilemmaId}/replies/${replyId}`);
  }
}

export async function savePoll(
  poll: Omit<Poll, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  isNew: boolean
): Promise<string> {
  const id = poll.id && /^[a-zA-Z0-9_-]+$/.test(poll.id) ? poll.id : makeId('poll');
  const payload: Record<string, unknown> = {
    question: clampString(poll.question, 300),
    options: poll.options.slice(0, 6),
    status: poll.status,
    isDemo: Boolean(poll.isDemo),
    updatedAt: serverTimestamp(),
  };
  if (poll.departmentSlug) payload.departmentSlug = clampString(poll.departmentSlug, 80);

  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'polls', id), payload);
    } else {
      await updateDoc(doc(db, 'polls', id), payload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `polls/${id}`);
  }
}

export async function fetchSubmissionsForStaff(): Promise<Submission[]> {
  try {
    const q = query(collection(db, 'submissions'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Submission), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissions');
  }
}

export async function updateSubmissionStatus(
  id: string,
  status: Submission['status'],
  editorialNotes?: string
): Promise<void> {
  try {
    const update: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (editorialNotes !== undefined) {
      update.editorialNotes = clampString(editorialNotes, 2000);
    }
    await updateDoc(doc(db, 'submissions', id), update);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `submissions/${id}`);
  }
}

export async function fetchSubscribersForStaff(): Promise<NewsletterSubscriber[]> {
  try {
    const snap = await getDocs(collection(db, 'newsletter_subscribers'));
    return snap.docs.map((d) => ({ ...(d.data() as NewsletterSubscriber), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'newsletter_subscribers');
  }
}

export async function fetchMediaLibrary(): Promise<MediaAsset[]> {
  try {
    const snap = await getDocs(collection(db, 'media'));
    return snap.docs.map((d) => ({ ...(d.data() as MediaAsset), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'media');
  }
}

export async function uploadMediaAsset(
  file: File,
  meta: { title: string; credit?: string; altText?: string; uploadedByUid: string },
  onProgress?: (pct: number) => void
): Promise<MediaAsset> {
  const [{ getDownloadURL, ref, uploadBytesResumable }, storage] = await Promise.all([
    import('firebase/storage'),
    getStorageLazy(),
  ]);
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const kind: 'image' | 'pdf' = isPdf ? 'pdf' : 'image';
  const id = makeId('med');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `editorial/${kind}s/${id}-${safeName}`);

  const url = await new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, { contentType: file.type });
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => reject(error),
      async () => {
        const downloadUrl = await getDownloadURL(task.snapshot.ref);
        resolve(downloadUrl);
      }
    );
  });

  const record: Record<string, unknown> = {
    title: clampString(meta.title || file.name, 180),
    url,
    mimeType: clampString(file.type || (isPdf ? 'application/pdf' : 'image/jpeg'), 120),
    kind,
    sizeBytes: file.size,
    uploadedByUid: meta.uploadedByUid,
    createdAt: serverTimestamp(),
  };
  if (meta.credit) record.credit = clampString(meta.credit, 200);
  if (meta.altText) record.altText = clampString(meta.altText, 300);

  try {
    await setDoc(doc(db, 'media', id), record);
    return {
      id,
      title: record.title as string,
      url,
      mimeType: record.mimeType as string,
      kind,
      credit: meta.credit,
      altText: meta.altText,
      sizeBytes: file.size,
      uploadedByUid: meta.uploadedByUid,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `media/${id}`);
  }
}

export async function registerExternalMediaUrl(
  asset: Omit<MediaAsset, 'id' | 'createdAt'>
): Promise<MediaAsset> {
  const id = makeId('med');
  const cleanUrl = sanitizeUrl(asset.url);
  if (!cleanUrl) throw new Error('Enter a valid https:// or / URL.');

  const record: Record<string, unknown> = {
    title: clampString(asset.title, 180),
    url: cleanUrl,
    mimeType: clampString(asset.mimeType, 120),
    kind: asset.kind,
    uploadedByUid: asset.uploadedByUid,
    createdAt: serverTimestamp(),
  };
  if (asset.credit) record.credit = clampString(asset.credit, 200);
  if (asset.altText) record.altText = clampString(asset.altText, 300);

  try {
    await setDoc(doc(db, 'media', id), record);
    return { ...asset, id, url: cleanUrl };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `media/${id}`);
  }
}

export async function savePublicationSettings(settings: PublicationSettings): Promise<void> {
  const payload: Record<string, unknown> = {
    announcementActive: Boolean(settings.announcementActive),
    updatedAt: serverTimestamp(),
  };
  if (settings.announcementText !== undefined)
    payload.announcementText = clampString(settings.announcementText, 260);
  if (settings.announcementLink !== undefined)
    payload.announcementLink = clampString(settings.announcementLink, 300);
  if (settings.whatsappChannelUrl !== undefined)
    payload.whatsappChannelUrl = sanitizeUrl(settings.whatsappChannelUrl);
  if (settings.instagramUrl !== undefined)
    payload.instagramUrl = sanitizeUrl(settings.instagramUrl);
  if (settings.tiktokUrl !== undefined)
    payload.tiktokUrl = sanitizeUrl(settings.tiktokUrl);
  if (settings.xUrl !== undefined)
    payload.xUrl = sanitizeUrl(settings.xUrl);
  if (settings.contactEmail !== undefined)
    payload.contactEmail = clampString(settings.contactEmail, 200);
  if (settings.newsletterProvider !== undefined)
    payload.newsletterProvider = clampString(settings.newsletterProvider, 80);

  try {
    await setDoc(doc(db, 'settings', 'publication'), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/publication');
  }
}

export async function fetchStaffRoles(): Promise<
  Array<{ uid: string; email: string; role: UserRole; displayName?: string }>
> {
  try {
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map(
      (d) => d.data() as { uid: string; email: string; role: UserRole; displayName?: string }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admins');
  }
}

export async function assignStaffRole(input: {
  uid: string;
  email: string;
  role: 'super_admin' | 'editor' | 'contributor';
  displayName?: string;
}): Promise<void> {
  const uid = clampString(input.uid, 128);
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: clampString(input.email, 200),
      role: input.role,
      displayName: clampString(input.displayName || input.email, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `admins/${uid}`);
  }
}

export async function removeStaffRole(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
  }
}

export async function seedDemoEditionToFirestore(adminUid: string): Promise<void> {
  try {
    const batch = writeBatch(db);

    for (const dept of DEMO_DEPARTMENTS) {
      batch.set(doc(db, 'departments', dept.slug), {
        ...dept,
        updatedAt: serverTimestamp(),
      });
    }

    for (const contributor of DEMO_CONTRIBUTORS) {
      batch.set(doc(db, 'contributors', contributor.slug), {
        ...contributor,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const issue of DEMO_ISSUES) {
      batch.set(doc(db, 'issues', issue.id), {
        number: issue.number,
        title: issue.title,
        theme: issue.theme,
        subtitle: issue.subtitle,
        description: issue.description,
        editorsNote: issue.editorsNote,
        coverImage: issue.coverImage,
        pdfUrl: issue.pdfUrl,
        pdfFileName: issue.pdfFileName,
        tableOfContents: issue.tableOfContents,
        status: issue.status,
        isInaugural: issue.isInaugural,
        isDemo: true,
        publishedAt: issue.publishedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const article of DEMO_ARTICLES) {
      const seedPayload: Record<string, unknown> = {
        slug: article.slug,
        title: article.title,
        deck: article.deck,
        departmentSlug: article.departmentSlug,
        franchise: article.franchise,
        authorSlug: article.authorSlug,
        authorName: article.authorName,
        authorUid: adminUid,
        issueNumber: article.issueNumber ?? null,
        status: article.status,
        featured: article.featured,
        heroImage: article.heroImage,
        imageCredit: article.imageCredit,
        imageAlt: article.imageAlt,
        body: article.body,
        pullQuotes: article.pullQuotes ?? [],
        references: article.references ?? [],
        tags: article.tags ?? [],
        moods: article.moods ?? [],
        readingTimeMinutes: article.readingTimeMinutes,
        accessTier: article.accessTier === 'members' ? 'members' : 'free',
        isFiction: Boolean(article.isFiction),
        seoTitle: article.seoTitle || article.title,
        seoDescription: article.seoDescription || article.deck,
        isDemo: true,
        publishedAt: article.publishedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (article.city) seedPayload.city = article.city;
      if (article.voiceNote) seedPayload.voiceNote = article.voiceNote;
      if (article.fieldNotes?.length) seedPayload.fieldNotes = article.fieldNotes;
      if (article.listeningPairing) seedPayload.listeningPairing = article.listeningPairing;
      if (article.editorChecklist) seedPayload.editorChecklist = article.editorChecklist;
      batch.set(doc(db, 'articles', article.id), seedPayload);

      const memberFullBody = DEMO_ARTICLE_BODIES[article.id];
      if (memberFullBody) {
        batch.set(doc(db, 'article_bodies', article.id), {
          articleId: article.id,
          slug: article.slug,
          fullBody: memberFullBody,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const rev of DEMO_REVIEWS) {
      batch.set(doc(db, 'reviews', rev.id), {
        slug: rev.slug,
        title: rev.title,
        subjectType: rev.subjectType,
        creator: rev.creator,
        verdictSummary: rev.verdictSummary,
        standoutLine: rev.standoutLine,
        score: rev.score,
        body: rev.body,
        heroImage: rev.heroImage,
        authorSlug: rev.authorSlug,
        authorName: rev.authorName,
        status: rev.status,
        isDemo: true,
        publishedAt: rev.publishedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const rnk of DEMO_RANKINGS) {
      batch.set(doc(db, 'rankings', rnk.id), {
        slug: rnk.slug,
        title: rnk.title,
        deck: rnk.deck,
        departmentSlug: rnk.departmentSlug,
        entries: rnk.entries,
        status: rnk.status,
        isDemo: true,
        publishedAt: rnk.publishedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const dil of DEMO_DILEMMAS) {
      batch.set(doc(db, 'dilemmas', dil.id), {
        title: dil.title,
        question: dil.question,
        submittedByLabel: dil.submittedByLabel,
        editorialReply: dil.editorialReply,
        status: dil.status,
        allowReplies: dil.allowReplies,
        isDemo: true,
        publishedAt: dil.publishedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const poll of DEMO_POLLS) {
      batch.set(doc(db, 'polls', poll.id), {
        question: poll.question,
        departmentSlug: poll.departmentSlug,
        options: poll.options,
        status: poll.status,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'settings', 'publication'), {
      ...DEFAULT_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch-seed-demo');
  }
}

export async function clearDemoRecordsFromFirestore(): Promise<number> {
  const collectionsToCheck = ['articles', 'issues', 'contributors', 'reviews', 'rankings', 'dilemmas', 'polls'];
  let deleted = 0;
  try {
    for (const colName of collectionsToCheck) {
      const q = query(collection(db, colName), where('isDemo', '==', true));
      const snap = await getDocs(q);
      for (const docSnap of snap.docs) {
        await deleteDoc(doc(db, colName, docSnap.id));
        deleted += 1;
      }
    }
    return deleted;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'clear-demo');
  }
}

export async function ensureUserAccountDoc(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
}): Promise<UserAccount | null> {
  if (!user.emailVerified || !user.email) return null;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserAccount;
    }
    const isBootstrap = user.email.toLowerCase() === 'nervynoise2026@gmail.com';
    const record: UserAccount = {
      uid: user.uid,
      displayName: clampString(user.displayName || user.email.split('@')[0], 120),
      email: clampString(user.email, 200),
      role: isBootstrap ? 'super_admin' : 'reader',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, record);
    return record;
  } catch (err) {
    console.warn('Could not sync user account document:', err);
    return null;
  }
}

// ---------- EDITORIAL FILTERS, SERIES CATALOG & SEARCH HELPERS ----------

export type ArticleSortOption = 'newest' | 'oldest' | 'shortest' | 'longest' | 'featured';
export type IssueEditionFilter = 'all' | 'inaugural' | 'numbered' | 'demo';
export type IssueSortOption = 'newest' | 'oldest';
export type ReviewSortOption = 'newest' | 'highest' | 'lowest';

export interface SeriesDefinition {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  cadence: string;
  category: 'reporting' | 'criticism' | 'participation';
  departmentSlugs: string[];
}

export const EDITORIAL_SERIES: SeriesDefinition[] = [
  {
    slug: 'the-feature',
    name: 'The Feature',
    tagline: 'Deeply reported dispatches, essays, and long-form investigations.',
    description:
      'Flagship long-form journalism tracking urban systems, technical craft, sporting economies, and the cultural currents reshaping Nigerian life.',
    cadence: 'Flagship Dispatch',
    category: 'reporting',
    departmentSlugs: ['opinion-desk', 'the-interface', 'the-touchline'],
  },
  {
    slug: 'local-files',
    name: 'Local Files',
    tagline: 'Scene notebooks from studios, backstreets, and neighborhood rooms.',
    description:
      'Ground-level cultural reporting from rehearsal rooms, independent galleries, street pitches, and late-night hangouts across Lagos and beyond.',
    cadence: 'Scene Reporting',
    category: 'reporting',
    departmentSlugs: ['culture-club'],
  },
  {
    slug: 'the-other-side',
    name: 'The Other Side',
    tagline: 'Two-sided arguments on debates Nigerians cannot settle cleanly.',
    description:
      'Structured counter-arguments testing competing claims on work, cities, money, ambition, and public life without cheap point-scoring.',
    cadence: 'Counter-Argument',
    category: 'reporting',
    departmentSlugs: ['opinion-desk'],
  },
  {
    slug: 'the-reflection',
    name: 'The Reflection',
    tagline: 'Intimate essays on friendship, memory, boundaries, and city solitude.',
    description:
      'Personal prose and quiet observations on adulthood, digital exhaustion, expectations, and how we live together.',
    cadence: 'Personal Essay',
    category: 'reporting',
    departmentSlugs: ['the-reflection'],
  },
  {
    slug: 'fiction-desk',
    name: 'Fiction Desk',
    tagline: 'Member-supported original short stories and serialized Nigerian fiction.',
    description:
      'Atmospheric contemporary fiction anchored in real neighborhoods, late-night acoustics, and unhurried literary craft—open via teaser with full stories reserved for members.',
    cadence: 'Members Edition',
    category: 'reporting',
    departmentSlugs: ['the-reflection'],
  },
  {
    slug: 'media-reviews',
    name: 'Media Reviews',
    tagline: 'Unsentimental 0–10 criticism of albums, films, books, and hardware.',
    description:
      'Measured, line-by-line reviews from The Verdict scoring craft, honesty, and execution without public-relations fluff.',
    cadence: 'Critical Desk',
    category: 'criticism',
    departmentSlugs: ['the-verdict'],
  },
  {
    slug: 'the-rankings',
    name: 'The Rankings',
    tagline: 'Curated seasonal indices of spaces, records, and cultural moments.',
    description:
      'Opinionated, annotated lists charting what is moving in Nigerian culture, architecture, sound, and street life.',
    cadence: 'Seasonal Index',
    category: 'criticism',
    departmentSlugs: ['culture-club', 'the-verdict'],
  },
  {
    slug: 'reader-dilemmas',
    name: 'Reader Dilemmas',
    tagline: 'Anonymous personal crossroads answered by editors and readers.',
    description:
      'Moderated moral and relational questions sent in by readers—met with sharp editorial counsel and thoughtful public replies.',
    cadence: 'Reader Forum',
    category: 'participation',
    departmentSlugs: ['the-reflection'],
  },
  {
    slug: 'the-mailroom',
    name: 'The Mailroom',
    tagline: 'Letters, pushback, corrections, and ongoing correspondence.',
    description:
      'Where readers argue back against published pieces, offer counter-evidence, and keep debates alive after publication.',
    cadence: 'Letters & Replies',
    category: 'participation',
    departmentSlugs: ['opinion-desk'],
  },
];

export interface ArticleFilterOptions {
  departmentSlug?: string;
  franchise?: string;
  issueNumber?: string | number;
  tag?: string;
  mood?: string;
  city?: string;
  savedSlugs?: string[];
  query?: string;
  sortBy?: ArticleSortOption;
}

export function sortArticles(articles: Article[], sortBy: ArticleSortOption = 'newest'): Article[] {
  const copy = [...articles];
  switch (sortBy) {
    case 'oldest':
      return copy.sort((a, b) => (a.publishedAt || '').localeCompare(b.publishedAt || ''));
    case 'shortest':
      return copy.sort((a, b) => (a.readingTimeMinutes || 0) - (b.readingTimeMinutes || 0));
    case 'longest':
      return copy.sort((a, b) => (b.readingTimeMinutes || 0) - (a.readingTimeMinutes || 0));
    case 'featured':
      return copy.sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return (b.publishedAt || '').localeCompare(a.publishedAt || '');
      });
    case 'newest':
    default:
      return copy.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  }
}

export function filterArticles(
  articles: Article[],
  options: ArticleFilterOptions = {}
): Article[] {
  const {
    departmentSlug = 'all',
    franchise = 'all',
    issueNumber = 'all',
    tag = 'all',
    mood = 'all',
    city = 'all',
    savedSlugs,
    query: rawQuery = '',
    sortBy = 'newest',
  } = options;

  const q = rawQuery.trim().toLowerCase();
  const franchiseSlug = franchise && franchise !== 'all' ? slugify(franchise) : '';
  const savedSet = savedSlugs ? new Set(savedSlugs) : null;

  const filtered = articles.filter((article) => {
    if (savedSet && !savedSet.has(article.slug)) {
      return false;
    }

    if (departmentSlug && departmentSlug !== 'all' && article.departmentSlug !== departmentSlug) {
      return false;
    }

    if (franchise && franchise !== 'all') {
      const articleFranchise = article.franchise || '';
      if (
        articleFranchise.toLowerCase() !== franchise.toLowerCase() &&
        slugify(articleFranchise) !== franchiseSlug
      ) {
        return false;
      }
    }

    if (issueNumber !== 'all' && issueNumber !== '' && issueNumber !== undefined) {
      if (String(article.issueNumber ?? '') !== String(issueNumber)) {
        return false;
      }
    }

    if (tag && tag !== 'all') {
      const hasTag = (article.tags || []).some(
        (t) => t.toLowerCase() === tag.toLowerCase()
      );
      if (!hasTag) return false;
    }

    if (mood && mood !== 'all') {
      const hasMood = (article.moods || []).some(
        (m) => m.toLowerCase() === mood.toLowerCase()
      );
      if (!hasMood) return false;
    }

    if (city && city !== 'all') {
      if ((article.city || '').toLowerCase() !== city.toLowerCase()) {
        return false;
      }
    }

    if (q) {
      const haystack = [
        article.title,
        article.deck,
        article.body,
        article.authorName,
        article.franchise || '',
        article.departmentSlug,
        article.city || '',
        ...(article.tags || []),
        ...(article.moods || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return sortArticles(filtered, sortBy);
}

export interface IssueFilterOptions {
  editionType?: IssueEditionFilter;
  year?: string;
  query?: string;
  sortBy?: IssueSortOption;
}

export function filterIssues(issues: Issue[], options: IssueFilterOptions = {}): Issue[] {
  const {
    editionType = 'all',
    year = 'all',
    query: rawQuery = '',
    sortBy = 'newest',
  } = options;
  const q = rawQuery.trim().toLowerCase();

  const filtered = issues.filter((issue) => {
    if (editionType === 'inaugural' && !issue.isInaugural) return false;
    if (editionType === 'numbered' && issue.isInaugural) return false;
    if (editionType === 'demo' && !issue.isDemo) return false;

    if (year && year !== 'all') {
      const issueYear = (issue.publishedAt || '').slice(0, 4);
      if (issueYear !== year) return false;
    }

    if (q) {
      const paddedNum = String(issue.number).padStart(2, '0');
      const haystack = [
        issue.title,
        issue.theme,
        issue.subtitle || '',
        issue.description,
        `issue ${issue.number}`,
        `issue ${paddedNum}`,
        ...(issue.tableOfContents || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return filtered.sort((a, b) =>
    sortBy === 'oldest' ? a.number - b.number : b.number - a.number
  );
}

export interface DepartmentFilterOptions {
  franchise?: string;
  query?: string;
}

export function filterDepartments(
  departments: Department[],
  options: DepartmentFilterOptions = {}
): Department[] {
  const { franchise = 'all', query: rawQuery = '' } = options;
  const q = rawQuery.trim().toLowerCase();
  const franchiseSlug = franchise && franchise !== 'all' ? slugify(franchise) : '';

  return departments.filter((dept) => {
    if (franchise && franchise !== 'all') {
      const deptFranchise = dept.franchise || '';
      if (
        deptFranchise.toLowerCase() !== franchise.toLowerCase() &&
        slugify(deptFranchise) !== franchiseSlug
      ) {
        return false;
      }
    }

    if (q) {
      const haystack = [dept.name, dept.tagline, dept.description, dept.franchise || '']
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export interface ReviewFilterOptions {
  subjectType?: 'All' | Review['subjectType'];
  query?: string;
  sortBy?: ReviewSortOption;
}

export function filterReviews(
  reviews: Review[],
  options: ReviewFilterOptions = {}
): Review[] {
  const { subjectType = 'All', query: rawQuery = '', sortBy = 'newest' } = options;
  const q = rawQuery.trim().toLowerCase();

  const filtered = reviews.filter((rev) => {
    if (subjectType !== 'All' && rev.subjectType !== subjectType) return false;
    if (q) {
      const haystack = [
        rev.title,
        rev.creator,
        rev.verdictSummary,
        rev.subjectType,
        rev.standoutLine || '',
        rev.authorName,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    if (sortBy === 'highest') return b.score - a.score;
    if (sortBy === 'lowest') return a.score - b.score;
    return (b.publishedAt || '').localeCompare(a.publishedAt || '');
  });
}

export interface EnrichedSeries extends SeriesDefinition {
  articleCount: number;
}

export function getSeriesCatalog(
  articles: Article[],
  departments: Department[]
): EnrichedSeries[] {
  const map = new Map<string, SeriesDefinition>();

  for (const series of EDITORIAL_SERIES) {
    map.set(series.slug, { ...series });
  }

  for (const dept of departments) {
    if (!dept.franchise) continue;
    const slug = slugify(dept.franchise);
    const existing = map.get(slug);
    if (existing) {
      if (!existing.departmentSlugs.includes(dept.slug)) {
        existing.departmentSlugs = [...existing.departmentSlugs, dept.slug];
      }
    } else {
      map.set(slug, {
        slug,
        name: dept.franchise,
        tagline: dept.tagline,
        description: dept.description,
        cadence: 'Editorial Series',
        category: 'reporting',
        departmentSlugs: [dept.slug],
      });
    }
  }

  for (const article of articles) {
    if (!article.franchise) continue;
    const slug = slugify(article.franchise);
    const existing = map.get(slug);
    if (existing) {
      if (!existing.departmentSlugs.includes(article.departmentSlug)) {
        existing.departmentSlugs = [...existing.departmentSlugs, article.departmentSlug];
      }
    } else {
      map.set(slug, {
        slug,
        name: article.franchise,
        tagline: `Dispatches filed under ${article.franchise}.`,
        description: `Collected essays and features published under the ${article.franchise} series across Nervy Noise.`,
        cadence: 'Recurring Series',
        category: 'reporting',
        departmentSlugs: [article.departmentSlug],
      });
    }
  }

  return Array.from(map.values()).map((series) => ({
    ...series,
    articleCount: articles.filter(
      (a) => a.franchise && slugify(a.franchise) === series.slug
    ).length,
  }));
}

export function filterSeriesCatalog(
  seriesList: EnrichedSeries[],
  options: { category?: 'all' | SeriesDefinition['category']; query?: string } = {}
): EnrichedSeries[] {
  const { category = 'all', query: rawQuery = '' } = options;
  const q = rawQuery.trim().toLowerCase();

  return seriesList.filter((series) => {
    if (category !== 'all' && series.category !== category) return false;
    if (q) {
      const haystack = [series.name, series.tagline, series.description, series.cadence]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterArticlesBySeries(
  articles: Article[],
  seriesSlugOrName: string,
  options: Omit<ArticleFilterOptions, 'franchise'> = {}
): Article[] {
  return filterArticles(articles, {
    ...options,
    franchise: seriesSlugOrName,
  });
}

export interface PublicationSearchResults {
  articles: Article[];
  issues: Issue[];
  departments: Department[];
  series: EnrichedSeries[];
  contributors: Contributor[];
  reviews: Review[];
  rankings: Ranking[];
  totalCount: number;
}

export function searchPublicationContent(
  data: {
    articles: Article[];
    issues: Issue[];
    departments: Department[];
    contributors: Contributor[];
    reviews: Review[];
    rankings: Ranking[];
  },
  rawQuery: string
): PublicationSearchResults {
  const q = rawQuery.trim().toLowerCase();
  const has = (val?: string | string[]) => {
    if (!q) return true;
    if (Array.isArray(val)) return val.some((v) => v.toLowerCase().includes(q));
    return (val || '').toLowerCase().includes(q);
  };

  const articles = filterArticles(data.articles, { query: rawQuery });
  const issues = filterIssues(data.issues, { query: rawQuery });
  const departments = filterDepartments(data.departments, { query: rawQuery });
  const series = filterSeriesCatalog(getSeriesCatalog(data.articles, data.departments), {
    query: rawQuery,
  });
  const contributors = data.contributors.filter(
    (c) => has(c.name) || has(c.roleTitle) || has(c.bio) || has(c.location)
  );
  const reviews = filterReviews(data.reviews, { query: rawQuery });
  const rankings = data.rankings.filter(
    (rk) =>
      has(rk.title) ||
      has(rk.deck) ||
      rk.entries.some((e) => has(e.title) || has(e.note) || has(e.subtitle))
  );

  const totalCount =
    articles.length +
    issues.length +
    departments.length +
    series.length +
    contributors.length +
    reviews.length +
    rankings.length;

  return {
    articles,
    issues,
    departments,
    series,
    contributors,
    reviews,
    rankings,
    totalCount,
  };
}

// ---------- LOCAL DEMO STORAGE (TRY/CATCH), CONTRIBUTORS & MAILROOM HELPERS ----------

const LOCAL_SUBMISSIONS_KEY = 'nn-demo-submissions';
const LOCAL_MAILROOM_LETTERS_KEY = 'nn-demo-mailroom-letters';
const LOCAL_POLL_TALLIES_KEY = 'nn-demo-poll-tallies';
const LOCAL_POLL_CHOICE_PREFIX = 'nn-poll-';
const LOCAL_DISPATCH_SUBSCRIBERS_KEY = 'nn-demo-dispatch-subscribers';

export function getLocalDispatchSubscribers(): LocalNewsletterSubscriber[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_DISPATCH_SUBSCRIBERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalNewsletterSubscriber[]) : [];
  } catch {
    return [];
  }
}

export function clearLocalDispatchSubscribers(): void {
  try {
    window.localStorage.removeItem(LOCAL_DISPATCH_SUBSCRIBERS_KEY);
    window.dispatchEvent(new CustomEvent(NEWSLETTER_UPDATED_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalDemoSubmissions(): LocalDemoSubmission[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_SUBMISSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalDemoSubmission[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalDemoSubmission(
  input: Omit<LocalDemoSubmission, 'id' | 'createdAt' | 'status' | 'isDemo'>
): LocalDemoSubmission {
  const record: LocalDemoSubmission = {
    ...input,
    id: makeId('demo-sub'),
    createdAt: new Date().toISOString(),
    status: 'demo_queued',
    reviewStatus: 'new',
    isDemo: true,
  };
  try {
    const existing = getLocalDemoSubmissions();
    const updated = [record, ...existing].slice(0, 30);
    window.localStorage.setItem(LOCAL_SUBMISSIONS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota/privacy mode errors
  }
  return record;
}

export function clearLocalDemoSubmissions(): void {
  try {
    window.localStorage.removeItem(LOCAL_SUBMISSIONS_KEY);
  } catch {
    // ignore
  }
}

// SWAP: Replace localStorage queue status mutations below with authenticated CMS API endpoints
// backed by verified staff session claims (e.g., Firebase Auth custom claims + Firestore /submissions).
export function updateLocalSubmissionStatus(
  id: string,
  reviewStatus: EditorReviewStatus,
  reviewNote?: string
): LocalDemoSubmission[] {
  const existing = getLocalDemoSubmissions();
  const updated = existing.map((item) =>
    item.id === id
      ? {
          ...item,
          reviewStatus,
          reviewNote: reviewNote !== undefined ? clampString(reviewNote, 500) : item.reviewNote,
          reviewedAt: new Date().toISOString(),
        }
      : item
  );
  try {
    window.localStorage.setItem(LOCAL_SUBMISSIONS_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function getLocalMailroomLetters(): MailroomLetter[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_MAILROOM_LETTERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MailroomLetter[]) : [];
  } catch {
    return [];
  }
}

export function getMailroomLetters(): MailroomLetter[] {
  const localLetters = getLocalMailroomLetters();
  const combined = [...localLetters, ...DEMO_MAILROOM_LETTERS];
  return combined.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
}

export function saveLocalMailroomLetter(input: {
  authorLabel: string;
  location?: string;
  anonymous: boolean;
  category: MailroomLetter['category'];
  referencedStorySlug?: string;
  referencedStoryTitle?: string;
  subject: string;
  body: string;
}): MailroomLetter {
  const letter: MailroomLetter = {
    id: makeId('demo-letter'),
    authorLabel: input.anonymous
      ? 'Anonymous Reader'
      : clampString(input.authorLabel, 120) || 'Reader',
    location: input.location ? clampString(input.location, 120) : undefined,
    anonymous: Boolean(input.anonymous),
    category: input.category,
    referencedStorySlug: input.referencedStorySlug || undefined,
    referencedStoryTitle: input.referencedStoryTitle || undefined,
    subject: clampString(input.subject, 220),
    body: clampString(input.body, FIELD_LIMITS.submissionBodyMax),
    publishedAt: new Date().toISOString().slice(0, 10),
    isDemo: true,
    storedLocally: true,
    reviewStatus: 'new',
  };

  try {
    const existing = getLocalMailroomLetters();
    const updated = [letter, ...existing].slice(0, 30);
    window.localStorage.setItem(LOCAL_MAILROOM_LETTERS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return letter;
}

// SWAP: Replace with authenticated editorial CMS mutation for Mailroom correspondence triage.
export function updateLocalMailroomLetterStatus(
  id: string,
  reviewStatus: EditorReviewStatus,
  reviewNote?: string
): MailroomLetter[] {
  const existing = getLocalMailroomLetters();
  const updated = existing.map((item) =>
    item.id === id
      ? {
          ...item,
          reviewStatus,
          reviewNote: reviewNote !== undefined ? clampString(reviewNote, 500) : item.reviewNote,
          reviewedAt: new Date().toISOString(),
        }
      : item
  );
  try {
    window.localStorage.setItem(LOCAL_MAILROOM_LETTERS_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function seedDemoReviewQueueSamples(): void {
  try {
    if (getLocalDemoSubmissions().length === 0) {
      const sampleSubs: LocalDemoSubmission[] = [
        {
          id: makeId('demo-sub'),
          type: 'pitch',
          name: 'Seyi Ogunleye',
          location: 'Yaba, Lagos',
          anonymous: false,
          departmentSlug: 'the-interface',
          format: 'Reported Feature (1,500–2,500 words)',
          subject: 'Inside the Private Solar Micro-Grids Powering Computer Village Repair Stalls',
          body: 'Over the past year, technicians in Ikeja have quietly built shared lithium-battery banks wired between six blocks of stalls. I want to spend a week reporting on the economics, maintenance politics, and uptime numbers.',
          createdAt: new Date(Date.now() - 3600_000 * 5).toISOString(),
          status: 'demo_queued',
          reviewStatus: 'new',
          isDemo: true,
        },
        {
          id: makeId('demo-sub'),
          type: 'dilemma',
          name: 'Anonymous Reader',
          location: 'Abuja',
          anonymous: true,
          subject: 'My younger brother wants to decline a UK visa to keep building a small film crew here',
          body: 'Our extended family pooled money to advise him on graduate school applications, and he finally received an offer—yet he wants to stay and shoot low-budget features in Abuja. Should I back him or press him to leave?',
          createdAt: new Date(Date.now() - 3600_000 * 18).toISOString(),
          status: 'demo_queued',
          reviewStatus: 'in_review',
          reviewNote: 'Strong tension for The Reflection next Sunday.',
          reviewedAt: new Date(Date.now() - 3600_000 * 2).toISOString(),
          isDemo: true,
        },
      ];
      window.localStorage.setItem(LOCAL_SUBMISSIONS_KEY, JSON.stringify(sampleSubs));
    }

    if (getLocalMailroomLetters().length === 0) {
      const sampleLetter: MailroomLetter = {
        id: makeId('demo-letter'),
        authorLabel: 'Amina Bello',
        location: 'Kaduna',
        anonymous: false,
        category: 'Essay Response',
        referencedStorySlug: 'the-myth-of-the-patience-economy-in-lagos',
        referencedStoryTitle: 'The Myth of the Patience Economy in Lagos',
        subject: 'Patience is not limited to Lagos commuters—our diesel economics look identical',
        body: 'Thank you for naming how endurance gets sold back to citizens as character. Across commercial corridors in Kaduna too, small print shops silently subsidize grid failure out of their own margins.',
        publishedAt: new Date().toISOString().slice(0, 10),
        isDemo: true,
        storedLocally: true,
        reviewStatus: 'new',
      };
      window.localStorage.setItem(LOCAL_MAILROOM_LETTERS_KEY, JSON.stringify([sampleLetter]));
    }
  } catch {
    // ignore storage errors
  }
}

export function clearLocalMailroomLetters(): void {
  try {
    window.localStorage.removeItem(LOCAL_MAILROOM_LETTERS_KEY);
  } catch {
    // ignore
  }
}

export function filterMailroomLetters(
  letters: MailroomLetter[],
  options: { category?: 'all' | MailroomLetter['category'] | 'local'; query?: string } = {}
): MailroomLetter[] {
  const { category = 'all', query: rawQuery = '' } = options;
  const q = rawQuery.trim().toLowerCase();

  return letters.filter((letter) => {
    if (category === 'local' && !letter.storedLocally) return false;
    if (category !== 'all' && category !== 'local' && letter.category !== category) return false;
    if (q) {
      const haystack = [
        letter.subject,
        letter.body,
        letter.authorLabel,
        letter.location || '',
        letter.referencedStoryTitle || '',
        letter.editorialReply || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function getLocalPollState(poll: Poll): { poll: Poll; selectedOptionId: string | null } {
  let selectedOptionId: string | null = null;
  let hydratedPoll = poll;

  try {
    selectedOptionId = window.localStorage.getItem(`${LOCAL_POLL_CHOICE_PREFIX}${poll.id}`);
    const rawTallies = window.localStorage.getItem(LOCAL_POLL_TALLIES_KEY);
    if (rawTallies) {
      const tallies = JSON.parse(rawTallies) as Record<string, Record<string, number>>;
      const savedMap = tallies[poll.id];
      if (savedMap) {
        hydratedPoll = {
          ...poll,
          options: poll.options.map((opt) => ({
            ...opt,
            votes: Math.max(opt.votes, savedMap[opt.id] ?? opt.votes),
          })),
        };
      }
    }
  } catch {
    // ignore localStorage errors
  }

  return { poll: hydratedPoll, selectedOptionId };
}

export function resetLocalPollVote(poll: Poll): Poll {
  let nextPoll = poll;
  try {
    const chosen = window.localStorage.getItem(`${LOCAL_POLL_CHOICE_PREFIX}${poll.id}`);
    window.localStorage.removeItem(`${LOCAL_POLL_CHOICE_PREFIX}${poll.id}`);
    const rawTallies = window.localStorage.getItem(LOCAL_POLL_TALLIES_KEY);
    if (rawTallies) {
      const tallies = JSON.parse(rawTallies) as Record<string, Record<string, number>>;
      delete tallies[poll.id];
      window.localStorage.setItem(LOCAL_POLL_TALLIES_KEY, JSON.stringify(tallies));
    }
    if (chosen) {
      nextPoll = {
        ...poll,
        options: poll.options.map((opt) =>
          opt.id === chosen ? { ...opt, votes: Math.max(0, opt.votes - 1) } : opt
        ),
      };
    }
  } catch {
    // ignore
  }
  return nextPoll;
}

export type ContributorFilterOption = 'all' | 'lagos' | 'diaspora' | 'spotlight' | 'demo';
export type ContributorSortOption = 'featured' | 'name' | 'articles';

export function filterContributors(
  contributors: Contributor[],
  articles: Article[],
  options: {
    filter?: ContributorFilterOption;
    query?: string;
    sortBy?: ContributorSortOption;
  } = {}
): Contributor[] {
  const { filter = 'all', query: rawQuery = '', sortBy = 'featured' } = options;
  const q = rawQuery.trim().toLowerCase();

  const articleCounts = new Map<string, number>();
  articles.forEach((a) => {
    articleCounts.set(a.authorSlug, (articleCounts.get(a.authorSlug) || 0) + 1);
  });

  const filtered = contributors.filter((c) => {
    const loc = (c.location || '').toLowerCase();
    if (filter === 'lagos' && !loc.includes('lagos') && !loc.includes('surulere')) return false;
    if (
      filter === 'diaspora' &&
      !loc.includes('/') &&
      !loc.includes('london') &&
      !loc.includes('abuja')
    ) {
      return false;
    }
    if (filter === 'spotlight' && !c.isSpotlight) return false;
    if (filter === 'demo' && !c.isDemo) return false;

    if (q) {
      const haystack = [c.name, c.roleTitle, c.bio, c.location || '', c.socialHandle || '']
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'articles') {
      return (articleCounts.get(b.slug) || 0) - (articleCounts.get(a.slug) || 0);
    }
    if (a.isSpotlight !== b.isSpotlight) return a.isSpotlight ? -1 : 1;
    return (articleCounts.get(b.slug) || 0) - (articleCounts.get(a.slug) || 0);
  });
}

// ---------- RELATED ARTICLES AFFINITY SCORING & READING PROGRESS PERSISTENCE ----------

export interface RelatedArticleMatch {
  article: Article;
  reason: string;
}

export function getRelatedArticles(
  currentArticle: Article,
  allArticles: Article[],
  limit = 3
): RelatedArticleMatch[] {
  const currentTags = new Set(
    (currentArticle.tags || []).map((t) => t.trim().toLowerCase()).filter(Boolean)
  );
  const currentFranchiseSlug = currentArticle.franchise
    ? slugify(currentArticle.franchise)
    : '';

  const scored = allArticles
    .filter((candidate) => candidate.id !== currentArticle.id && candidate.slug !== currentArticle.slug)
    .map((candidate) => {
      let score = 0;
      let reason = 'From the Archive';

      const sameDesk = candidate.departmentSlug === currentArticle.departmentSlug;
      const candidateFranchiseSlug = candidate.franchise ? slugify(candidate.franchise) : '';
      const sameSeries = Boolean(
        currentFranchiseSlug && candidateFranchiseSlug && currentFranchiseSlug === candidateFranchiseSlug
      );
      const sharedTags = (candidate.tags || []).filter((t) =>
        currentTags.has(t.trim().toLowerCase())
      );
      const sameIssue =
        typeof currentArticle.issueNumber === 'number' &&
        candidate.issueNumber === currentArticle.issueNumber;
      const sameAuthor =
        Boolean(currentArticle.authorSlug) && candidate.authorSlug === currentArticle.authorSlug;

      if (sameDesk) {
        score += 4;
        reason = 'Same Desk';
      }
      if (sameSeries) {
        score += 3;
        if (!sameDesk) reason = `Series: ${candidate.franchise}`;
      }
      if (sharedTags.length > 0) {
        score += sharedTags.length * 2;
        if (!sameDesk && !sameSeries) {
          reason = `Topic: ${sharedTags[0]}`;
        }
      }
      if (sameIssue) {
        score += 1;
        if (score === 1) {
          reason = `Issue ${String(candidate.issueNumber).padStart(2, '0')} Companion`;
        }
      }
      if (sameAuthor) {
        score += 1;
        if (score === 1) {
          reason = `More by ${candidate.authorName}`;
        }
      }

      return { article: candidate, score, reason };
    });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.article.publishedAt || '').localeCompare(a.article.publishedAt || '');
  });

  return scored.slice(0, Math.max(0, limit)).map(({ article, reason }) => ({ article, reason }));
}

export interface ReadingProgressRecord extends ReadingProgressMapEntry {}

const LOCAL_READING_PROGRESS_KEY = 'nn-reading-progress';
let progressSyncTimer: ReturnType<typeof globalThis.setTimeout> | null = null;

export function sanitizeReadingProgressMap(
  raw: unknown
): Record<string, ReadingProgressRecord> {
  if (!raw || typeof raw !== 'object') return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .map(([slug, val]) => {
      const cleanSlug = slugify(slug);
      if (!cleanSlug || !val || typeof val !== 'object') return null;
      const pct = Number((val as { percent?: unknown }).percent);
      if (!Number.isFinite(pct) || pct <= 0) return null;
      const updatedAtRaw = (val as { updatedAt?: unknown }).updatedAt;
      const updatedAt =
        typeof updatedAtRaw === 'string' && updatedAtRaw.trim()
          ? updatedAtRaw.slice(0, 64)
          : new Date().toISOString();
      return [
        cleanSlug,
        {
          percent: Math.max(0, Math.min(100, Math.round(pct))),
          updatedAt,
        },
      ] as const;
    })
    .filter((x): x is readonly [string, ReadingProgressRecord] => Boolean(x))
    .sort((a, b) => b[1].updatedAt.localeCompare(a[1].updatedAt))
    .slice(0, 100);
  return Object.fromEntries(entries);
}

export function mergeReadingProgressMaps(
  localMap: Record<string, ReadingProgressRecord>,
  remoteMap: Record<string, ReadingProgressRecord> | undefined
): Record<string, ReadingProgressRecord> {
  const cleanLocal = sanitizeReadingProgressMap(localMap);
  const cleanRemote = sanitizeReadingProgressMap(remoteMap);
  const merged: Record<string, ReadingProgressRecord> = { ...cleanRemote };
  for (const [slug, localEntry] of Object.entries(cleanLocal)) {
    const existing = merged[slug];
    if (!existing) {
      merged[slug] = localEntry;
    } else {
      const bestPercent = Math.max(existing.percent, localEntry.percent);
      const newestTime =
        localEntry.updatedAt >= existing.updatedAt ? localEntry.updatedAt : existing.updatedAt;
      merged[slug] = { percent: bestPercent, updatedAt: newestTime };
    }
  }
  return sanitizeReadingProgressMap(merged);
}

export function getAllSavedReadingProgress(): Record<string, ReadingProgressRecord> {
  try {
    const raw = window.localStorage.getItem(LOCAL_READING_PROGRESS_KEY);
    if (!raw) return {};
    return sanitizeReadingProgressMap(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function getSavedReadingProgress(slug: string): ReadingProgressRecord | null {
  if (!slug) return null;
  const all = getAllSavedReadingProgress();
  const entry = all[slugify(slug)] || all[slug];
  if (!entry || typeof entry.percent !== 'number') return null;
  return entry;
}

export function scheduleReadingProgressCloudSync(delayMs = 2200): void {
  if (typeof window === 'undefined') return;
  if (progressSyncTimer) {
    globalThis.clearTimeout(progressSyncTimer);
  }
  progressSyncTimer = globalThis.setTimeout(async () => {
    progressSyncTimer = null;
    try {
      const auth = await getAuthLazy();
      const user = auth.currentUser;
      if (!user || !user.emailVerified) return;
      await syncReadingProgressToReaderLibrary(user.uid, getAllSavedReadingProgress());
    } catch {
      // Non-blocking background sync
    }
  }, delayMs);
}

export function saveReadingProgress(
  slug: string,
  percent: number,
  options?: { force?: boolean }
): void {
  if (!slug || !Number.isFinite(percent)) return;
  const cleanSlug = slugify(slug);
  if (!cleanSlug) return;
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  if (clamped < 4 && !options?.force) return;
  try {
    const all = getAllSavedReadingProgress();
    const prev = all[cleanSlug];
    // Preserve completion or update milestone meaningfully
    const nextPercent =
      !options?.force && prev?.percent && prev.percent >= 95
        ? 100
        : !options?.force && prev?.percent
          ? Math.max(prev.percent, clamped)
          : clamped;

    const changed = !prev || prev.percent !== nextPercent;
    all[cleanSlug] = {
      percent: nextPercent,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(LOCAL_READING_PROGRESS_KEY, JSON.stringify(sanitizeReadingProgressMap(all)));
    if (changed) {
      window.dispatchEvent(new CustomEvent(READING_PROGRESS_EVENT, { detail: { slug: cleanSlug, percent: nextPercent } }));
      scheduleReadingProgressCloudSync(options?.force ? 100 : 2200);
    }
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

export function markArticleCompleted(slug: string): void {
  saveReadingProgress(slug, 100, { force: true });
}

export function clearReadingProgressForSlug(slug: string): void {
  if (!slug) return;
  const cleanSlug = slugify(slug);
  try {
    const all = getAllSavedReadingProgress();
    if (!(cleanSlug in all) && !(slug in all)) return;
    delete all[cleanSlug];
    delete all[slug];
    window.localStorage.setItem(LOCAL_READING_PROGRESS_KEY, JSON.stringify(all));
    window.dispatchEvent(new CustomEvent(READING_PROGRESS_EVENT, { detail: { slug: cleanSlug, percent: 0 } }));
    void (async () => {
      try {
        const auth = await getAuthLazy();
        const user = auth.currentUser;
        if (!user || !user.emailVerified) return;
        const existing = await fetchReaderLibrary(user.uid);
        await saveReaderLibrary(user.uid, {
          savedSlugs: existing?.savedSlugs ?? getSavedShelfSlugs(),
          readingProgress: all,
          newsletterCadence: existing?.newsletterCadence || 'sunday_dispatch',
          newsletterOptIn: Boolean(existing?.newsletterOptIn),
        });
      } catch {
        // non-blocking
      }
    })();
  } catch {
    // ignore storage errors
  }
}

export function clearAllReadingProgressLocal(): void {
  try {
    window.localStorage.removeItem(LOCAL_READING_PROGRESS_KEY);
    window.dispatchEvent(new CustomEvent(READING_PROGRESS_EVENT));
  } catch {
    // ignore storage errors
  }
}

// ---------- NO-ACCOUNT SUNDAY READING SHELF & QUOTE MARGINALIA ----------

const LOCAL_SHELF_KEY = 'nn-reading-shelf';
const LOCAL_QUOTES_KEY = 'nn-saved-quotes';
const LOCAL_REACTION_COUNTS_KEY = 'nn-article-reaction-counts';
const LOCAL_REACTION_VOTE_PREFIX = 'nn-reacted-';
const LOCAL_ACTIVITY_KEY = 'nn-editorial-activity-local';

export interface SavedQuoteEntry {
  id: string;
  slug: string;
  title: string;
  quote: string;
  savedAt: string;
}

export function getSavedShelfSlugs(): string[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_SHELF_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function isSavedOnShelf(slug: string): boolean {
  if (!slug) return false;
  return getSavedShelfSlugs().includes(slug);
}

export function toggleSavedShelfSlug(slug: string): { saved: boolean; slugs: string[] } {
  if (!slug) return { saved: false, slugs: getSavedShelfSlugs() };
  const current = getSavedShelfSlugs();
  const exists = current.includes(slug);
  const next = exists ? current.filter((s) => s !== slug) : [slug, ...current].slice(0, 50);
  try {
    window.localStorage.setItem(LOCAL_SHELF_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('nn-shelf-updated'));
  } catch {
    // ignore
  }
  return { saved: !exists, slugs: next };
}

export function getSavedQuotes(): SavedQuoteEntry[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_QUOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedQuoteEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalQuoteHighlight(input: {
  slug: string;
  title: string;
  quote: string;
}): SavedQuoteEntry[] {
  const cleanQuote = clampString(input.quote, 500);
  if (!cleanQuote) return getSavedQuotes();
  const existing = getSavedQuotes();
  const duplicate = existing.find((q) => q.quote === cleanQuote && q.slug === input.slug);
  if (duplicate) return existing;
  const next: SavedQuoteEntry[] = [
    {
      id: makeId('qt'),
      slug: input.slug,
      title: clampString(input.title, 200),
      quote: cleanQuote,
      savedAt: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 40);
  try {
    window.localStorage.setItem(LOCAL_QUOTES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('nn-shelf-updated'));
  } catch {
    // ignore
  }
  return next;
}

export function removeSavedQuote(id: string): SavedQuoteEntry[] {
  const existing = getSavedQuotes();
  const next = existing.filter((q) => q.id !== id);
  try {
    window.localStorage.setItem(LOCAL_QUOTES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('nn-shelf-updated'));
  } catch {
    // ignore
  }
  return next;
}

export function clearSavedQuotes(): void {
  try {
    window.localStorage.removeItem(LOCAL_QUOTES_KEY);
    window.dispatchEvent(new CustomEvent('nn-shelf-updated'));
  } catch {
    // ignore
  }
}

export function pickRandomArticle(articles: Article[], excludeSlug?: string): Article | undefined {
  if (articles.length === 0) return undefined;
  const progressMap = getAllSavedReadingProgress();
  const unreadPool = articles.filter(
    (a) => a.slug !== excludeSlug && (progressMap[a.slug]?.percent ?? 0) < 90
  );
  const pool =
    unreadPool.length > 0
      ? unreadPool
      : articles.filter((a) => a.slug !== excludeSlug);
  const source = pool.length > 0 ? pool : articles;
  return source[Math.floor(Math.random() * source.length)];
}

// ---------- "DID THIS LAND?" EDITORIAL REACTIONS ----------

const DEFAULT_REACTION_SEED: Record<string, Omit<ArticleReactionCounts, 'slug'>> = {
  'the-myth-of-the-patience-economy-in-lagos': { convinced: 18, other_side: 4, hit_close: 27 },
  'inside-the-bedroom-studios-redrawing-afrobeats': { convinced: 12, other_side: 2, hit_close: 9 },
  'why-hardware-tinkering-in-yaba-outlasts-hype-cycles': { convinced: 15, other_side: 3, hit_close: 6 },
  'floodlights-over-surulere-street-footballs-new-economy': { convinced: 11, other_side: 1, hit_close: 14 },
  'notes-on-leaving-the-group-chat-without-leaving-the-city': { convinced: 16, other_side: 5, hit_close: 34 },
  'the-other-side-did-remote-tech-money-hollow-out-local-offices': { convinced: 9, other_side: 13, hit_close: 12 },
  'the-verdict-why-honest-negative-reviews-matter-now': { convinced: 21, other_side: 6, hit_close: 8 },
};

function getLocalReactionCache(): Record<string, ArticleReactionCounts> {
  try {
    const raw = window.localStorage.getItem(LOCAL_REACTION_COUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, ArticleReactionCounts>) : {};
  } catch {
    return {};
  }
}

export function getLocalReactionVote(slug: string): ArticleReactionKey | null {
  if (!slug) return null;
  try {
    const val = window.localStorage.getItem(`${LOCAL_REACTION_VOTE_PREFIX}${slug}`);
    if (val === 'convinced' || val === 'other_side' || val === 'hit_close') return val;
    return null;
  } catch {
    return null;
  }
}

export async function fetchArticleReactions(slug: string): Promise<ArticleReactionCounts> {
  const cleanSlug = slugify(slug);
  const seed = DEFAULT_REACTION_SEED[cleanSlug] || { convinced: 0, other_side: 0, hit_close: 0 };
  const localCache = getLocalReactionCache()[cleanSlug];
  const fallback: ArticleReactionCounts = localCache || {
    slug: cleanSlug,
    ...seed,
  };

  if (!cleanSlug) return fallback;
  try {
    const snap = await getDoc(doc(db, 'article_reactions', cleanSlug));
    if (!snap.exists()) return fallback;
    const data = snap.data() as ArticleReactionCounts;
    return {
      slug: cleanSlug,
      convinced: Math.max(data.convinced || 0, localCache?.convinced || 0),
      other_side: Math.max(data.other_side || 0, localCache?.other_side || 0),
      hit_close: Math.max(data.hit_close || 0, localCache?.hit_close || 0),
      updatedAt: data.updatedAt,
    };
  } catch {
    return fallback;
  }
}

export async function fetchAllArticleReactionsForStaff(): Promise<ArticleReactionCounts[]> {
  const localCache = getLocalReactionCache();
  const merged = new Map<string, ArticleReactionCounts>();

  for (const [slug, counts] of Object.entries(DEFAULT_REACTION_SEED)) {
    merged.set(slug, { slug, ...counts });
  }
  for (const [slug, counts] of Object.entries(localCache)) {
    merged.set(slug, counts);
  }

  try {
    const snap = await getDocs(collection(db, 'article_reactions'));
    snap.docs.forEach((d) => {
      const data = d.data() as ArticleReactionCounts;
      const slug = data.slug || d.id;
      const prev = merged.get(slug);
      merged.set(slug, {
        slug,
        convinced: Math.max(data.convinced || 0, prev?.convinced || 0),
        other_side: Math.max(data.other_side || 0, prev?.other_side || 0),
        hit_close: Math.max(data.hit_close || 0, prev?.hit_close || 0),
        updatedAt: data.updatedAt,
      });
    });
  } catch {
    // fallback safely to local + seed totals
  }
  return Array.from(merged.values());
}

export async function submitArticleReaction(
  slug: string,
  reaction: ArticleReactionKey
): Promise<ArticleReactionCounts> {
  const cleanSlug = slugify(slug);
  const current = await fetchArticleReactions(cleanSlug);
  const alreadyVoted = getLocalReactionVote(cleanSlug);
  if (alreadyVoted) {
    return current;
  }

  const nextCounts: ArticleReactionCounts = {
    slug: cleanSlug,
    convinced: current.convinced + (reaction === 'convinced' ? 1 : 0),
    other_side: current.other_side + (reaction === 'other_side' ? 1 : 0),
    hit_close: current.hit_close + (reaction === 'hit_close' ? 1 : 0),
  };

  try {
    window.localStorage.setItem(`${LOCAL_REACTION_VOTE_PREFIX}${cleanSlug}`, reaction);
    const cache = getLocalReactionCache();
    cache[cleanSlug] = nextCounts;
    window.localStorage.setItem(LOCAL_REACTION_COUNTS_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage errors
  }

  try {
    const refDoc = doc(db, 'article_reactions', cleanSlug);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        slug: cleanSlug,
        convinced: reaction === 'convinced' ? 1 : 0,
        other_side: reaction === 'other_side' ? 1 : 0,
        hit_close: reaction === 'hit_close' ? 1 : 0,
        updatedAt: serverTimestamp(),
      });
    } else {
      const remote = snap.data() as ArticleReactionCounts;
      await updateDoc(refDoc, {
        convinced: (remote.convinced || 0) + (reaction === 'convinced' ? 1 : 0),
        other_side: (remote.other_side || 0) + (reaction === 'other_side' ? 1 : 0),
        hit_close: (remote.hit_close || 0) + (reaction === 'hit_close' ? 1 : 0),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // local cache preserves reaction seamlessly when offline/unseeded
  }

  return nextCounts;
}

// ---------- ADMIN NEWSROOM TRACKING: ACTIVITY LOG & PRODUCTION TASKS ----------

export function getLocalEditorialActivity(): EditorialActivityEvent[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_ACTIVITY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EditorialActivityEvent[]) : [];
  } catch {
    return [];
  }
}

export async function logEditorialActivity(input: {
  action: string;
  targetType: EditorialActivityEvent['targetType'];
  targetId: string;
  targetTitle: string;
  details?: string;
}): Promise<void> {
  const id = makeId('act');
  let actorUid = 'local-staff';
  let actorEmail = 'editorial@nervynoise.example';
  try {
    const auth = await getAuthLazy();
    if (auth.currentUser) {
      actorUid = auth.currentUser.uid;
      actorEmail = auth.currentUser.email || actorEmail;
    }
  } catch {
    // ignore
  }

  const localEntry: EditorialActivityEvent = {
    id,
    actorUid,
    actorEmail: clampString(actorEmail, 200),
    action: clampString(input.action, 120),
    targetType: input.targetType,
    targetId: clampString(input.targetId, 140),
    targetTitle: clampString(input.targetTitle, 220),
    details: input.details ? clampString(input.details, 500) : undefined,
    createdAt: new Date().toISOString(),
  };

  try {
    const prev = getLocalEditorialActivity();
    window.localStorage.setItem(LOCAL_ACTIVITY_KEY, JSON.stringify([localEntry, ...prev].slice(0, 80)));
  } catch {
    // ignore
  }

  if (actorUid === 'local-staff') return;
  try {
    const payload: Record<string, unknown> = {
      actorEmail: localEntry.actorEmail,
      actorUid,
      action: localEntry.action,
      targetType: localEntry.targetType,
      targetId: localEntry.targetId,
      targetTitle: localEntry.targetTitle,
      createdAt: serverTimestamp(),
    };
    if (localEntry.details) payload.details = localEntry.details;
    await setDoc(doc(db, 'editorial_activity', id), payload);
  } catch {
    // Best-effort Firestore logging; local activity log still retained
  }
}

export async function fetchEditorialActivity(): Promise<EditorialActivityEvent[]> {
  try {
    const q = query(collection(db, 'editorial_activity'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    if (snap.empty) return getLocalEditorialActivity();
    return snap.docs.map((d) => ({ ...(d.data() as EditorialActivityEvent), id: d.id }));
  } catch {
    return getLocalEditorialActivity();
  }
}

export async function fetchEditorialTasks(): Promise<EditorialTask[]> {
  try {
    const q = query(collection(db, 'editorial_tasks'), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as EditorialTask), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'editorial_tasks');
  }
}

export async function saveEditorialTask(
  task: Omit<EditorialTask, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  isNew: boolean
): Promise<string> {
  const id = task.id && /^[a-zA-Z0-9_-]+$/.test(task.id) ? task.id : makeId('tsk');
  const payload: Record<string, unknown> = {
    title: clampString(task.title, 220),
    departmentSlug: clampString(task.departmentSlug, 80),
    assigneeName: clampString(task.assigneeName, 120),
    stage: task.stage,
    priority: task.priority,
    updatedByUid: clampString(task.updatedByUid, 128),
    updatedAt: serverTimestamp(),
  };
  if (typeof task.issueNumber === 'number') payload.issueNumber = task.issueNumber;
  if (task.targetDate) payload.targetDate = clampString(task.targetDate, 64);
  if (task.notes) payload.notes = clampString(task.notes, 1200);

  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'editorial_tasks', id), payload);
    } else {
      await updateDoc(doc(db, 'editorial_tasks', id), payload);
    }
    void logEditorialActivity({
      action: isNew ? 'Commissioned production task' : `Updated assignment stage (${task.stage.replace(/_/g, ' ')})`,
      targetType: 'task',
      targetId: id,
      targetTitle: String(payload.title),
      details: `Assigned to ${task.assigneeName}`,
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `editorial_tasks/${id}`);
  }
}

export async function deleteEditorialTask(id: string, title?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'editorial_tasks', id));
    void logEditorialActivity({
      action: 'Removed production task',
      targetType: 'task',
      targetId: id,
      targetTitle: title || id,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `editorial_tasks/${id}`);
  }
}

// ---------- READER ACCOUNTS, MEMBERSHIPS & PAYMENT VERIFICATION ----------

export async function fetchMyMembership(uid: string): Promise<ReaderMembership | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'memberships', uid));
    if (!snap.exists()) return null;
    return snap.data() as ReaderMembership;
  } catch {
    return null;
  }
}

export async function fetchReaderLibrary(uid: string): Promise<ReaderLibrary | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'reader_library', uid));
    if (!snap.exists()) return null;
    return snap.data() as ReaderLibrary;
  } catch {
    return null;
  }
}

export async function saveReaderLibrary(
  uid: string,
  input: {
    savedSlugs: string[];
    readingProgress?: Record<string, ReadingProgressRecord>;
    newsletterCadence: NewsletterCadence;
    newsletterOptIn: boolean;
  }
): Promise<ReaderLibrary> {
  const cleanSlugs = Array.from(
    new Set(input.savedSlugs.map((s) => slugify(s)).filter(Boolean))
  ).slice(0, 100);
  const refDoc = doc(db, 'reader_library', uid);
  try {
    const existing = await getDoc(refDoc);
    const existingData = existing.exists() ? (existing.data() as ReaderLibrary) : null;
    const cleanProgress =
      input.readingProgress !== undefined
        ? sanitizeReadingProgressMap(input.readingProgress)
        : sanitizeReadingProgressMap(existingData?.readingProgress || getAllSavedReadingProgress());

    if (existing.exists()) {
      await updateDoc(refDoc, {
        savedSlugs: cleanSlugs,
        readingProgress: cleanProgress,
        newsletterCadence: input.newsletterCadence,
        newsletterOptIn: Boolean(input.newsletterOptIn),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(refDoc, {
        uid,
        savedSlugs: cleanSlugs,
        readingProgress: cleanProgress,
        newsletterCadence: input.newsletterCadence,
        newsletterOptIn: Boolean(input.newsletterOptIn),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      uid,
      savedSlugs: cleanSlugs,
      readingProgress: cleanProgress,
      newsletterCadence: input.newsletterCadence,
      newsletterOptIn: Boolean(input.newsletterOptIn),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `reader_library/${uid}`);
  }
}

export async function syncSavedSlugToReaderLibrary(
  uid: string,
  slugs: string[]
): Promise<void> {
  if (!uid) return;
  try {
    const existing = await fetchReaderLibrary(uid);
    await saveReaderLibrary(uid, {
      savedSlugs: slugs,
      readingProgress: existing?.readingProgress ?? getAllSavedReadingProgress(),
      newsletterCadence: existing?.newsletterCadence || 'sunday_dispatch',
      newsletterOptIn: Boolean(existing?.newsletterOptIn),
    });
  } catch {
    // Non-blocking cloud shelf sync; localStorage shelf remains intact
  }
}

export async function syncReadingProgressToReaderLibrary(
  uid: string,
  localProgress?: Record<string, ReadingProgressRecord>
): Promise<void> {
  if (!uid) return;
  try {
    const existing = await fetchReaderLibrary(uid);
    const mergedProgress = mergeReadingProgressMaps(
      localProgress ?? getAllSavedReadingProgress(),
      existing?.readingProgress
    );
    try {
      window.localStorage.setItem(LOCAL_READING_PROGRESS_KEY, JSON.stringify(mergedProgress));
    } catch {
      // ignore storage errors
    }
    await saveReaderLibrary(uid, {
      savedSlugs: existing?.savedSlugs ?? getSavedShelfSlugs(),
      readingProgress: mergedProgress,
      newsletterCadence: existing?.newsletterCadence || 'sunday_dispatch',
      newsletterOptIn: Boolean(existing?.newsletterOptIn),
    });
  } catch {
    // Non-blocking cloud reading progress sync
  }
}

export async function updateReaderDisplayName(uid: string, displayName: string): Promise<void> {
  const cleanName = clampString(displayName, 120);
  if (cleanName.length < 2) {
    throw new Error('Display name must be at least 2 characters.');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchMyNewsletterSubscriptions(uid: string): Promise<NewsletterSubscriber[]> {
  if (!uid) return [];
  try {
    const q = query(collection(db, 'newsletter_subscribers'), where('uid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as NewsletterSubscriber), id: d.id }));
  } catch {
    return [];
  }
}

export async function updateMyNewsletterSubscription(
  subscriberId: string,
  patch: {
    status?: 'active' | 'unsubscribed';
    cadence?: NewsletterCadence;
    name?: string;
  }
): Promise<void> {
  const update: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.status) update.status = patch.status;
  if (patch.cadence) update.cadence = patch.cadence;
  if (patch.name !== undefined) update.name = clampString(patch.name, 120);
  try {
    await updateDoc(doc(db, 'newsletter_subscribers', subscriberId), update);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `newsletter_subscribers/${subscriberId}`);
  }
}

export async function fetchAllMembershipsForStaff(): Promise<ReaderMembership[]> {
  try {
    const snap = await getDocs(collection(db, 'memberships'));
    return snap.docs.map((d) => d.data() as ReaderMembership);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'memberships');
  }
}

export async function fetchUsersForSuperAdmin(): Promise<UserAccount[]> {
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserAccount);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function upsertMembershipByEditor(input: {
  uid: string;
  email: string;
  tier: MembershipTier;
  status: MembershipStatus;
  source: MembershipSource;
  planLabel?: string;
  expiresAt?: string;
  providerReference?: string;
  grantedByUid: string;
}): Promise<void> {
  const uid = clampString(input.uid, 128);
  const email = clampString(input.email.toLowerCase(), FIELD_LIMITS.emailMax);
  if (!uid || !email) {
    throw new Error('Reader Firebase UID and verified email are required.');
  }
  const refDoc = doc(db, 'memberships', uid);
  try {
    const existing = await getDoc(refDoc);
    const payload: Record<string, unknown> = {
      uid,
      email,
      tier: input.tier,
      status: input.status,
      source: input.source,
      grantedByUid: clampString(input.grantedByUid, 128),
      updatedAt: serverTimestamp(),
    };
    if (input.planLabel?.trim()) payload.planLabel = clampString(input.planLabel, 120);
    if (input.expiresAt?.trim()) payload.expiresAt = clampString(input.expiresAt, 64);
    if (input.providerReference?.trim()) {
      payload.providerReference = clampString(input.providerReference, 160);
    }

    if (existing.exists()) {
      await updateDoc(refDoc, payload);
    } else {
      await setDoc(refDoc, { ...payload, createdAt: serverTimestamp() });
    }

    void logEditorialActivity({
      action: `Updated reader membership (${input.tier.replace(/_/g, ' ')} · ${input.status})`,
      targetType: 'membership',
      targetId: uid,
      targetTitle: email,
      details: input.planLabel ? `Plan: ${input.planLabel}` : undefined,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `memberships/${uid}`);
  }
}

export async function fetchPaymentStatus(): Promise<{
  paystackConfigured: boolean;
  stripeConfigured: boolean;
  plans: PaymentPlanSpec[];
}> {
  const res = await fetch('/api/payments/status');
  if (!res.ok) {
    throw new Error('Unable to load membership plans right now.');
  }
  return (await res.json()) as {
    paystackConfigured: boolean;
    stripeConfigured: boolean;
    plans: PaymentPlanSpec[];
  };
}

export async function startMembershipCheckout(
  idToken: string,
  input: { planId: PaymentPlanSpec['id']; provider: 'paystack' | 'stripe' }
): Promise<{
  ok: boolean;
  configured: boolean;
  mode?: string;
  message?: string;
  provider?: 'paystack' | 'stripe';
  checkoutUrl?: string;
  reference?: string;
  error?: string;
}> {
  const res = await fetch('/api/payments/checkout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as {
    ok: boolean;
    configured: boolean;
    mode?: string;
    message?: string;
    provider?: 'paystack' | 'stripe';
    checkoutUrl?: string;
    reference?: string;
    error?: string;
  };
  if (!res.ok && data.error) {
    throw new Error(data.error);
  }
  return data;
}

export async function verifyMembershipPayment(
  idToken: string,
  input: { provider: 'paystack' | 'stripe'; reference: string; planId: PaymentPlanSpec['id'] }
): Promise<{
  ok: boolean;
  verified?: boolean;
  tier?: 'fiction_member' | 'patron';
  planLabel?: string;
  reference?: string;
  error?: string;
}> {
  const res = await fetch('/api/payments/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as {
    ok: boolean;
    verified?: boolean;
    tier?: 'fiction_member' | 'patron';
    planLabel?: string;
    reference?: string;
    error?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Unable to verify membership payment.');
  }
  return data;
}





