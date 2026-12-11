import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { PublicationStamp, StackedWordmark } from '../components/BrandMarks';
import { EDITORIAL_EASE, EchoReveal, ScrollCard } from '../components/EditorialMotion';
import { useHead } from '../components/SeoHead';
import { usePublicationData } from '../context/PublicationDataContext';

const EDITORIAL_PRINCIPLES = [
  {
    num: '01',
    title: 'Arguments Over Press Releases',
    body: 'We do not rewrite hype cycles or launder PR talking points. Every essay, review, and feature should take a clear, earned position.',
  },
  {
    num: '02',
    title: 'Nigerian-Rooted, Globally Fluent',
    body: 'We write from Lagos, Abuja, Port Harcourt, and the wider diaspora without translating ourselves for an imaginary outsider gaze.',
  },
  {
    num: '03',
    title: 'Lightweight by Respect',
    body: 'Great journalism should load fast on a mid-range Android phone over mobile data. Restraint in layout and bandwidth is part of our editorial craft.',
  },
  {
    num: '04',
    title: 'The Echo Motif',
    body: 'Noise fades in minutes; an honest idea keeps reverberating. Our mark carries a red echo for the sentences you remember a week later.',
  },
];

const POLICY_SECTIONS = [
  {
    id: 'corrections',
    title: '1. Corrections & Transparency',
    body: 'When Nervy Noise makes a factual error, we correct the record promptly and append a visible correction note to the published article stating what changed and why.',
  },
  {
    id: 'moderation',
    title: '2. Moderation & Reader Submissions',
    body: 'All Mailroom letters, reader dilemmas, dilemma replies, pitches, and ranking nominations enter a private editorial moderation queue. Nothing submitted by a public reader is published automatically.',
  },
  {
    id: 'privacy',
    title: '3. Anonymity & Data Protection',
    body: 'Contributors to Reader Dilemmas may request anonymous publication. Private contact emails collected via submissions or newsletter signups are accessible only to authorized editorial staff and are never exposed on public pages.',
  },
];

type AboutMobileTab = 'purpose' | 'manifesto' | 'masthead' | 'policy';

export function AboutPage() {
  const { departments, contributors, settings } = usePublicationData();
  const [mobileTab, setMobileTab] = useState<AboutMobileTab>('purpose');

  useHead({
    title: 'About, Manifesto & Masthead — Nervy Noise',
    description:
      'About Nervy Noise: our editorial manifesto, permanent departments, contributor masthead, and publishing standards.',
    path: '/about',
  });

  const aboutTabs: Array<{ id: AboutMobileTab; label: string }> = [
    { id: 'purpose', label: 'Purpose' },
    { id: 'manifesto', label: 'Manifesto' },
    { id: 'masthead', label: 'Masthead' },
    { id: 'policy', label: 'Policy' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-8 sm:space-y-14">
      <EchoReveal immediate>
        <header className="pb-5 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25 space-y-3 sm:space-y-4">
          <StackedWordmark size="md" withEcho />
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#0C1F1E] dark:text-[#E6EFEC]">
            About Nervy Noise
          </h1>
          <p className="font-serif-body text-base sm:text-xl text-[#4E605D] dark:text-[#8FA6A2] max-w-3xl leading-relaxed">
            An independent Nigerian digital publication and curated digital magazine covering culture,
            society, technology, entertainment, sports, relationships, and ideas.
          </p>
        </header>
      </EchoReveal>

      {/* Mobile Section Switcher (< md) */}
      <div className="md:hidden">
        <div
          role="tablist"
          aria-label="About sections"
          className="nn-glass rounded-xl p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar"
        >
          {aboutTabs.map((t) => {
            const active = mobileTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileTab(t.id)}
                className={`relative flex-1 rounded-xl px-3 py-2.5 font-display text-xs font-bold uppercase tracking-wider min-h-[44px] whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[#F6F2EA] dark:text-[#0C1F1E]'
                    : 'text-[#0C1F1E]/80 dark:text-[#E6EFEC]/80'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="about-mobile-tab"
                    transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-[#07524C] dark:bg-[#C9A24B] shadow-sm z-0"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editorial Purpose */}
      <section
        aria-labelledby="about-purpose-heading"
        className={`${mobileTab === 'purpose' ? 'block' : 'hidden md:block'} space-y-5 sm:space-y-6`}
      >
        <h2 id="about-purpose-heading" className="sr-only">
          Editorial Purpose
        </h2>
        <div className="nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 p-5 sm:p-8 space-y-5 font-serif-body text-base sm:text-lg leading-[1.78] sm:leading-[1.8] text-[#0C1F1E]/92 dark:text-[#E6EFEC]/92 max-w-4xl overflow-hidden min-w-0">
          <p className="editorial-dropcap">
            Nervy Noise is an independent Nigerian digital publication covering culture, society,
            technology, entertainment, sports, relationships, personal experiences, and ideas.
            Rooted in Nigeria and wired into conversations across the continent and diaspora, it
            exists to publish writing that is curious, conversational, observant, witty, and
            intellectually restless.
          </p>
          <p>
            We combine an always-updated editorial publication with curated numbered digital
            magazine issues. Individual dispatches can be read and shared on their own, while
            thematic editions bring together long-form features, criticism, and photography in a
            deliberate reading format—both online and as downloadable PDF issues.
          </p>
        </div>
      </section>

      {/* Manifesto Section */}
      <section
        id="manifesto"
        aria-labelledby="about-manifesto-heading"
        className={`${
          mobileTab === 'manifesto' ? 'block' : 'hidden md:block'
        } md:pt-10 md:border-t border-[#0C1F1E] dark:border-[#E6EFEC]/35 space-y-5 sm:space-y-6`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Editorial Manifesto
            </p>
            <h2
              id="about-manifesto-heading"
              className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              What We Stand For
            </h2>
          </div>
          <Link
            to="/manifesto"
            className="editorial-link font-display text-xs font-bold uppercase tracking-[0.14em]"
          >
            Standalone Manifesto →
          </Link>
        </div>

        <div className="divide-y divide-[#0C1F1E]/18 dark:divide-[#E6EFEC]/18 border-y border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18">
          {EDITORIAL_PRINCIPLES.map((p) => (
            <div key={p.num} className="py-4 sm:py-6 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
              <span className="sm:col-span-2 font-mono-tabular text-xl sm:text-2xl font-bold text-[#DC3322] dark:text-[#FF5A45]">
                {p.num}
              </span>
              <div className="sm:col-span-10 space-y-1">
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                  {p.title}
                </h3>
                <p className="font-serif-body text-sm sm:text-base leading-relaxed text-[#4E605D] dark:text-[#8FA6A2]">
                  {p.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Masthead Section */}
      <section
        id="masthead"
        aria-labelledby="about-masthead-heading"
        className={`${
          mobileTab === 'masthead' ? 'block' : 'hidden md:block'
        } md:pt-10 md:border-t border-[#0C1F1E] dark:border-[#E6EFEC]/35 space-y-6 sm:space-y-8`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              The Masthead
            </p>
            <h2
              id="about-masthead-heading"
              className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              Desks & Contributors
            </h2>
          </div>
          <Link
            to="/contributors"
            className="editorial-link font-display text-xs font-bold uppercase tracking-[0.14em]"
          >
            Full Contributor Directory →
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
          <div className="lg:col-span-5 space-y-3 sm:space-y-4 nn-glass rounded-xl p-5 sm:p-6 overflow-hidden min-w-0">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Six Permanent Desks
            </h3>
            <ul className="divide-y divide-[#0C1F1E]/18 dark:divide-[#E6EFEC]/18">
              {departments.map((dept, i) => (
                <li key={dept.slug} className="py-2.5 sm:py-3">
                  <Link to={`/${dept.slug}`} className="group block">
                    <span className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2] mr-2">
                      0{i + 1}
                    </span>
                    <span className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC] group-hover:text-[#07524C] dark:group-hover:text-[#C9A24B] transition-colors">
                      {dept.name}
                    </span>
                    <p className="mt-0.5 font-serif-body text-xs text-[#4E605D] dark:text-[#8FA6A2]">
                      {dept.tagline}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#4E605D] dark:text-[#8FA6A2]">
                Contributing Writers &amp; Editors ({contributors.length})
              </h3>
              <span className="hidden sm:inline font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
                Editorial Masthead
              </span>
            </div>
            {contributors.length === 0 ? (
              <div className="nn-glass rounded-xl p-5 space-y-2">
                <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
                  No contributor profiles have been published to the masthead yet. Apply below if you would like to pitch or write for Nervy Noise.
                </p>
                <Link
                  to="/submit?tab=contributor"
                  className="inline-block font-display text-xs font-bold uppercase tracking-wider editorial-link"
                >
                  Apply to Write →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                {contributors.map((c) => (
                  <Link
                    key={c.slug}
                    to={`/contributors/${c.slug}`}
                    className="nn-glass nn-card-interactive rounded-xl p-4 block overflow-hidden min-w-0"
                  >
                    <p className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                      {c.name}
                    </p>
                    <p className="font-display text-xs font-semibold text-[#07524C] dark:text-[#C9A24B] mt-0.5 break-words">
                      {c.roleTitle}
                    </p>
                    {c.location && (
                      <p className="font-mono-tabular text-[11px] text-[#4E605D] dark:text-[#8FA6A2] mt-1 break-words">
                        {c.location}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Editorial Policy Summary */}
      <section
        id="editorial-policy"
        aria-labelledby="about-policy-heading"
        className={`${
          mobileTab === 'policy' ? 'block' : 'hidden md:block'
        } md:pt-10 md:border-t border-[#0C1F1E] dark:border-[#E6EFEC]/35 space-y-5 sm:space-y-6`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Standards & Accountability
            </p>
            <h2
              id="about-policy-heading"
              className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#0C1F1E] dark:text-[#E6EFEC]"
            >
              Editorial Policy
            </h2>
          </div>
          <Link
            to="/policies"
            className="editorial-link font-display text-xs font-bold uppercase tracking-[0.14em]"
          >
            Full Policies & Privacy →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <div className="nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 p-5 sm:p-6 space-y-2 overflow-hidden min-w-0">
            <h3 className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC]">
              Corrections &amp; Record
            </h3>
            <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
              Factual errors are corrected promptly with an explicit visible note inside the
              article body explaining what changed and when.
            </p>
          </div>
          <div className="nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 p-5 sm:p-6 space-y-2 overflow-hidden min-w-0">
            <h3 className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC]">
              Pre-Publication Review
            </h3>
            <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
              Reader submissions—Mailroom letters, pitches, and Reader Dilemmas—enter moderation
              and never publish unedited or without human review.
            </p>
          </div>
          <div className="nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 p-5 sm:p-6 space-y-2 overflow-hidden min-w-0">
            <h3 className="font-display font-bold text-base text-[#0C1F1E] dark:text-[#E6EFEC]">
              Independence &amp; Dispatches
            </h3>
            <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2] leading-relaxed break-words">
              Reviews in The Verdict are unassigned from commercial hype. Reach the desk directly
              at {settings.contactEmail || 'editorial@nervynoise.com'}.
            </p>
          </div>
        </div>
      </section>

      <div className="pt-6 sm:pt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#0C1F1E]/20 dark:border-[#E6EFEC]/20">
        <PublicationStamp />
        <div className="flex flex-wrap gap-3 w-full sm:w-auto">
          <Link
            to="/dispatch"
            className="flex-1 sm:flex-none text-center px-5 py-3 rounded-xl bg-[#07524C] text-[#F6F2EA] dark:bg-[#C9A24B] dark:text-[#0C1F1E] font-display text-xs font-bold uppercase tracking-wider hover:bg-[#DC3322] hover:text-[#FFFFFF] dark:hover:bg-[#FF5A45] dark:hover:text-[#FFFFFF] transition-all active:scale-[0.98] shadow-sm min-h-[44px] inline-flex items-center justify-center"
          >
            Sunday Dispatch
          </Link>
          <Link
            to="/submit"
            className="flex-1 sm:flex-none text-center nn-glass nn-card-interactive rounded-xl px-5 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#0C1F1E] dark:text-[#E6EFEC] min-h-[44px] inline-flex items-center justify-center"
          >
            Pitch or Contribute
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ManifestoPage() {
  const [openPrincipleNum, setOpenPrincipleNum] = useState<string>('01');

  useHead({
    title: 'Editorial Manifesto — Nervy Noise',
    description: 'The editorial principles and publishing ethos of Nervy Noise.',
    path: '/manifesto',
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-12 space-y-6 sm:space-y-10">
      <EchoReveal immediate>
        <header className="pb-5 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25">
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
            Editorial Ethos
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl text-[#0C1F1E] dark:text-[#E6EFEC]">
            The Nervy Noise Manifesto
          </h1>
        </header>
      </EchoReveal>

      {/* Mobile: Borderless Single-Open Accordion (< sm) */}
      <div className="sm:hidden space-y-2">
        {EDITORIAL_PRINCIPLES.map((p) => {
          const isOpen = openPrincipleNum === p.num;
          return (
            <section key={p.num} className="rounded-xl nn-card-solid border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenPrincipleNum(isOpen ? '' : p.num)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left min-h-[52px]"
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono-tabular text-lg font-bold text-[#DC3322] dark:text-[#FF5A45] shrink-0">
                    {p.num}
                  </span>
                  <h2 className="font-display text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                    {p.title}
                  </h2>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#07524C] dark:text-[#C9A24B] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-1">
                  <p className="font-serif-body text-sm leading-relaxed text-[#4E605D] dark:text-[#8FA6A2] break-words">
                    {p.body}
                  </p>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Desktop: Full Expanded Cards (sm+) */}
      <div className="hidden sm:block space-y-4">
        {EDITORIAL_PRINCIPLES.map((p) => (
          <ScrollCard key={p.num}>
            <section className="nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-12 gap-4 overflow-hidden min-w-0">
              <span className="sm:col-span-2 font-mono-tabular text-2xl font-bold text-[#DC3322] dark:text-[#FF5A45]">
                {p.num}
              </span>
              <div className="sm:col-span-10 space-y-2">
                <h2 className="font-display text-2xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                  {p.title}
                </h2>
                <p className="font-serif-body text-base leading-relaxed text-[#4E605D] dark:text-[#8FA6A2]">
                  {p.body}
                </p>
              </div>
            </section>
          </ScrollCard>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { settings } = usePublicationData();

  useHead({
    title: 'Contact — Nervy Noise',
    description:
      'Reach the Nervy Noise editorial desk for pitches, corrections, syndication, and partnerships.',
    path: '/contact',
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-12 space-y-6 sm:space-y-8">
      <EchoReveal immediate>
        <header className="pb-5 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25">
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
            Correspondence
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl text-[#0C1F1E] dark:text-[#E6EFEC]">
            Contact the Desk
          </h1>
        </header>
      </EchoReveal>

      <EchoReveal delay={0.05} immediate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div className="nn-glass rounded-xl p-5 sm:p-7 space-y-2 overflow-hidden min-w-0">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Editorial Inquiries
            </h2>
            <p className="font-display text-base sm:text-lg font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-all">
              {settings.contactEmail || 'editorial@nervynoise.com'}
            </p>
            <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
              For corrections, press review materials, and general editorial questions.
            </p>
          </div>

          <div className="nn-glass rounded-xl p-5 sm:p-7 space-y-3 overflow-hidden min-w-0">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
              Pitches &amp; Reader Mail
            </h2>
            <p className="font-serif-body text-sm text-[#4E605D] dark:text-[#8FA6A2]">
              Use our moderated submission desk to pitch articles, send Mailroom letters, or share an
              anonymous dilemma.
            </p>
            <Link
              to="/submit"
              className="editorial-link inline-flex items-center font-display text-xs font-bold uppercase tracking-wider min-h-[36px]"
            >
              Go to Submissions →
            </Link>
          </div>
        </div>
      </EchoReveal>
    </div>
  );
}

export function PoliciesPage() {
  const [openPolicyId, setOpenPolicyId] = useState<string>('corrections');

  useHead({
    title: 'Editorial Policies & Privacy — Nervy Noise',
    description:
      'Standards for corrections, moderation, anonymous reader submissions, and data privacy at Nervy Noise.',
    path: '/policies',
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-12 space-y-6 sm:space-y-8">
      <EchoReveal immediate>
        <header className="pb-5 sm:pb-8 border-b border-[#0C1F1E]/25 dark:border-[#E6EFEC]/25">
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#07524C] dark:text-[#C9A24B]">
            Standards &amp; Trust
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-3xl sm:text-5xl text-[#0C1F1E] dark:text-[#E6EFEC]">
            Editorial Policies &amp; Privacy
          </h1>
        </header>
      </EchoReveal>

      {/* Mobile: Borderless Single-Open Accordion (< sm) */}
      <div className="sm:hidden space-y-2">
        {POLICY_SECTIONS.map((sec) => {
          const isOpen = openPolicyId === sec.id;
          return (
            <section key={sec.id} className="nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 overflow-hidden min-w-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenPolicyId(isOpen ? '' : sec.id)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left min-h-[52px]"
              >
                <h2 className="font-display text-base font-bold text-[#0C1F1E] dark:text-[#E6EFEC] break-words">
                  {sec.title}
                </h2>
                <ChevronDown
                  className={`w-4 h-4 text-[#07524C] dark:text-[#C9A24B] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-1">
                  <p className="font-serif-body text-sm leading-relaxed text-[#4E605D] dark:text-[#8FA6A2] break-words">
                    {sec.body}
                  </p>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Desktop: Full Expanded Policy Cards (sm+) */}
      <div className="hidden sm:block space-y-5 font-serif-body text-base leading-relaxed text-[#0C1F1E]/92 dark:text-[#E6EFEC]/92">
        {POLICY_SECTIONS.map((sec) => (
          <ScrollCard key={sec.id}>
            <section className="nn-card-solid rounded-xl border border-[#0C1F1E]/10 dark:border-white/10 p-6 space-y-2 overflow-hidden min-w-0">
              <h2 className="font-display text-xl font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
                {sec.title}
              </h2>
              <p className="break-words">{sec.body}</p>
            </section>
          </ScrollCard>
        ))}
      </div>
    </div>
  );
}
