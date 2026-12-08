import React from 'react';

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`nn-skeleton rounded-xl ${className}`} />;
}

/**
 * Full-page editorial skeleton replacing centered text loading bars on route transitions.
 */
export function EditorialPageSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-16 space-y-10"
    >
      <span className="sr-only">Loading Nervy Noise page</span>

      {/* Top quick-action strip skeleton */}
      <div className="nn-glass rounded-xl px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <SkeletonBlock className="h-3.5 w-24 shrink-0 rounded-md" />
          <SkeletonBlock className="h-4 w-56 max-w-full rounded-md" />
        </div>
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          <SkeletonBlock className="h-3.5 w-24 rounded-md" />
          <SkeletonBlock className="h-8 w-28 rounded-xl" />
        </div>
      </div>

      {/* Lead Story / Hero 2-column asymmetric skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7">
          <SkeletonBlock className="w-full aspect-[16/10] lg:h-full lg:min-h-[340px] rounded-xl" />
        </div>
        <div className="lg:col-span-5 nn-glass rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <SkeletonBlock className="h-3.5 w-28 rounded-md" />
            <div className="space-y-2.5">
              <SkeletonBlock className="h-8 w-full rounded-lg" />
              <SkeletonBlock className="h-8 w-5/6 rounded-lg" />
              <SkeletonBlock className="h-8 w-2/3 rounded-lg" />
            </div>
            <div className="space-y-2 pt-2">
              <SkeletonBlock className="h-4 w-full rounded-md" />
              <SkeletonBlock className="h-4 w-11/12 rounded-md" />
              <SkeletonBlock className="h-4 w-3/4 rounded-md" />
            </div>
          </div>
          <div className="pt-4 border-t border-[#0C1F1E]/10 dark:border-[#E6EFEC]/10 flex items-center justify-between gap-3">
            <SkeletonBlock className="h-3.5 w-40 rounded-md" />
            <SkeletonBlock className="h-9 w-24 rounded-xl" />
          </div>
        </div>
      </div>

      {/* 3-Column Secondary Stories Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="nn-glass rounded-xl p-5 space-y-4">
            <SkeletonBlock className="w-full aspect-[16/10] rounded-xl" />
            <SkeletonBlock className="h-3 w-24 rounded-md" />
            <div className="space-y-2">
              <SkeletonBlock className="h-5 w-full rounded-md" />
              <SkeletonBlock className="h-5 w-4/5 rounded-md" />
            </div>
            <div className="space-y-1.5">
              <SkeletonBlock className="h-3.5 w-full rounded-md" />
              <SkeletonBlock className="h-3.5 w-2/3 rounded-md" />
            </div>
            <div className="pt-2 flex items-center justify-between">
              <SkeletonBlock className="h-3 w-28 rounded-md" />
              <SkeletonBlock className="h-3 w-16 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Settings & Account skeleton matching the tabbed Preferences hub.
 */
export function AccountSettingsSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8"
    >
      <span className="sr-only">Loading account and settings</span>

      <div className="pb-6 border-b border-[#0C1F1E]/15 dark:border-[#E6EFEC]/15 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3 max-w-xl w-full">
          <SkeletonBlock className="h-3.5 w-40 rounded-md" />
          <SkeletonBlock className="h-10 w-80 max-w-full rounded-xl" />
          <SkeletonBlock className="h-4 w-full rounded-md" />
        </div>
        <SkeletonBlock className="h-11 w-40 rounded-xl" />
      </div>

      <div className="flex items-center gap-2 overflow-hidden">
        {[140, 130, 110, 105, 130].map((w, idx) => (
          <div
            key={idx}
            aria-hidden="true"
            style={{ width: w }}
            className="nn-skeleton h-[42px] rounded-xl shrink-0"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 nn-glass-strong rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2 pb-4 border-b border-[#0C1F1E]/10 dark:border-[#E6EFEC]/10">
            <SkeletonBlock className="h-3 w-24 rounded-md" />
            <SkeletonBlock className="h-7 w-44 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {[0, 1, 2].map((idx) => (
              <SkeletonBlock key={idx} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 nn-glass-strong rounded-xl p-6 sm:p-8 space-y-5">
          <div className="space-y-2 pb-4 border-b border-[#0C1F1E]/10 dark:border-[#E6EFEC]/10">
            <SkeletonBlock className="h-3 w-28 rounded-md" />
            <SkeletonBlock className="h-7 w-48 rounded-lg" />
          </div>
          <SkeletonBlock className="h-24 w-full rounded-xl" />
          <SkeletonBlock className="h-20 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/**
 * Editorial paragraph skeleton while unlocking protected Fiction Desk bodies.
 */
export function ArticleBodySkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="mt-6 space-y-4 max-w-[68ch]">
      <span className="sr-only">Loading story content</span>
      <SkeletonBlock className="h-4 w-full rounded-md" />
      <SkeletonBlock className="h-4 w-[94%] rounded-md" />
      <SkeletonBlock className="h-4 w-[98%] rounded-md" />
      <SkeletonBlock className="h-4 w-[72%] rounded-md" />
      <div className="pt-2 space-y-3">
        <SkeletonBlock className="h-4 w-full rounded-md" />
        <SkeletonBlock className="h-4 w-[91%] rounded-md" />
        <SkeletonBlock className="h-4 w-[83%] rounded-md" />
      </div>
    </div>
  );
}
