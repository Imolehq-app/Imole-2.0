import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Languages,
  Search,
  Filter,
  RefreshCw,
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Info,
  Edit3,
} from 'lucide-react';
import { AdminApiClient } from '../../services/api/adminApiClient';
import type {
  BackendChallenge,
  BackendSkill,
  BackendDifficulty,
  BackendLanguage,
  BackendTranslation,
} from '../../types/adminChallengeApi';
import { TranslationEditorModal } from '../../components/admin/TranslationEditorModal';

type TranslationFilterStatus = 'all' | 'complete' | 'incomplete' | 'missing_yo' | 'missing_pcm';

export const LanguageManagementPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const urlChallengeId = searchParams.get('challengeId');

  // Backend Data
  const [challenges, setChallenges] = useState<BackendChallenge[]>([]);
  const [skills, setSkills] = useState<BackendSkill[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [skillFilter, setSkillFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<BackendDifficulty | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'true' | 'false'>('all');
  const [translationFilter, setTranslationFilter] = useState<TranslationFilterStatus>('all');
  const [page, setPage] = useState<number>(1);
  const limit = 10;

  // Translation Editor Modal State
  const [editingChallenge, setEditingChallenge] = useState<BackendChallenge | null>(null);
  const [initialLanguage, setInitialLanguage] = useState<BackendLanguage>('yo');

  const requestSeqRef = useRef<number>(0);

  // Load Skills catalog
  useEffect(() => {
    let isCancelled = false;
    const loadSkills = async () => {
      try {
        const res = await AdminApiClient.getSkills();
        if (isCancelled) return;
        if (res.success && res.skills) {
          setSkills(res.skills);
        }
      } catch {
        // skill loading error handled gracefully
      }
    };
    loadSkills();
    return () => {
      isCancelled = true;
    };
  }, []);

  // Fetch challenges from backend
  const fetchChallenges = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);

    try {
      const res = await AdminApiClient.getChallenges({
        skillId: skillFilter !== 'all' ? skillFilter : undefined,
        difficulty: difficultyFilter !== 'all' ? difficultyFilter : undefined,
        isActive: statusFilter !== 'all' ? statusFilter : undefined,
        page,
        limit,
      });

      if (seq !== requestSeqRef.current) return;

      if (res.success && res.items) {
        setChallenges(res.items);
        setTotalCount(res.total ?? res.items.length);
      } else {
        setError(res.message || 'Failed to retrieve curriculum challenges.');
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(err instanceof Error ? err.message : 'Error loading challenges.');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [skillFilter, difficultyFilter, statusFilter, page, limit]);

  useEffect(() => {
    fetchChallenges();
  }, [fetchChallenges]);

  // Deep-link challenge resolver from ?challengeId=
  useEffect(() => {
    if (!urlChallengeId) return;

    let isCancelled = false;
    const resolveUrlChallenge = async () => {
      // 1. Check if already present in loaded challenges
      const matched = challenges.find((c) => c._id === urlChallengeId);
      if (matched) {
        setEditingChallenge(matched);
        return;
      }

      // 2. Fetch directly by ID if not in currently loaded page
      try {
        const res = await AdminApiClient.getChallenge(urlChallengeId);
        if (isCancelled) return;
        if (res.success && res.challenge) {
          setEditingChallenge(res.challenge);
        } else {
          setError(`Challenge specified in URL (${urlChallengeId}) was not found.`);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(
            `Unable to locate challenge ID from URL (${urlChallengeId}): ${
              err instanceof Error ? err.message : 'Invalid ID'
            }`
          );
        }
      }
    };

    resolveUrlChallenge();

    return () => {
      isCancelled = true;
    };
  }, [urlChallengeId, challenges]);

  // Compute live coverage statistics across currently loaded sample
  const coverageStats = useMemo(() => {
    if (challenges.length === 0) {
      return {
        total: 0,
        enCount: 0,
        yoCount: 0,
        pcmCount: 0,
        completeCount: 0,
        enPct: 100,
        yoPct: 0,
        pcmPct: 0,
      };
    }

    const total = challenges.length;
    let enCount = 0;
    let yoCount = 0;
    let pcmCount = 0;
    let completeCount = 0;

    challenges.forEach((c) => {
      const hasEn = c.translations?.some((t) => t.language === 'en');
      const hasYo = c.translations?.some((t) => t.language === 'yo');
      const hasPcm = c.translations?.some((t) => t.language === 'pcm');

      if (hasEn) enCount++;
      if (hasYo) yoCount++;
      if (hasPcm) pcmCount++;
      if (hasEn && hasYo && hasPcm) completeCount++;
    });

    return {
      total,
      enCount,
      yoCount,
      pcmCount,
      completeCount,
      enPct: Math.round((enCount / total) * 100),
      yoPct: Math.round((yoCount / total) * 100),
      pcmPct: Math.round((pcmCount / total) * 100),
    };
  }, [challenges]);

  // Filter challenges on active page
  const filteredChallenges = useMemo(() => {
    return challenges.filter((c) => {
      // 1. Translation completeness filter
      const hasEn = c.translations?.some((t) => t.language === 'en');
      const hasYo = c.translations?.some((t) => t.language === 'yo');
      const hasPcm = c.translations?.some((t) => t.language === 'pcm');

      if (translationFilter === 'complete') {
        if (!hasEn || !hasYo || !hasPcm) return false;
      } else if (translationFilter === 'incomplete') {
        if (hasEn && hasYo && hasPcm) return false;
      } else if (translationFilter === 'missing_yo') {
        if (hasYo) return false;
      } else if (translationFilter === 'missing_pcm') {
        if (hasPcm) return false;
      }

      // 2. Search query filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();

      const matchesPrompt = c.translations?.some((t) =>
        t.prompt.toLowerCase().includes(q)
      );
      const skillName = skills.find((s) => s._id === c.skillId)?.name.toLowerCase() || '';
      const matchesSkill = skillName.includes(q);
      const matchesId = c._id.toLowerCase().includes(q);

      return matchesPrompt || matchesSkill || matchesId;
    });
  }, [challenges, translationFilter, searchQuery, skills]);

  // Update challenge translations in local state after successful edit/add
  const handleTranslationsUpdated = (updatedTranslations: BackendTranslation[]) => {
    if (!editingChallenge) return;

    setChallenges((prev) =>
      prev.map((c) =>
        c._id === editingChallenge._id
          ? { ...c, translations: updatedTranslations }
          : c
      )
    );

    setEditingChallenge((prev) =>
      prev ? { ...prev, translations: updatedTranslations } : null
    );
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  const getSkillName = (skillId: string) => {
    return skills.find((s) => s._id === skillId)?.name || 'Life Skill';
  };

  const getPrimaryPrompt = (challenge: BackendChallenge) => {
    return (
      challenge.translations?.find((t) => t.language === 'en')?.prompt ||
      challenge.translations?.[0]?.prompt ||
      'No prompt available'
    );
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-100 text-[#B83806] flex items-center justify-center font-bold shrink-0">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Translation Management
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#B83806]/10 text-[#B83806]">
                Localization Center
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Author and maintain multilingual challenge content across English, Yorùbá, and Nigerian Pidgin.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchChallenges}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl transition-colors shadow-2xs cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#B83806]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Language Localization Metrics */}
      <div className="space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-1 gap-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
            Active Page Localization Sample ({challenges.length} of {totalCount} total challenges)
          </span>
          <span className="text-[10px] text-slate-400 font-medium">
            (Metrics reflect loaded page; total platform catalog has {totalCount} challenges)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* English */}
        <div className="p-5 rounded-3xl border border-slate-200/90 bg-white shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-2xl">🇬🇧</span>
            <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              {coverageStats.enPct}% Translated
            </span>
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 mb-0.5">English (en)</h3>
            <p className="text-xs text-slate-500">
              {coverageStats.enCount} of {coverageStats.total} page challenges translated
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${coverageStats.enPct}%` }}
            />
          </div>
        </div>

        {/* Yorùbá */}
        <div className="p-5 rounded-3xl border border-slate-200/90 bg-white shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-2xl">🇳🇬</span>
            <span className="text-xs font-black text-[#B83806] bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200">
              {coverageStats.yoPct}% Translated
            </span>
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 mb-0.5">Yorùbá (yo)</h3>
            <p className="text-xs text-slate-500">
              {coverageStats.yoCount} of {coverageStats.total} page challenges translated
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div
              className="bg-[#B83806] h-full rounded-full transition-all duration-500"
              style={{ width: `${coverageStats.yoPct}%` }}
            />
          </div>
        </div>

        {/* Nigerian Pidgin */}
        <div className="p-5 rounded-3xl border border-slate-200/90 bg-white shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-2xl">🇳🇬</span>
            <span className="text-xs font-black text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
              {coverageStats.pcmPct}% Translated
            </span>
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 mb-0.5">Nigerian Pidgin (pcm)</h3>
            <p className="text-xs text-slate-500">
              {coverageStats.pcmCount} of {coverageStats.total} page challenges translated
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div
              className="bg-blue-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${coverageStats.pcmPct}%` }}
            />
          </div>
        </div>
      </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchChallenges}
            className="text-xs font-bold underline hover:opacity-80"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-[#EDE8E1] p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search this page by prompt, skill, or challenge ID..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#B83806] focus:bg-white focus:ring-2 focus:ring-[#B83806]/10 transition-all font-medium"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 md:pb-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold shrink-0">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          {/* Translation Status Filter */}
          <select
            value={translationFilter}
            onChange={(e) => setTranslationFilter(e.target.value as TranslationFilterStatus)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-[#B83806] cursor-pointer"
          >
            <option value="all">All Coverage</option>
            <option value="complete">Complete (3/3)</option>
            <option value="incomplete">Incomplete (&lt;3)</option>
            <option value="missing_yo">Missing Yorùbá</option>
            <option value="missing_pcm">Missing Pidgin</option>
          </select>

          {/* Skill Filter */}
          <select
            value={skillFilter}
            onChange={(e) => {
              setSkillFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-[#B83806] cursor-pointer"
          >
            <option value="all">All Skills</option>
            {skills.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Difficulty Filter */}
          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value as BackendDifficulty | 'all');
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-[#B83806] cursor-pointer"
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'true' | 'false');
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-[#B83806] cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Search Scope Note */}
      {searchQuery.trim() && (
        <div className="text-[11px] text-slate-500 font-medium px-1 flex items-center gap-1.5 -mt-3">
          <Info className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Showing {filteredChallenges.length} match{filteredChallenges.length === 1 ? '' : 'es'} in currently loaded page ({challenges.length} items). (Backend filters apply across all pages; search filters current page view).
          </span>
        </div>
      )}

      {/* Challenges & Translations Table */}
      <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xs overflow-hidden">
        {loading && challenges.length === 0 ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#B83806] animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-600">Loading challenges from backend...</p>
          </div>
        ) : filteredChallenges.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-800 mb-1">No challenges found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
              {searchQuery || translationFilter !== 'all' || skillFilter !== 'all' || difficultyFilter !== 'all' || statusFilter !== 'all'
                ? 'Try adjusting your search query or filter selections.'
                : 'No curriculum challenges available in the catalog.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-[#EDE8E1] text-slate-500 font-extrabold uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Challenge</th>
                    <th className="py-3.5 px-4">Skill Category</th>
                    <th className="py-3.5 px-4">Difficulty &amp; Type</th>
                    <th className="py-3.5 px-4">Localized Languages</th>
                    <th className="py-3.5 px-4 text-center">Coverage</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE8E1]">
                  {filteredChallenges.map((challenge) => {
                    const hasEn = challenge.translations?.some((t) => t.language === 'en');
                    const hasYo = challenge.translations?.some((t) => t.language === 'yo');
                    const hasPcm = challenge.translations?.some((t) => t.language === 'pcm');
                    const translationCount = (challenge.translations || []).length;
                    const isFullyTranslated = hasEn && hasYo && hasPcm;

                    return (
                      <tr
                        key={challenge._id}
                        className="hover:bg-slate-50/60 transition-colors group"
                      >
                        {/* Challenge Prompt & ID */}
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="font-bold text-slate-900 line-clamp-2 leading-relaxed">
                            {getPrimaryPrompt(challenge)}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="font-mono text-[10px] text-slate-400">
                              ID: {challenge._id.slice(-6)}
                            </span>
                            {!challenge.isActive && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-100 text-slate-500">
                                Inactive
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Skill */}
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-700">
                            {getSkillName(challenge.skillId)}
                          </span>
                        </td>

                        {/* Difficulty & Type */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1 items-start">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                                challenge.difficulty === 'easy'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : challenge.difficulty === 'hard'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {challenge.difficulty}
                            </span>
                            <span className="text-[11px] text-slate-500 capitalize">
                              {challenge.type.replace('_', ' ')}
                            </span>
                          </div>
                        </td>

                        {/* Languages Badges */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            {/* EN */}
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1 ${
                                hasEn
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-400'
                              }`}
                              title={hasEn ? 'English translation available' : 'English missing'}
                            >
                              <span>🇬🇧 EN</span>
                              {hasEn ? '✓' : '—'}
                            </span>

                            {/* YO */}
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1 ${
                                hasYo
                                  ? 'bg-orange-50 text-orange-800 border border-orange-200'
                                  : 'bg-slate-100 text-slate-400'
                              }`}
                              title={hasYo ? 'Yorùbá translation available' : 'Yorùbá missing'}
                            >
                              <span>🇳🇬 YO</span>
                              {hasYo ? '✓' : '—'}
                            </span>

                            {/* PCM */}
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1 ${
                                hasPcm
                                  ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                  : 'bg-slate-100 text-slate-400'
                              }`}
                              title={hasPcm ? 'Nigerian Pidgin translation available' : 'Nigerian Pidgin missing'}
                            >
                              <span>🇳🇬 PCM</span>
                              {hasPcm ? '✓' : '—'}
                            </span>
                          </div>
                        </td>

                        {/* Completeness */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                              isFullyTranslated
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {translationCount}/3
                          </span>
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Direct button for missing Yorùbá */}
                            {!hasYo && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingChallenge(challenge);
                                  setInitialLanguage('yo');
                                }}
                                className="px-2 py-1 rounded-lg text-[10px] font-bold bg-orange-50 hover:bg-orange-100 text-[#B83806] border border-orange-200 transition-colors cursor-pointer"
                                title="Add Yorùbá Translation"
                              >
                                + Yorùbá
                              </button>
                            )}

                            {/* Direct button for missing Pidgin */}
                            {!hasPcm && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingChallenge(challenge);
                                  setInitialLanguage('pcm');
                                }}
                                className="px-2 py-1 rounded-lg text-[10px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors cursor-pointer"
                                title="Add Nigerian Pidgin Translation"
                              >
                                + Pidgin
                              </button>
                            )}

                            {/* Primary Manage Translations button */}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingChallenge(challenge);
                                setInitialLanguage(hasYo ? (hasPcm ? 'en' : 'pcm') : 'yo');
                              }}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Translate</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Toolbar */}
            <div className="px-6 py-4 bg-slate-50/50 border-t border-[#EDE8E1] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 font-medium">
              <div>
                Showing{' '}
                <span className="font-bold text-slate-800">
                  {Math.min(totalCount, (page - 1) * limit + 1)}
                </span>{' '}
                to{' '}
                <span className="font-bold text-slate-800">
                  {Math.min(totalCount, page * limit)}
                </span>{' '}
                of <span className="font-bold text-slate-800">{totalCount}</span> challenges
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 font-bold text-slate-700 text-xs">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Dedicated Translation Editor Modal */}
      <TranslationEditorModal
        isOpen={Boolean(editingChallenge)}
        onClose={() => setEditingChallenge(null)}
        challenge={editingChallenge}
        skills={skills}
        initialLanguage={initialLanguage}
        onTranslationsUpdated={handleTranslationsUpdated}
      />
    </div>
  );
};
