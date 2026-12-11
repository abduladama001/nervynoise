/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { AuthProvider } from './context/AuthContext';
import { PublicationDataProvider } from './context/PublicationDataContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { BrandIntroSplash } from './components/BrandMarks';
import { PageTransition } from './components/EditorialMotion';
import { EditorialEmptyState, ErrorBoundary } from './components/EditorialPrimitives';
import { EditorialPageSkeleton } from './components/EditorialSkeletons';
import { useHead } from './components/SeoHead';
import {
  AnnouncementStrip,
  Footer,
  Masthead,
  MobileBottomNav,
} from './components/SiteChrome';
import { HomePage } from './pages/HomePage';

const StoriesPage = lazy(() =>
  import('./pages/StoriesPage').then((m) => ({ default: m.StoriesPage }))
);
const ArticlePage = lazy(() =>
  import('./pages/ArticlePage').then((m) => ({ default: m.ArticlePage }))
);
const IssuesArchivePage = lazy(() =>
  import('./pages/IssuesPages').then((m) => ({ default: m.IssuesArchivePage }))
);
const IssueOverviewPage = lazy(() =>
  import('./pages/IssuesPages').then((m) => ({ default: m.IssueOverviewPage }))
);
const IssueReaderPage = lazy(() =>
  import('./pages/IssuesPages').then((m) => ({ default: m.IssueReaderPage }))
);
const DepartmentsIndexPage = lazy(() =>
  import('./pages/DepartmentsPages').then((m) => ({ default: m.DepartmentsIndexPage }))
);
const DepartmentDetailPage = lazy(() =>
  import('./pages/DepartmentsPages').then((m) => ({ default: m.DepartmentDetailPage }))
);
const SeriesIndexPage = lazy(() =>
  import('./pages/SeriesPages').then((m) => ({ default: m.SeriesIndexPage }))
);
const SeriesDetailPage = lazy(() =>
  import('./pages/SeriesPages').then((m) => ({ default: m.SeriesDetailPage }))
);
const ContributorsIndexPage = lazy(() =>
  import('./pages/ContributorsPages').then((m) => ({ default: m.ContributorsIndexPage }))
);
const ContributorDetailPage = lazy(() =>
  import('./pages/ContributorsPages').then((m) => ({ default: m.ContributorDetailPage }))
);
const AboutPage = lazy(() =>
  import('./pages/StaticEditorialPages').then((m) => ({ default: m.AboutPage }))
);
const ManifestoPage = lazy(() =>
  import('./pages/StaticEditorialPages').then((m) => ({ default: m.ManifestoPage }))
);
const ContactPage = lazy(() =>
  import('./pages/StaticEditorialPages').then((m) => ({ default: m.ContactPage }))
);
const PoliciesPage = lazy(() =>
  import('./pages/StaticEditorialPages').then((m) => ({ default: m.PoliciesPage }))
);
const SubmitPage = lazy(() =>
  import('./pages/SubmitPage').then((m) => ({ default: m.SubmitPage }))
);
const MailroomPage = lazy(() =>
  import('./pages/MailroomPage').then((m) => ({ default: m.MailroomPage }))
);
const SearchPage = lazy(() =>
  import('./pages/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const DispatchPage = lazy(() =>
  import('./pages/DispatchPage').then((m) => ({ default: m.DispatchPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const EditorPage = lazy(() =>
  import('./pages/EditorPage').then((m) => ({ default: m.EditorPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const ReviewPage = lazy(() =>
  import('./pages/ReviewPage').then((m) => ({ default: m.ReviewPage }))
);

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    const targetId = hash.slice(1);
    const tryScroll = () => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return true;
      }
      return false;
    };

    if (tryScroll()) return;
    const t1 = window.setTimeout(tryScroll, 120);
    const t2 = window.setTimeout(tryScroll, 420);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [pathname, hash]);
  return null;
}

function RouteLoadingFallback() {
  return <EditorialPageSkeleton />;
}

function NotFoundPage() {
  useHead({
    title: '404 · Page Not Found — Nervy Noise',
    description:
      'The requested Nervy Noise dispatch or archive route could not be found. Return to the front page, issue archive, or search.',
    path: typeof window !== 'undefined' ? window.location.pathname : '/404',
    noIndex: true,
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-24">
      <EditorialEmptyState
        mark="nn"
        eyebrow="404 · Page Not Found"
        title="This dispatch does not exist."
        description="The page may have moved, been retired in an archive update, or never went to press. Return to the front page, browse Issues, or search the publication."
        actionTo="/"
        actionLabel="Return to Front Page"
      />
      <nav aria-label="Recovery links" className="mt-6 sm:mt-8 grid grid-cols-2 sm:flex sm:flex-wrap justify-center gap-2.5 sm:gap-3.5">
        <Link
          to="/issues"
          className="nn-glass nn-card-interactive rounded-xl px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B] underline decoration-[#07524C]/50 dark:decoration-[#C9A24B]/50 underline-offset-4 hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 min-h-[44px] inline-flex items-center justify-center"
        >
          Issue Archive
        </Link>
        <Link
          to="/stories"
          className="nn-glass nn-card-interactive rounded-xl px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B] underline decoration-[#07524C]/50 dark:decoration-[#C9A24B]/50 underline-offset-4 hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 min-h-[44px] inline-flex items-center justify-center"
        >
          All Stories
        </Link>
        <Link
          to="/dispatch"
          className="nn-glass nn-card-interactive rounded-xl px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B] underline decoration-[#07524C]/50 dark:decoration-[#C9A24B]/50 underline-offset-4 hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 min-h-[44px] inline-flex items-center justify-center"
        >
          Sunday Dispatch
        </Link>
        <Link
          to="/search"
          className="nn-glass nn-card-interactive rounded-xl px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#07524C] dark:text-[#C9A24B] underline decoration-[#07524C]/50 dark:decoration-[#C9A24B]/50 underline-offset-4 hover:decoration-[#DC3322] dark:hover:decoration-[#FF5A45] hover:decoration-2 min-h-[44px] inline-flex items-center justify-center"
        >
          Search Archive
        </Link>
      </nav>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const { reduceMotion } = useTheme();
  const [showBrandIntro, setShowBrandIntro] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('nn-intro-seen') !== '1';
    } catch {
      return true;
    }
  });
  const handleIntroComplete = useCallback(() => {
    try {
      window.sessionStorage.setItem('nn-intro-seen', '1');
    } catch {
      // ignore storage failure
    }
    setShowBrandIntro(false);
  }, []);

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <AnimatePresence>
        {showBrandIntro && (
          <BrandIntroSplash visible={showBrandIntro} onComplete={handleIntroComplete} />
        )}
      </AnimatePresence>
      <div className="relative min-h-screen flex flex-col nn-canvas-bg text-[#0C1F1E] dark:text-[#E6EFEC] overflow-x-clip">
        <div aria-hidden="true" className="no-print nn-paper-grain" />

        <ScrollManager />
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AnnouncementStrip />
        <Masthead />
        <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 outline-none">
          <PageTransition key={location.pathname} routeKey={location.pathname}>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/stories" element={<StoriesPage />} />
                  <Route path="/stories/:slug" element={<ArticlePage />} />

                  <Route path="/issues" element={<IssuesArchivePage />} />
                  <Route path="/issues/:number" element={<IssueOverviewPage />} />
                  <Route path="/issues/:number/read" element={<IssueReaderPage />} />

                  <Route path="/departments" element={<DepartmentsIndexPage />} />
                  <Route path="/departments/:slug" element={<DepartmentDetailPage />} />
                  <Route
                    path="/opinion-desk"
                    element={<DepartmentDetailPage forcedSlug="opinion-desk" />}
                  />
                  <Route
                    path="/culture-club"
                    element={<DepartmentDetailPage forcedSlug="culture-club" />}
                  />
                  <Route
                    path="/the-interface"
                    element={<DepartmentDetailPage forcedSlug="the-interface" />}
                  />
                  <Route
                    path="/the-touchline"
                    element={<DepartmentDetailPage forcedSlug="the-touchline" />}
                  />
                  <Route
                    path="/the-reflection"
                    element={<DepartmentDetailPage forcedSlug="the-reflection" />}
                  />
                  <Route
                    path="/the-verdict"
                    element={<DepartmentDetailPage forcedSlug="the-verdict" />}
                  />

                  <Route path="/series" element={<SeriesIndexPage />} />
                  <Route path="/series/:slug" element={<SeriesDetailPage />} />
                  <Route path="/reviews/:slug" element={<ReviewPage />} />

                  <Route path="/contributors" element={<ContributorsIndexPage />} />
                  <Route path="/contributors/:slug" element={<ContributorDetailPage />} />

                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/manifesto" element={<ManifestoPage />} />
                  <Route path="/dispatch" element={<DispatchPage />} />
                  <Route path="/settings" element={<AccountPage defaultTab="appearance" />} />
                  <Route path="/account" element={<AccountPage defaultTab="profile" />} />
                  <Route path="/submit" element={<SubmitPage />} />
                  <Route path="/mailroom" element={<MailroomPage />} />
                  <Route path="/the-mailroom" element={<MailroomPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/policies" element={<PoliciesPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/editor" element={<EditorPage />} />
                  <Route path="/admin" element={<AdminPage />} />

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </PageTransition>
        </main>
        <Footer />
        <MobileBottomNav />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PublicationDataProvider>
          <BrowserRouter>
            <ErrorBoundary>
              <AppShell />
            </ErrorBoundary>
          </BrowserRouter>
        </PublicationDataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
