import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { BOOTSTRAP_ADMIN_EMAIL, db, getAuthLazy } from '../lib/firebase';
import {
  ensureUserAccountDoc,
  fetchMyMembership,
  fetchReaderLibrary,
  getAllSavedReadingProgress,
  getSavedShelfSlugs,
  mergeReadingProgressMaps,
  READING_PROGRESS_EVENT,
  saveReaderLibrary,
} from '../services/editorialService';
import type { ReaderMembership, UserRole } from '../types/editorial';

interface AuthContextValue {
  user: User | null;
  role: UserRole;
  membership: ReaderMembership | null;
  isActiveMember: boolean;
  authReady: boolean;
  isSuperAdmin: boolean;
  isEditor: boolean;
  isContributor: boolean;
  isStaff: boolean;
  authError: string | null;
  isSigningIn: boolean;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshMembership: () => Promise<ReaderMembership | null>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>('reader');
  const [membership, setMembership] = useState<ReaderMembership | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const signInInFlightRef = useRef(false);

  const syncShelfWithAccount = useCallback(async (uid: string) => {
    try {
      const localSlugs = getSavedShelfSlugs();
      const localProgress = getAllSavedReadingProgress();
      const remote = await fetchReaderLibrary(uid);
      if (remote) {
        const merged = Array.from(new Set([...localSlugs, ...(remote.savedSlugs || [])])).slice(
          0,
          100
        );
        const mergedProgress = mergeReadingProgressMaps(localProgress, remote.readingProgress);
        try {
          window.localStorage.setItem('nn-reading-shelf', JSON.stringify(merged));
          window.localStorage.setItem('nn-reading-progress', JSON.stringify(mergedProgress));
          window.dispatchEvent(new CustomEvent('nn-shelf-updated'));
          window.dispatchEvent(new CustomEvent(READING_PROGRESS_EVENT));
        } catch {
          // ignore storage errors
        }
        const slugsChanged = merged.length !== (remote.savedSlugs || []).length;
        const progressChanged =
          Object.keys(mergedProgress).length !== Object.keys(remote.readingProgress || {}).length ||
          Object.entries(mergedProgress).some(
            ([k, v]) => (remote.readingProgress?.[k]?.percent ?? -1) !== v.percent
          );
        if (slugsChanged || progressChanged) {
          await saveReaderLibrary(uid, {
            savedSlugs: merged,
            readingProgress: mergedProgress,
            newsletterCadence: remote.newsletterCadence || 'sunday_dispatch',
            newsletterOptIn: Boolean(remote.newsletterOptIn),
          });
        }
      } else if (localSlugs.length > 0 || Object.keys(localProgress).length > 0) {
        await saveReaderLibrary(uid, {
          savedSlugs: localSlugs,
          readingProgress: localProgress,
          newsletterCadence: 'sunday_dispatch',
          newsletterOptIn: false,
        });
      }
    } catch {
      // Non-blocking sync; local shelf & reading progress remain available
    }
  }, []);

  const refreshMembership = useCallback(async () => {
    if (!user) {
      setMembership(null);
      return null;
    }
    const next = await fetchMyMembership(user.uid);
    setMembership(next);
    return next;
  }, [user]);

  useEffect(() => {
    let active = true;
    let unsub: (() => void) | undefined;

    const initAuth = async () => {
      try {
        const [{ onAuthStateChanged }, auth] = await Promise.all([
          import('firebase/auth'),
          getAuthLazy(),
        ]);
        if (!active) return;

        unsub = onAuthStateChanged(auth, async (firebaseUser) => {
          setUser(firebaseUser);
          setAuthError(null);

          if (!firebaseUser) {
            setRole('reader');
            setMembership(null);
            setAuthReady(true);
            return;
          }

          try {
            const isBootstrap =
              Boolean(firebaseUser.emailVerified) &&
              firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;

            if (isBootstrap) {
              setRole('super_admin');
            } else {
              const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
              if (adminDoc.exists()) {
                const adminRole = adminDoc.data().role as UserRole;
                setRole(adminRole || 'contributor');
              } else {
                setRole('reader');
              }
            }

            await ensureUserAccountDoc({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              emailVerified: firebaseUser.emailVerified,
            });

            const [loadedMembership] = await Promise.all([
              fetchMyMembership(firebaseUser.uid),
              firebaseUser.emailVerified ? syncShelfWithAccount(firebaseUser.uid) : Promise.resolve(),
            ]);
            if (active) setMembership(loadedMembership);
          } catch (err) {
            console.warn('Auth role resolution fallback:', err);
            if (
              firebaseUser.emailVerified &&
              firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
            ) {
              setRole('super_admin');
            } else {
              setRole('reader');
            }
          } finally {
            setAuthReady(true);
          }
        });
      } catch (err) {
        console.warn('Auth lazy init failed:', err);
        if (active) setAuthReady(true);
      }
    };

    const isAccountOrStaffRoute =
      typeof window !== 'undefined' &&
      (window.location.pathname.startsWith('/admin') ||
        window.location.pathname.startsWith('/editor') ||
        window.location.pathname.startsWith('/account') ||
        window.location.pathname.startsWith('/stories/'));

    if (isAccountOrStaffRoute) {
      void initAuth();
    } else if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(() => void initAuth(), { timeout: 1000 });
      return () => {
        active = false;
        window.cancelIdleCallback(idleId);
        unsub?.();
      };
    } else {
      const timer = globalThis.setTimeout(() => void initAuth(), 150);
      return () => {
        active = false;
        globalThis.clearTimeout(timer);
        unsub?.();
      };
    }

    return () => {
      active = false;
      unsub?.();
    };
  }, [syncShelfWithAccount]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signInWithGoogle = async () => {
    if (signInInFlightRef.current) return;
    signInInFlightRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const [{ GoogleAuthProvider, signInWithPopup }, auth] = await Promise.all([
        import('firebase/auth'),
        getAuthLazy(),
      ]);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/cancelled-popup-request') {
        setAuthError(
          'A previous Google sign-in popup was superseded or left open. Close any stray sign-in window and click Sign In with Google once.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError(
          'The Google sign-in window was closed before finishing. Click Sign In with Google to try again.'
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google sign-in popup. Allow popups for this site and click Sign In with Google again.'
        );
      } else {
        const message =
          err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
        setAuthError(message);
      }
    } finally {
      signInInFlightRef.current = false;
      setIsSigningIn(false);
    }
  };

  const logout = async () => {
    const [{ signOut }, auth] = await Promise.all([
      import('firebase/auth'),
      getAuthLazy(),
    ]);
    await signOut(auth);
    setRole('reader');
    setMembership(null);
  };

  const getIdToken = useCallback(
    async (forceRefresh = false) => {
      if (!user) return null;
      try {
        return await user.getIdToken(forceRefresh);
      } catch {
        return null;
      }
    },
    [user]
  );

  const isSuperAdmin = role === 'super_admin';
  const isEditor = role === 'super_admin' || role === 'editor';
  const isContributor = role === 'contributor' || isEditor;
  const isStaff = isContributor;
  const isActiveMember =
    Boolean(user?.emailVerified) &&
    Boolean(membership) &&
    (membership!.status === 'active' || membership!.status === 'grace') &&
    (membership!.tier === 'fiction_member' || membership!.tier === 'patron');

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        membership,
        isActiveMember,
        authReady,
        isSuperAdmin,
        isEditor,
        isContributor,
        isStaff,
        authError,
        isSigningIn,
        clearAuthError,
        signInWithGoogle,
        logout,
        refreshMembership,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
