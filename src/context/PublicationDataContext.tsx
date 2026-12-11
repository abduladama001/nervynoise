import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, DEMO_DEPARTMENTS } from '../data/demoSeedData';
import { testFirestoreConnection } from '../lib/firebase';
import {
  fetchContributors,
  fetchDepartments,
  fetchPolls,
  fetchPublicationSettings,
  fetchPublishedArticles,
  fetchPublishedDilemmas,
  fetchPublishedIssues,
  fetchPublishedRankings,
  fetchPublishedReviews,
  purgeLocalDemoStorageOnce,
} from '../services/editorialService';
import type {
  Article,
  Contributor,
  Department,
  Dilemma,
  Issue,
  Poll,
  PublicationSettings,
  Ranking,
  Review,
} from '../types/editorial';

interface PublicationDataValue {
  departments: Department[];
  articles: Article[];
  issues: Issue[];
  contributors: Contributor[];
  reviews: Review[];
  rankings: Ranking[];
  dilemmas: Dilemma[];
  polls: Poll[];
  settings: PublicationSettings;
  loading: boolean;
  refreshData: () => Promise<void>;
  updateLocalPoll: (poll: Poll) => void;
}

const PublicationDataContext = createContext<PublicationDataValue | undefined>(undefined);

export function PublicationDataProvider({ children }: { children: React.ReactNode }) {
  const [departments, setDepartments] = useState<Department[]>(DEMO_DEPARTMENTS);
  const [articles, setArticles] = useState<Article[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [dilemmas, setDilemmas] = useState<Dilemma[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [settings, setSettings] = useState<PublicationSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(false);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const online = await testFirestoreConnection();
      if (!online) {
        return;
      }
      const [depts, arts, iss, contribs, revs, rnks, dils, pls, sett] = await Promise.all([
        fetchDepartments(),
        fetchPublishedArticles(),
        fetchPublishedIssues(),
        fetchContributors(),
        fetchPublishedReviews(),
        fetchPublishedRankings(),
        fetchPublishedDilemmas(),
        fetchPolls(),
        fetchPublicationSettings(),
      ]);
      setDepartments(depts);
      setArticles(arts);
      setIssues(iss);
      setContributors(contribs);
      setReviews(revs);
      setRankings(rnks);
      setDilemmas(dils);
      setPolls(pls);
      setSettings(sett);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    purgeLocalDemoStorageOnce();
    // Defer remote Firestore sync slightly so initial frame stays responsive.
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(() => {
        void refreshData();
      }, { timeout: 600 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = globalThis.setTimeout(() => {
      void refreshData();
    }, 60);
    return () => globalThis.clearTimeout(timer);
  }, [refreshData]);

  const updateLocalPoll = useCallback((updated: Poll) => {
    setPolls((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }, []);

  return (
    <PublicationDataContext.Provider
      value={{
        departments,
        articles,
        issues,
        contributors,
        reviews,
        rankings,
        dilemmas,
        polls,
        settings,
        loading,
        refreshData,
        updateLocalPoll,
      }}
    >
      {children}
    </PublicationDataContext.Provider>
  );
}

export function usePublicationData() {
  const ctx = useContext(PublicationDataContext);
  if (!ctx) {
    throw new Error('usePublicationData must be used inside PublicationDataProvider');
  }
  return ctx;
}
