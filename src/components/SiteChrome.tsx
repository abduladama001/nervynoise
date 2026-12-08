import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  ChevronDown,
  Compass,
  FileText,
  Home,
  Info,
  Layers,
  LayoutGrid,
  Mail,
  Menu,
  MessageSquare,
  PenLine,
  Scale,
  Search,
  Shield,
  SlidersHorizontal,
  User,
  Users,
  X,
} from 'lucide-react';
import { usePublicationData } from '../context/PublicationDataContext';
import { useAuth } from '../context/AuthContext';
import { searchPublicationContent } from '../services/editorialService';
import { PublicationStamp, SingleNMark, StackedWordmark } from './BrandMarks';
import { EDITORIAL_EASE } from './EditorialMotion';
import { AccessibleFilterBar, EditorialEmptyState, NewsletterForm } from './EditorialPrimitives';

type HeaderSearchScope =
  | 'all'
  | 'stories'
  | 'issues'
  | 'departments'
  | 'series'
  | 'contributors'
  | 'reviews';

export function AnnouncementStrip() {
  const { settings } = usePublicationData();
  if (!settings.announcementActive || !settings.announcementText) return null;

  return (
    <div className="no-print relative z-40 bg-[#07524C]/95 backdrop-blur-md text-[#F6F2EA] dark:bg-[#102826]/95 border-b border-[#DC3322]/70 dark:border-[#FF5A45]/70 px-4 py-1.5 text-center">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-display tracking-wide">
        <span>{settings.announcementText}</span>
        {settings.announcementLink && (
          <Link
            to={settings.announcementLink}
            className="text-[#FFC45B] font-bold whitespace-nowrap shrink-0 hover:underline underline-offset-4"
          >
            Open Issue →
          </Link>
        )}
      </div>
    </div>
  );
}

export function Masthead() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<HeaderSearchScope>('all');

  const { user, isActiveMember, isStaff } = useAuth();
  const { articles, issues, departments, contributors, reviews, rankings } =
    usePublicationData();

  const location = useLocation();
  const navigate = useNavigate();
  const headerRef = useRef<HTMLElement | null>(null);
  const searchBtnRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchResultsRef = useRef<HTMLDivElement | null>(null);
  const searchPanelRef = useRef<HTMLDivElement | null>(null);
  const exploreBtnRef = useRef<HTMLButtonElement | null>(null);
  const explorePanelRef = useRef<HTMLDivElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);

  const latestIssue = issues[0];
  const latestIssueNumber = latestIssue?.number ?? 1;
  const latestIssueLabel = `Issue ${String(latestIssueNumber).padStart(2, '0')}`;

  const firstName = user?.displayName?.trim().split(/\s+/)[0] || '';

  const primaryNavLinks = [
    { to: '/stories', label: 'Stories', icon: BookOpen },
    { to: '/issues', label: 'Issues', icon: Layers },
    { to: '/departments', label: 'Desks', icon: Compass },
    { to: '/the-verdict', label: 'The Verdict', icon: Award },
  ];

  const isExploreRoute = [
    '/dispatch',
    '/mailroom',
    '/the-mailroom',
    '/the-reflection',
    '/submit',
    '/series',
    '/contributors',
    '/about',
    '/manifesto',
    '/policies',
    '/contact',
  ].some((p) => location.pathname === p || location.pathname.startsWith(p + '/'));

  const mobileMenuGroups = [
    {
      title: 'Read & Explore',
      items: [
        { to: '/', label: 'Front Page', icon: Home },
        { to: '/stories', label: 'Stories', icon: BookOpen },
        { to: '/issues', label: latestIssueLabel, icon: Layers },
        { to: '/departments', label: 'Departments', icon: Compass },
        { to: '/series', label: 'Series', icon: Bookmark },
        { to: '/the-verdict', label: 'The Verdict', icon: Award },
      ],
    },
    {
      title: 'Community & Dispatch',
      items: [
        { to: '/dispatch', label: 'Sunday Dispatch', icon: Mail },
        { to: '/mailroom', label: 'The Mailroom', icon: MessageSquare },
        { to: '/the-reflection', label: 'Reflection', icon: Scale },
        { to: '/submit', label: 'Submit Pitch', icon: PenLine },
      ],
    },
    {
      title: 'Publication',
      items: [
        { to: '/contributors', label: 'Contributors', icon: Users },
        { to: '/about', label: 'About & Press', icon: Info },
        { to: '/policies', label: 'Policies', icon: FileText },
        { to: '/contact', label: 'Contact', icon: Mail },
      ],
    },
    {
      title: 'Account & Settings',
      items: [
        {
          to: '/settings',
          label: 'Settings & Theme',
          icon: SlidersHorizontal,
        },
        {
          to: '/account',
          label: user ? (isActiveMember ? 'Member Desk' : 'Account') : 'Sign In',
          icon: User,
        },
        {
          to: '/settings?tab=shelf',
          label: 'Saved Shelf',
          icon: Bookmark,
        },
        {
          to: '/admin',
          label: isStaff ? 'Editorial Desk' : 'Staff Console',
          icon: Shield,
        },
      ],
    },
  ];

  // Close drawers on route change
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    setExploreOpen(false);
    setOpenMobileGroup(null);
  }, [location.pathname, location.search]);

  // Focus search input when drawer opens
  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(id);
    }
  }, [searchOpen]);

  // Move focus into mobile drawer when opened and reset collapsed groups when closed
  useEffect(() => {
    if (menuOpen) {
      const id = window.setTimeout(() => {
        const firstLink = menuPanelRef.current?.querySelector<HTMLElement>('a, button');
        firstLink?.focus();
      }, 20);
      return () => window.clearTimeout(id);
    } else {
      setOpenMobileGroup(null);
    }
  }, [menuOpen]);

  // Global keyboard shortcuts + drawer focus containment + outside click dismissal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMenuOpen(false);
        setExploreOpen(false);
        setSearchOpen((prev) => !prev);
        return;
      }

      if (e.key === '/' && !isInput && !searchOpen) {
        e.preventDefault();
        setMenuOpen(false);
        setExploreOpen(false);
        setSearchOpen(true);
        return;
      }

      if (e.key === 'Escape' && searchOpen) {
        e.preventDefault();
        setSearchOpen(false);
        searchBtnRef.current?.focus();
        return;
      }

      if (e.key === 'Escape' && exploreOpen) {
        e.preventDefault();
        setExploreOpen(false);
        exploreBtnRef.current?.focus();
        return;
      }

      if (e.key === 'Escape' && menuOpen) {
        e.preventDefault();
        setMenuOpen(false);
        menuBtnRef.current?.focus();
        return;
      }

      if (e.key === 'Tab' && (searchOpen || menuOpen)) {
        const container = searchOpen ? searchPanelRef.current : menuPanelRef.current;
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const onPointerDown = (e: MouseEvent) => {
      if (!searchOpen && !menuOpen && !exploreOpen) return;
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setMenuOpen(false);
        setExploreOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [searchOpen, menuOpen, exploreOpen]);

  const searchResults = useMemo(
    () =>
      searchPublicationContent(
        { articles, issues, departments, contributors, reviews, rankings },
        searchQuery
      ),
    [articles, issues, departments, contributors, reviews, rankings, searchQuery]
  );

  const scopeOptions = useMemo(
    () => [
      { value: 'all' as const, label: 'All', count: searchResults.totalCount },
      { value: 'stories' as const, label: 'Stories', count: searchResults.articles.length },
      { value: 'issues' as const, label: 'Issues', count: searchResults.issues.length },
      {
        value: 'departments' as const,
        label: 'Desks',
        count: searchResults.departments.length,
      },
      { value: 'series' as const, label: 'Series', count: searchResults.series.length },
      {
        value: 'contributors' as const,
        label: 'Writers',
        count: searchResults.contributors.length,
      },
      { value: 'reviews' as const, label: 'Reviews', count: searchResults.reviews.length },
    ],
    [searchResults]
  );

  const scopedCount = useMemo(() => {
    switch (searchScope) {
      case 'stories':
        return searchResults.articles.length;
      case 'issues':
        return searchResults.issues.length;
      case 'departments':
        return searchResults.departments.length;
      case 'series':
        return searchResults.series.length;
      case 'contributors':
        return searchResults.contributors.length;
      case 'reviews':
        return searchResults.reviews.length;
      case 'all':
      default:
        return searchResults.totalCount;
    }
  }, [searchScope, searchResults]);

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (searchScope !== 'all') params.set('type', searchScope);
    const qs = params.toString();
    setSearchOpen(false);
    navigate(qs ? `/search?${qs}` : '/search');
  };

  const resetHeaderSearch = () => {
    setSearchQuery('');
    setSearchScope('all');
    searchInputRef.current?.focus();
  };

  return (
    <>
      <AnimatePresence>
        {(searchOpen || menuOpen || exploreOpen) && (
          <motion.div
            key="masthead-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            aria-hidden="true"
            onClick={() => {
              setSearchOpen(false);
              setMenuOpen(false);
              setExploreOpen(false);
            }}
            className="no-print fixed inset-0 z-30 bg-[#0C1F1E]/35 dark:bg-[#071716]/75 backdrop-blur-[1px]"
          />
        )}
      </AnimatePresence>

      <header
        ref={headerRef}
        className="no-print sticky top-0 z-40 nn-glass-strong border-x-0 border-t-0"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[56px] md:h-[62px] lg:h-[68px] flex items-center justify-between gap-2 md:gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="group inline-flex items-center shrink-0"
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen(false);
              setExploreOpen(false);
            }}
          >
            <StackedWordmark size="sm" withEcho animateEntrance />
          </Link>

          {/* Zone 2: Clean single-line Primary Navigation with icons & grouped Explore */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-0.5 lg:gap-1.5 xl:gap-2 font-display text-[13px] lg:text-[13.5px] font-semibold text-[#0C1F1E] dark:text-[#E6EFEC]"
          >
            {primaryNavLinks.map((link) => {
              const Icon = link.icon;
              const active =
                location.pathname === link.to ||
                (link.to !== '/' && location.pathname.startsWith(link.to + '/'));
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-2 lg:px-3 py-2 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#07524C] dark:text-[#FFC45B] bg-[#07524C]/[0.08] dark:bg-[#FFC45B]/[0.12]'
                      : 'text-[#0C1F1E]/85 dark:text-[#E6EFEC]/85 hover:text-[#07524C] dark:hover:text-[#FFC45B] hover:bg-[#0C1F1E]/[0.04] dark:hover:bg-[#E6EFEC]/[0.06]'
                  }`}
                >
                  <Icon className="hidden lg:inline-block w-4 h-4 shrink-0 opacity-85" aria-hidden="true" />
                  <span>{link.label}</span>
                  {active && (
                    <motion.span
                      layoutId="masthead-nav-underline"
                      transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                      aria-hidden="true"
                      className="absolute left-2.5 right-2.5 lg:left-3 lg:right-3 -bottom-[1px] h-[2px] rounded-full bg-[#DC3322] dark:bg-[#FF5A45]"
                    />
                  )}
                </Link>
              );
            })}

            <button
              ref={exploreBtnRef}
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setMenuOpen(false);
                setExploreOpen((prev) => !prev);
              }}
              aria-expanded={exploreOpen}
              aria-controls="desktop-explore-panel"
              className={`relative inline-flex items-center gap-1 rounded-xl px-2 lg:px-3 py-2 whitespace-nowrap shrink-0 transition-colors ${
                exploreOpen || isExploreRoute
                  ? 'text-[#07524C] dark:text-[#FFC45B] bg-[#07524C]/[0.08] dark:bg-[#FFC45B]/[0.12]'
                  : 'text-[#0C1F1E]/85 dark:text-[#E6EFEC]/85 hover:text-[#07524C] dark:hover:text-[#FFC45B] hover:bg-[#0C1F1E]/[0.04] dark:hover:bg-[#E6EFEC]/[0.06]'
              }`}
            >
              <LayoutGrid className="hidden lg:inline-block w-4 h-4 shrink-0 opacity-85" aria-hidden="true" />
              <span>Sections</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  exploreOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </nav>

          {/* Zone 3: Natural Utility Controls + Primary Issue Action */}
          <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
            <button
              ref={searchBtnRef}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setExploreOpen(false);
                setSearchOpen((prev) => !prev);
              }}
              aria-expanded={searchOpen}
              aria-controls="header-search-panel"
              aria-label={searchOpen ? 'Close publication search' : 'Search publication'}
              title="Search Nervy Noise (/)"
              className={`rounded-xl px-2.5 lg:px-3 py-2 transition-all duration-150 active:scale-[0.97] min-w-[42px] min-h-[42px] inline-flex items-center justify-center gap-1.5 ${
                searchOpen
                  ? 'bg-[#DC3322] text-[#FFFFFF] shadow-sm'
                  : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#0C1F1E]/[0.05] dark:hover:bg-[#E6EFEC]/[0.08] hover:text-[#07524C] dark:hover:text-[#FFC45B]'
              }`}
            >
              {searchOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Search className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden xl:inline font-display text-[13px] font-semibold">
                Search
              </span>
            </button>

            <Link
              to="/settings"
              aria-label="Reading Settings and Appearance"
              title="Settings & Appearance"
              className={`hidden md:inline-flex items-center justify-center rounded-xl px-2.5 py-2 transition-all duration-150 min-w-[42px] min-h-[42px] shrink-0 ${
                location.pathname === '/settings'
                  ? 'bg-[#07524C]/12 text-[#07524C] dark:bg-[#FFC45B]/15 dark:text-[#FFC45B]'
                  : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#0C1F1E]/[0.05] dark:hover:bg-[#E6EFEC]/[0.08] hover:text-[#07524C] dark:hover:text-[#FFC45B]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>

            <Link
              to="/account"
              aria-label={user ? 'Reader Account and Membership' : 'Sign In to Reader Account'}
              className={`hidden md:inline-flex items-center gap-1.5 rounded-xl px-2.5 lg:px-3 py-2 font-display text-[13px] font-semibold transition-all duration-150 min-h-[42px] whitespace-nowrap shrink-0 ${
                location.pathname === '/account'
                  ? 'bg-[#07524C]/12 text-[#07524C] dark:bg-[#FFC45B]/15 dark:text-[#FFC45B]'
                  : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#0C1F1E]/[0.05] dark:hover:bg-[#E6EFEC]/[0.08] hover:text-[#07524C] dark:hover:text-[#FFC45B]'
              }`}
            >
              <User className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{firstName ? firstName : 'Sign In'}</span>
            </Link>

            <Link
              to={`/issues/${latestIssueNumber}`}
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl px-3 lg:px-4 py-2 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-[12.5px] lg:text-[13px] font-bold hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 min-h-[42px]"
            >
              <span>{latestIssueLabel}</span>
            </Link>

            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setExploreOpen(false);
                setMenuOpen((prev) => !prev);
              }}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              className="md:hidden rounded-xl p-2 text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#0C1F1E]/[0.06] dark:hover:bg-[#E6EFEC]/[0.08] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              {menuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Desktop Structured Sections Dropdown */}
        <AnimatePresence>
          {exploreOpen && (
            <motion.div
              key="desktop-explore-dropdown"
              ref={explorePanelRef}
              id="desktop-explore-panel"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
              className="hidden md:block border-t border-[#0C1F1E]/15 dark:border-white/10 bg-[#F6F2EA]/96 dark:bg-[#102826]/96 backdrop-blur-2xl rounded-b-xl shadow-2xl"
            >
              <div className="max-w-7xl mx-auto px-6 lg:px-8 py-7 grid grid-cols-3 gap-8">
                <div className="space-y-3">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#FFC45B]">
                    Community &amp; Voices
                  </p>
                  <div className="space-y-1.5">
                    {[
                      { to: '/dispatch', label: 'The Sunday Dispatch', desc: 'Weekly newsletter & inbox drops', icon: Mail },
                      { to: '/mailroom', label: 'The Mailroom', desc: 'Reader letters & responses', icon: MessageSquare },
                      { to: '/the-reflection', label: 'Reflection & Dilemmas', desc: 'Advice columns & reader polls', icon: Scale },
                      { to: '/submit', label: 'Submit a Pitch or Letter', desc: 'Pitch an essay or ask a dilemma', icon: PenLine },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setExploreOpen(false)}
                          className="flex items-start gap-3 rounded-xl p-2.5 hover:bg-[#E4ECE9]/70 dark:hover:bg-[#071716]/75 transition-colors"
                        >
                          <Icon className="w-4 h-4 mt-0.5 text-[#07524C] dark:text-[#FFC45B] shrink-0" aria-hidden="true" />
                          <div>
                            <div className="font-display text-sm font-semibold text-[#0C1F1E] dark:text-[#E6EFEC]">
                              {item.label}
                            </div>
                            <div className="font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC]">
                              {item.desc}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#FFC45B]">
                    Archive &amp; Press
                  </p>
                  <div className="space-y-1.5">
                    {[
                      { to: '/series', label: 'Editorial Series', desc: 'Fiction Desk, Long Reads & city notebooks', icon: Bookmark },
                      { to: '/contributors', label: 'Contributors', desc: 'Writers, critics & photographers', icon: Users },
                      { to: '/about', label: 'About & Manifesto', desc: 'Our voice, mission & masthead', icon: Info },
                      { to: '/policies', label: 'Policies & Contact', desc: 'Corrections, independence & press desk', icon: FileText },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setExploreOpen(false)}
                          className="flex items-start gap-3 rounded-xl p-2.5 hover:bg-[#E4ECE9]/70 dark:hover:bg-[#071716]/75 transition-colors"
                        >
                          <Icon className="w-4 h-4 mt-0.5 text-[#07524C] dark:text-[#FFC45B] shrink-0" aria-hidden="true" />
                          <div>
                            <div className="font-display text-sm font-semibold text-[#0C1F1E] dark:text-[#E6EFEC]">
                              {item.label}
                            </div>
                            <div className="font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC]">
                              {item.desc}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#FFC45B]">
                    Account, Settings &amp; Desk
                  </p>
                  <div className="space-y-1.5">
                    {[
                      {
                        to: '/settings',
                        label: 'Settings & Theme',
                        desc: 'Dark mode, reading typography & motion',
                        icon: SlidersHorizontal,
                      },
                      {
                        to: '/account',
                        label: user
                          ? isActiveMember
                            ? 'Member Desk & Fiction Pass'
                            : 'Reader Account & Membership'
                          : 'Reader Sign-In & Membership',
                        desc: 'Profile, Fiction Desk pass & synced shelf',
                        icon: User,
                      },
                      {
                        to: '/admin',
                        label: isStaff ? 'Editorial Console' : 'Staff Sign-In',
                        desc: 'Newsroom CMS, queues & analytics',
                        icon: Shield,
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setExploreOpen(false)}
                          className="flex items-start gap-3 rounded-xl p-2.5 hover:bg-[#E4ECE9]/70 dark:hover:bg-[#071716]/75 transition-colors"
                        >
                          <Icon className="w-4 h-4 mt-0.5 text-[#07524C] dark:text-[#FFC45B] shrink-0" aria-hidden="true" />
                          <div>
                            <div className="font-display text-sm font-semibold text-[#0C1F1E] dark:text-[#E6EFEC]">
                              {item.label}
                            </div>
                            <div className="font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC]">
                              {item.desc}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable Header Search Drawer */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              key="header-search-drawer"
              ref={searchPanelRef}
              id="header-search-panel"
              role="search"
              aria-label="Search Nervy Noise publication"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="border-t border-[#0C1F1E]/18 dark:border-white/10 bg-[#F6F2EA]/96 dark:bg-[#102826]/96 backdrop-blur-2xl rounded-b-xl shadow-2xl"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 max-h-[80vh] overflow-y-auto">
                <form
                  onSubmit={handleHeaderSearchSubmit}
                  className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
                >
                  <div className="relative flex-1">
                    <label htmlFor="header-search-input" className="sr-only">
                      Search essays, issues, departments, series, contributors, and reviews
                    </label>
                    <Search
                      className="w-4 h-4 text-[#465653] dark:text-[#9CB2AC] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="header-search-input"
                      ref={searchInputRef}
                      type="text"
                      role="searchbox"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowDown') {
                          const firstResult =
                            searchResultsRef.current?.querySelector<HTMLAnchorElement>('a[href]');
                          if (firstResult) {
                            e.preventDefault();
                            firstResult.focus();
                          }
                        }
                      }}
                      placeholder="Search essays, Afrobeats, Yaba, Issue 01, series..."
                      className="nn-input w-full pl-10 pr-10 py-3 font-display text-sm text-[#0C1F1E] dark:text-[#E6EFEC] placeholder:text-[#465653] dark:placeholder:text-[#9CB2AC]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          searchInputRef.current?.focus();
                        }}
                        aria-label="Clear search query"
                        className="rounded-lg absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="submit"
                      className="rounded-xl px-5 py-3 bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-[0.1em] hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] shadow-sm transition-all active:scale-[0.98] min-h-[44px]"
                    >
                      Full Search
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        searchBtnRef.current?.focus();
                      }}
                      aria-label="Close search panel"
                      className="nn-glass rounded-xl px-3.5 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#465653] dark:text-[#9CB2AC] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC] min-h-[44px]"
                    >
                      Esc
                    </button>
                  </div>
                </form>

                {/* Keyboard-Accessible Scope Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <AccessibleFilterBar
                    label="Filter header search results by section"
                    options={scopeOptions}
                    value={searchScope}
                    onChange={setSearchScope}
                    compact
                  />
                  <span className="font-mono-tabular text-xs text-[#465653] dark:text-[#9CB2AC]">
                    {scopedCount} {scopedCount === 1 ? 'match' : 'matches'}
                  </span>
                </div>

                {/* Live Search Results or Empty State */}
                <div ref={searchResultsRef}>
                  {scopedCount === 0 ? (
                    <EditorialEmptyState
                      compact
                      mark="n"
                      eyebrow="No Matching Records"
                      title={
                        searchQuery.trim()
                          ? `No results for “${searchQuery.trim()}”`
                          : 'No entries in this section'
                      }
                      description="Try another keyword, switch filter tabs, or open the full Archive Search."
                      onReset={resetHeaderSearch}
                      resetLabel="Reset Search"
                      actionTo="/search"
                      actionLabel="Open Full Search Page"
                    />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-1">
                      {(searchScope === 'all' || searchScope === 'stories') &&
                        searchResults.articles.length > 0 && (
                          <div className="space-y-2.5">
                            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#FFC45B] border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 pb-1.5">
                              Stories ({searchResults.articles.length})
                            </h3>
                            <ul className="space-y-2">
                              {searchResults.articles.slice(0, 4).map((art) => (
                                <li key={art.id}>
                                  <Link
                                    to={`/stories/${art.slug}`}
                                    onClick={() => setSearchOpen(false)}
                                    className="block group py-1"
                                  >
                                    <span className="block font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B] line-clamp-2">
                                      {art.title}
                                    </span>
                                    <span className="block font-display text-xs text-[#465653] dark:text-[#9CB2AC]">
                                      {art.authorName} · {art.readingTimeMinutes} min
                                    </span>
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {(searchScope === 'all' ||
                        searchScope === 'series' ||
                        searchScope === 'departments') &&
                        (searchResults.series.length > 0 || searchResults.departments.length > 0) && (
                          <div className="space-y-2.5">
                            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#07524C] dark:text-[#FFC45B] border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 pb-1.5">
                              {searchScope === 'departments'
                                ? `Departments (${searchResults.departments.length})`
                                : searchScope === 'series'
                                  ? `Series (${searchResults.series.length})`
                                  : 'Departments & Series'}
                            </h3>
                            <ul className="space-y-2">
                              {(searchScope === 'all' || searchScope === 'departments') &&
                                searchResults.departments.slice(0, 3).map((d) => (
                                  <li key={`d-${d.slug}`}>
                                    <Link
                                      to={`/${d.slug}`}
                                      onClick={() => setSearchOpen(false)}
                                      className="block group py-1"
                                    >
                                      <span className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B]">
                                        {d.name}
                                      </span>
                                      <span className="ml-2 font-display text-[11px] uppercase tracking-wider text-[#465653] dark:text-[#9CB2AC]">
                                        Desk
                                      </span>
                                    </Link>
                                  </li>
                                ))}
                              {(searchScope === 'all' || searchScope === 'series') &&
                                searchResults.series.slice(0, 3).map((s) => (
                                  <li key={`s-${s.slug}`}>
                                    <Link
                                      to={`/series/${s.slug}`}
                                      onClick={() => setSearchOpen(false)}
                                      className="block group py-1"
                                    >
                                      <span className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B]">
                                        {s.name}
                                      </span>
                                      <span className="ml-2 font-display text-[11px] uppercase tracking-wider text-[#07524C] dark:text-[#FFC45B]">
                                        Series
                                      </span>
                                    </Link>
                                  </li>
                                ))}
                            </ul>
                          </div>
                        )}

                      {(searchScope === 'all' ||
                        searchScope === 'issues' ||
                        searchScope === 'contributors' ||
                        searchScope === 'reviews') &&
                        (searchResults.issues.length > 0 ||
                          searchResults.contributors.length > 0 ||
                          searchResults.reviews.length > 0) && (
                          <div className="space-y-2.5">
                            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#465653] dark:text-[#9CB2AC] border-b border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 pb-1.5">
                              Issues, Writers &amp; Reviews
                            </h3>
                            <ul className="space-y-2">
                              {(searchScope === 'all' || searchScope === 'issues') &&
                                searchResults.issues.slice(0, 2).map((iss) => (
                                  <li key={`iss-${iss.id}`}>
                                    <Link
                                      to={`/issues/${iss.number}`}
                                      onClick={() => setSearchOpen(false)}
                                      className="block group py-1"
                                    >
                                      <span className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B]">
                                        Issue {String(iss.number).padStart(2, '0')}: {iss.title}
                                      </span>
                                    </Link>
                                  </li>
                                ))}
                              {(searchScope === 'all' || searchScope === 'contributors') &&
                                searchResults.contributors.slice(0, 2).map((c) => (
                                  <li key={`c-${c.slug}`}>
                                    <Link
                                      to={`/contributors/${c.slug}`}
                                      onClick={() => setSearchOpen(false)}
                                      className="block group py-1"
                                    >
                                      <span className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B]">
                                        {c.name}
                                      </span>
                                      <span className="block font-display text-xs text-[#465653] dark:text-[#9CB2AC]">
                                        {c.roleTitle}
                                      </span>
                                    </Link>
                                  </li>
                                ))}
                              {(searchScope === 'all' || searchScope === 'reviews') &&
                                searchResults.reviews.slice(0, 2).map((rev) => (
                                  <li key={`r-${rev.id}`}>
                                    <Link
                                      to="/the-verdict"
                                      onClick={() => setSearchOpen(false)}
                                      className="block group py-1"
                                    >
                                      <span className="font-display text-sm font-bold text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#FFC45B]">
                                        {rev.title}
                                      </span>
                                      <span className="ml-2 inline-block rounded-md px-1.5 py-0.5 bg-[#FFC45B] text-[#0C1F1E] font-mono-tabular text-[11px] font-bold">
                                        {rev.score.toFixed(1)}/10
                                      </span>
                                    </Link>
                                  </li>
                                ))}
                            </ul>
                          </div>
                        )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18 flex flex-wrap items-center justify-between gap-3 text-xs font-display">
                  <span className="text-[#465653] dark:text-[#9CB2AC]">
                    Tip: Press{' '}
                    <kbd className="rounded-md px-1.5 py-0.5 border border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 bg-[#E4ECE9]/70 dark:bg-[#071716]/70 font-mono-tabular text-[11px]">
                      /
                    </kbd>{' '}
                    to search,{' '}
                    <kbd className="rounded-md px-1.5 py-0.5 border border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 bg-[#E4ECE9]/70 dark:bg-[#071716]/70 font-mono-tabular text-[11px]">
                      ↓
                    </kbd>{' '}
                    for results,{' '}
                    <kbd className="rounded-md px-1.5 py-0.5 border border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 bg-[#E4ECE9]/70 dark:bg-[#071716]/70 font-mono-tabular text-[11px]">
                      Esc
                    </kbd>{' '}
                    to close.
                  </span>
                  <Link
                    to={
                      searchQuery.trim()
                        ? `/search?q=${encodeURIComponent(searchQuery.trim())}${
                            searchScope !== 'all' ? `&type=${searchScope}` : ''
                          }`
                        : '/search'
                    }
                    onClick={() => setSearchOpen(false)}
                    className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.12em] editorial-link"
                  >
                    Open Full Archive Search <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Structured & Collapsible Borderless Mobile Navigation Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="mobile-nav-drawer-panel"
              ref={menuPanelRef}
              id="mobile-nav-drawer"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="md:hidden bg-[#F6F2EA]/96 dark:bg-[#102826]/96 backdrop-blur-2xl rounded-b-xl shadow-2xl px-4 py-4 max-h-[78vh] overflow-y-auto"
            >
              <nav className="flex flex-col gap-1" aria-label="Structured mobile navigation">
                {mobileMenuGroups.map((group) => {
                  const isOpen = openMobileGroup === group.title;
                  const hasActiveItem = group.items.some((item) =>
                    item.to === '/'
                      ? location.pathname === '/'
                      : location.pathname === item.to.split('?')[0]
                  );

                  return (
                    <div key={group.title} className="w-full">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenMobileGroup((prev) =>
                            prev === group.title ? null : group.title
                          )
                        }
                        className={`w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 min-h-[48px] font-display text-[15px] font-bold transition-colors ${
                          isOpen || hasActiveItem
                            ? 'text-[#07524C] dark:text-[#FFC45B] bg-[#E4ECE9]/70 dark:bg-[#071716]/65'
                            : 'text-[#0C1F1E] dark:text-[#E6EFEC] hover:bg-[#E4ECE9]/55 dark:hover:bg-[#071716]/45'
                        }`}
                      >
                        <span className="truncate">{group.title}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                            className="overflow-hidden"
                          >
                            <div className="flex flex-col gap-1 py-1.5 pl-3 pr-1">
                              {group.items.map((item) => {
                                const Icon = item.icon;
                                const active =
                                  item.to === '/'
                                    ? location.pathname === '/'
                                    : location.pathname === item.to.split('?')[0];
                                return (
                                  <Link
                                    key={item.to}
                                    to={item.to}
                                    onClick={() => {
                                      setMenuOpen(false);
                                      setOpenMobileGroup(null);
                                    }}
                                    className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 min-h-[44px] font-display text-sm font-semibold transition-colors ${
                                      active
                                        ? 'bg-[#07524C] text-[#F6F2EA] dark:bg-[#FFC45B] dark:text-[#0C1F1E]'
                                        : 'text-[#0C1F1E]/85 dark:text-[#E6EFEC]/85 hover:bg-[#E4ECE9]/60 dark:hover:bg-[#071716]/65 hover:text-[#07524C] dark:hover:text-[#FFC45B]'
                                    }`}
                                  >
                                    <Icon className="w-4 h-4 shrink-0 opacity-90" aria-hidden="true" />
                                    <span className="truncate">{item.label}</span>
                                  </Link>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}

/**
 * Fixed mobile thumb-zone navigation bar for easy one-handed switching.
 */
export function MobileBottomNav() {
  const location = useLocation();

  const tabs = [
    { to: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
    {
      to: '/stories',
      label: 'Stories',
      icon: BookOpen,
      match: (p: string) => p.startsWith('/stories'),
    },
    {
      to: '/issues',
      label: 'Issues',
      icon: Layers,
      match: (p: string) => p.startsWith('/issues'),
    },
    {
      to: '/departments',
      label: 'Desks',
      icon: Compass,
      match: (p: string) =>
        p.startsWith('/departments') ||
        [
          '/opinion-desk',
          '/culture-club',
          '/the-interface',
          '/the-touchline',
          '/the-reflection',
          '/the-verdict',
        ].includes(p),
    },
    {
      to: '/settings',
      label: 'Settings',
      icon: SlidersHorizontal,
      match: (p: string) => p.startsWith('/settings') || p.startsWith('/account'),
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 nn-glass-strong border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-[58px] max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match(location.pathname);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] font-display transition-colors ${
                active
                  ? 'text-[#07524C] dark:text-[#FFC45B]'
                  : 'text-[#465653] dark:text-[#9CB2AC] hover:text-[#0C1F1E] dark:hover:text-[#E6EFEC]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-active"
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                  aria-hidden="true"
                  className="absolute top-0 w-8 h-[3px] rounded-b-full bg-[#DC3322] dark:bg-[#FF5A45]"
                />
              )}
              <Icon className="w-[19px] h-[19px]" aria-hidden="true" />
              <span className="text-[10.5px] font-semibold leading-none tracking-tight whitespace-nowrap">
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function Footer() {
  const { departments, settings } = usePublicationData();
  const { isStaff } = useAuth();
  const [openFooterGroup, setOpenFooterGroup] = useState<string | null>(null);

  const toggleFooterGroup = (key: string) => {
    setOpenFooterGroup((prev) => (prev === key ? null : key));
  };

  const publicationLinks = [
    { to: '/issues', label: 'Issue Archive' },
    { to: '/dispatch', label: 'The Sunday Dispatch' },
    { to: '/settings', label: 'Settings & Appearance' },
    { to: '/account', label: 'Reader Account & Membership' },
    { to: '/series', label: 'Editorial Series' },
    { to: '/mailroom', label: 'The Mailroom' },
    { to: '/contributors', label: 'Contributors' },
    { to: '/about', label: 'About & Masthead' },
    { to: '/manifesto', label: 'Editorial Manifesto' },
    { to: '/submit', label: 'Submit Pitch / Dilemma' },
    { to: '/policies', label: 'Editorial Policies' },
    { to: '/contact', label: 'Contact' },
  ];

  const channelLinks: Array<{ label: string; href: string; external?: boolean; isRoute?: boolean }> = [
    ...(settings.whatsappChannelUrl
      ? [{ label: 'WhatsApp Channel', href: settings.whatsappChannelUrl, external: true }]
      : []),
    ...(settings.instagramUrl
      ? [{ label: 'Instagram', href: settings.instagramUrl, external: true }]
      : []),
    ...(settings.tiktokUrl
      ? [{ label: 'TikTok', href: settings.tiktokUrl, external: true }]
      : []),
    ...(settings.xUrl ? [{ label: 'X (Twitter)', href: settings.xUrl, external: true }] : []),
    { label: 'RSS Feed', href: '/rss.xml' },
    { label: 'Sitemap XML', href: '/sitemap.xml' },
    ...(isStaff
      ? [
          { label: 'Editorial Console', href: '/admin', isRoute: true },
          { label: 'Submission Queue', href: '/editor', isRoute: true },
        ]
      : [{ label: 'Staff Sign-In', href: '/admin', isRoute: true }]),
  ];

  return (
    <footer className="no-print relative z-10 nn-glass-strong border-x-0 border-b-0 mt-10 md:mt-20 pb-24 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14">
        {/* Mobile Compact Brand + Newsletter + Collapsed Single-Open Headings */}
        <div className="md:hidden space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <StackedWordmark size="sm" />
            <PublicationStamp />
          </div>

          <div className="nn-glass rounded-xl p-4 space-y-2.5 overflow-hidden min-w-0">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
              The Sunday Dispatch
            </p>
            <p className="font-serif-body text-xs text-[#465653] dark:text-[#9CB2AC] leading-relaxed">
              Weekly essays, Verdict scores, and new digital issues delivered straight to your inbox.
            </p>
            <NewsletterForm compact compactOnMobile />
          </div>

          <div className="space-y-1">
            {/* Departments Accordion */}
            <div>
              <button
                type="button"
                onClick={() => toggleFooterGroup('departments')}
                aria-expanded={openFooterGroup === 'departments'}
                className="w-full flex items-center justify-between py-2.5 px-1 text-left min-h-[44px]"
              >
                <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Departments
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#07524C] dark:text-[#FFC45B] transition-transform duration-200 ${
                    openFooterGroup === 'departments' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <AnimatePresence initial={false}>
                {openFooterGroup === 'departments' && (
                  <motion.ul
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    className="overflow-hidden pl-2 pb-2 space-y-1 font-display text-sm"
                  >
                    {departments.map((d) => (
                      <li key={d.slug}>
                        <Link
                          to={`/${d.slug}`}
                          className="block py-1.5 text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
                        >
                          {d.name}
                        </Link>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            {/* Publication Accordion */}
            <div>
              <button
                type="button"
                onClick={() => toggleFooterGroup('publication')}
                aria-expanded={openFooterGroup === 'publication'}
                className="w-full flex items-center justify-between py-2.5 px-1 text-left min-h-[44px]"
              >
                <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Publication
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#07524C] dark:text-[#FFC45B] transition-transform duration-200 ${
                    openFooterGroup === 'publication' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <AnimatePresence initial={false}>
                {openFooterGroup === 'publication' && (
                  <motion.ul
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    className="overflow-hidden pl-2 pb-2 space-y-1 font-display text-sm"
                  >
                    {publicationLinks.map((item) => (
                      <li key={item.to}>
                        <Link
                          to={item.to}
                          className="block py-1.5 text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            {/* Channels Accordion */}
            <div>
              <button
                type="button"
                onClick={() => toggleFooterGroup('channels')}
                aria-expanded={openFooterGroup === 'channels'}
                className="w-full flex items-center justify-between py-2.5 px-1 text-left min-h-[44px]"
              >
                <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC]">
                  Channels
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#07524C] dark:text-[#FFC45B] transition-transform duration-200 ${
                    openFooterGroup === 'channels' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <AnimatePresence initial={false}>
                {openFooterGroup === 'channels' && (
                  <motion.ul
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    className="overflow-hidden pl-2 pb-2 space-y-1 font-display text-sm"
                  >
                    {channelLinks.map((item) => (
                      <li key={item.href}>
                        {item.isRoute ? (
                          <Link
                            to={item.href}
                            className="block py-1.5 text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
                          >
                            {item.label}
                          </Link>
                        ) : (
                          <a
                            href={item.href}
                            target={item.external ? '_blank' : undefined}
                            rel={item.external ? 'noopener noreferrer' : undefined}
                            className="block py-1.5 text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
                          >
                            {item.label}
                          </a>
                        )}
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Desktop 4-Column Footer */}
        <div className="hidden md:grid md:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand & Newsletter Column */}
          <div className="md:col-span-5 space-y-5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <StackedWordmark size="md" withEcho />
              <PublicationStamp />
            </div>
            <p className="font-serif-body text-sm text-[#465653] dark:text-[#9CB2AC] leading-relaxed max-w-sm">
              An independent Nigerian digital publication and curated magazine covering culture,
              society, technology, entertainment, sports, relationships, and ideas.
            </p>
            <div className="nn-glass rounded-xl p-4 sm:p-5 space-y-2.5 overflow-hidden min-w-0">
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#FFC45B]">
                Subscribe to The Sunday Dispatch
              </p>
              <NewsletterForm compact />
            </div>
          </div>

          {/* Departments */}
          <div className="md:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC] mb-4">
              Departments
            </h3>
            <ul className="space-y-2.5 font-display text-sm">
              {departments.map((d) => (
                <li key={d.slug}>
                  <Link
                    to={`/${d.slug}`}
                    className="text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B] transition-colors"
                  >
                    {d.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Publication */}
          <div className="md:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC] mb-4">
              Publication
            </h3>
            <ul className="space-y-2.5 font-display text-sm">
              {publicationLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Channels & Feeds */}
          <div className="md:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0C1F1E] dark:text-[#E6EFEC] mb-4">
              Channels
            </h3>
            <ul className="space-y-2.5 font-display text-sm">
              {channelLinks.map((item) => (
                <li key={item.href}>
                  {item.isRoute ? (
                    <Link
                      to={item.href}
                      className="text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      href={item.href}
                      target={item.external ? '_blank' : undefined}
                      rel={item.external ? 'noopener noreferrer' : undefined}
                      className="text-[#465653] dark:text-[#9CB2AC] hover:text-[#07524C] dark:hover:text-[#FFC45B]"
                    >
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 md:mt-12 pt-5 md:pt-6 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-display text-[#465653] dark:text-[#9CB2AC]">
          <div className="flex items-center gap-2.5">
            <SingleNMark className="w-4 h-4 shrink-0" />
            <span>© {new Date().getFullYear()} Nervy Noise. Rooted in Nigeria.</span>
          </div>
          <p className="hidden sm:block">
            Sample stories and inaugural Issue 01 are clearly marked as demonstration copy and can
            be replaced in the Editorial Desk.
          </p>
        </div>
      </div>
    </footer>
  );
}
