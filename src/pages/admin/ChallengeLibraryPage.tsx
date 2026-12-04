import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  X,
  Eye,
  Edit3,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Info,
  Languages,
} from 'lucide-react';
import { AdminApiClient } from '../../services/api/adminApiClient';
import type {
  BackendChallenge,
  BackendSkill,
  BackendDifficulty,
} from '../../types/adminChallengeApi';
import { ChallengeCreateModal } from '../../components/admin/ChallengeCreateModal';
import { ChallengeEditModal } from '../../components/admin/ChallengeEditModal';
import { ChallengeDetailsModal } from '../../components/admin/ChallengeDetailsModal';
import { ChallengeDeleteModal } from '../../components/admin/ChallengeDeleteModal';

export const ChallengeLibraryPage: React.FC = () => {
  // Data State
  const [challenges, setChallenges] = useState<BackendChallenge[]>([]);
  const [skills, setSkills] = useState<BackendSkill[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Pagination State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [skillFilter, setSkillFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<BackendDifficulty | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'true' | 'false'>('all');
  const [page, setPage] = useState<number>(1);
  const limit = 10;

  // Modals State
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [editingChallenge, setEditingChallenge] = useState<BackendChallenge | null>(null);
  const [viewingChallengeId, setViewingChallengeId] = useState<string | null>(null);
  const [deletingChallenge, setDeletingChallenge] = useState<BackendChallenge | null>(null);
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
      } catch (err) {
        console.warn('Failed to load skills:', err);
      }
    };
    loadSkills();
    return () => {
      isCancelled = true;
    };
  }, []);

  // Fetch Challenges from Backend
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
        setError(res.message || 'Failed to retrieve challenges.');
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(err instanceof Error ? err.message : 'Error loading challenge library.');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [skillFilter, difficultyFilter, statusFilter, page, limit]);

  useEffect(() => {
    fetchChallenges();
  }, [fetchChallenges]);

  // Flash message auto-dismiss
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // Client search filtering on the active page
  const filteredChallenges = useMemo(() => {
    if (!searchQuery.trim()) return challenges;
    const query = searchQuery.toLowerCase().trim();

    return challenges.filter((c) => {
      // Search in prompts across all translations
      const matchesPrompt = c.translations.some((t) => t.prompt.toLowerCase().includes(query));
      // Search in skill name
      const skillName = skills.find((s) => s._id === c.skillId)?.name.toLowerCase() || '';
      const matchesSkill = skillName.includes(query);
      // Search in ID
      const matchesId = c._id.toLowerCase().includes(query);

      return matchesPrompt || matchesSkill || matchesId;
    });
  }, [challenges, searchQuery, skills]);

  // Handlers for modal actions
  const handleCreated = (newChallenge: BackendChallenge) => {
    setSuccessMessage('Challenge created successfully.');
    // Insert new challenge and refresh
    setChallenges((prev) => [newChallenge, ...prev]);
    setTotalCount((t) => t + 1);
    fetchChallenges();
  };

  const handleUpdated = (updated: BackendChallenge) => {
    setSuccessMessage('Challenge updated successfully.');
    setChallenges((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
  };

  const handleDeleted = (deactivated: BackendChallenge) => {
    setSuccessMessage('Challenge deactivated successfully.');
    if (statusFilter === 'true') {
      // If filtering active challenges only, remove deactivated item immediately
      setChallenges((prev) => prev.filter((c) => c._id !== deactivated._id));
      setTotalCount((t) => Math.max(0, t - 1));
    } else {
      setChallenges((prev) => prev.map((c) => (c._id === deactivated._id ? deactivated : c)));
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  const getSkillName = (skillId: string) => {
    return skills.find((s) => s._id === skillId)?.name || 'Life Skill';
  };

  const getPrimaryPrompt = (challenge: BackendChallenge) => {
    return (
      challenge.translations.find((t) => t.language === 'en')?.prompt ||
      challenge.translations[0]?.prompt ||
      'No prompt available'
    );
  };

  return (
    <div className="space-y-6 text-left">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Challenge Library
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#B83806]/10 text-[#B83806]">
              {totalCount} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage daily challenges across Nigeria-centric life skills curriculum.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchChallenges}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh list"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B83806] hover:bg-[#9E3005] text-white text-xs font-bold transition-all shadow-sm shadow-[#B83806]/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Challenge</span>
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-2xs animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-500 hover:text-emerald-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Banner */}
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
            placeholder="Search this page by prompt, skill, or ID..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#B83806] focus:bg-white focus:ring-2 focus:ring-[#B83806]/10 transition-all font-medium"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 md:pb-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold shrink-0">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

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

      {/* Active Search Clarification */}
      {searchQuery.trim() && (
        <div className="text-[11px] text-slate-500 font-medium px-1 flex items-center gap-1.5 -mt-3">
          <Info className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Showing {filteredChallenges.length} match{filteredChallenges.length === 1 ? '' : 'es'} in currently loaded page ({challenges.length} items). (Backend filters apply across all pages; search filters current page view).
          </span>
        </div>
      )}

      {/* Challenges Table & List */}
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
              {searchQuery || skillFilter !== 'all' || difficultyFilter !== 'all' || statusFilter !== 'all'
                ? 'Try adjusting your search query or filter selections.'
                : 'No curriculum challenges currently exist in the database.'}
            </p>
            {searchQuery || skillFilter !== 'all' || difficultyFilter !== 'all' || statusFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSkillFilter('all');
                  setDifficultyFilter('all');
                  setStatusFilter('all');
                  setPage(1);
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#B83806] hover:bg-[#9E3005] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Create First Challenge
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Prompt / Question</th>
                  <th className="py-3.5 px-6">Skill Category</th>
                  <th className="py-3.5 px-6">Type</th>
                  <th className="py-3.5 px-6">Difficulty</th>
                  <th className="py-3.5 px-6">Languages</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredChallenges.map((challenge) => {
                  const prompt = getPrimaryPrompt(challenge);
                  const skillName = getSkillName(challenge.skillId);

                  return (
                    <tr
                      key={challenge._id}
                      className="hover:bg-orange-50/30 transition-colors"
                    >
                      {/* Prompt */}
                      <td className="py-4 px-6 max-w-xs sm:max-w-md">
                        <div className="font-bold text-slate-900 line-clamp-2 leading-relaxed">
                          {prompt}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          ID: {challenge._id.slice(-6)}
                        </span>
                      </td>

                      {/* Skill Name */}
                      <td className="py-4 px-6">
                        <span className="font-semibold text-slate-700">
                          {skillName}
                        </span>
                      </td>

                      {/* Type */}
                      <td className="py-4 px-6">
                        <span className="capitalize text-slate-600 font-medium">
                          {challenge.type.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Difficulty Badge */}
                      <td className="py-4 px-6">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                            challenge.difficulty === 'easy'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                              : challenge.difficulty === 'hard'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200/60'
                              : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                          }`}
                        >
                          {challenge.difficulty}
                        </span>
                      </td>

                      {/* Languages Available */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1">
                          {challenge.translations.map((t) => (
                            <span
                              key={t.language}
                              className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[10px] uppercase"
                            >
                              {t.language}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="py-4 px-6">
                        {challenge.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            <span>Inactive</span>
                          </span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View Details */}
                          <button
                            type="button"
                            onClick={() => setViewingChallengeId(challenge._id)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
                            title="View Challenge Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit Challenge */}
                          <button
                            type="button"
                            onClick={() => setEditingChallenge(challenge)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                            title="Edit Challenge Properties"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Manage Translations */}
                          <Link
                            to={`/admin/languages?challengeId=${challenge._id}`}
                            className="p-1.5 rounded-lg border border-orange-200 hover:border-orange-300 bg-orange-50/50 hover:bg-orange-100/70 text-[#B83806] transition-colors cursor-pointer inline-flex items-center"
                            title="Manage Localized Translations"
                          >
                            <Languages className="w-3.5 h-3.5" />
                          </Link>

                          {/* Deactivate / Delete Challenge */}
                          <button
                            type="button"
                            onClick={() => setDeletingChallenge(challenge)}
                            className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                            title="Deactivate Challenge"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {totalCount > limit && (
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing{' '}
              <span className="font-bold text-slate-900">
                {(page - 1) * limit + 1}
              </span>{' '}
              to{' '}
              <span className="font-bold text-slate-900">
                {Math.min(page * limit, totalCount)}
              </span>{' '}
              of <span className="font-bold text-slate-900">{totalCount}</span> challenges
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-bold text-slate-700 px-2">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <ChallengeCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        skills={skills}
        onCreated={handleCreated}
      />

      <ChallengeEditModal
        isOpen={Boolean(editingChallenge)}
        onClose={() => setEditingChallenge(null)}
        challenge={editingChallenge}
        skills={skills}
        onUpdated={handleUpdated}
      />

      <ChallengeDetailsModal
        isOpen={Boolean(viewingChallengeId)}
        challengeId={viewingChallengeId}
        skills={skills}
        onClose={() => setViewingChallengeId(null)}
      />

      <ChallengeDeleteModal
        isOpen={Boolean(deletingChallenge)}
        challenge={deletingChallenge}
        onClose={() => setDeletingChallenge(null)}
        onDeleted={handleDeleted}
      />
    </div>
  );
};

export default ChallengeLibraryPage;
