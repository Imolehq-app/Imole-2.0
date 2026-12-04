import React, { useEffect, useState } from 'react';
import {
  X,
  BookOpen,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { AdminApiClient } from '../../services/api/adminApiClient';
import type {
  BackendSkill,
  BackendChallenge,
} from '../../types/adminChallengeApi';

interface ChallengeDetailsModalProps {
  isOpen: boolean;
  challengeId: string | null;
  skills: BackendSkill[];
  onClose: () => void;
}

export const ChallengeDetailsModal: React.FC<ChallengeDetailsModalProps> = ({
  isOpen,
  challengeId,
  skills,
  onClose,
}) => {
  const [challenge, setChallenge] = useState<BackendChallenge | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !challengeId) {
      setChallenge(null);
      setError(null);
      return;
    }

    let isCancelled = false;
    const fetchDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await AdminApiClient.getChallenge(challengeId);
        if (isCancelled) return;
        if (res.success && res.challenge) {
          setChallenge(res.challenge);
        } else {
          setError(res.message || 'Challenge record could not be found.');
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : 'Error fetching challenge details.');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchDetails();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, challengeId]);

  if (!isOpen) return null;

  const skillName = skills.find((s) => s._id === challenge?.skillId)?.name || challenge?.skillId || 'Unknown Skill';

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'N/A';
    try {
      return new Date(isoString).toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const formatLanguageName = (lang: string) => {
    switch (lang) {
      case 'en':
        return 'English (en)';
      case 'yo':
        return 'Yorùbá (yo)';
      case 'pcm':
        return 'Nigerian Pidgin (pcm)';
      default:
        return lang.toUpperCase();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scaleIn">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#B83806] flex items-center justify-center font-bold">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Challenge Details</h3>
              <p className="text-[11px] text-slate-400 font-mono">ID: {challengeId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 text-left">
          {loading && (
            <div className="p-12 text-center">
              <RefreshCw className="w-8 h-8 text-[#B83806] animate-spin mx-auto mb-3" />
              <p className="text-xs font-bold text-slate-600">Retrieving challenge specifications from backend...</p>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            </div>
          )}

          {!loading && !error && challenge && (
            <>
              {/* Metadata Badges Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                    Life Skill
                  </span>
                  <span className="text-xs font-bold text-slate-900 truncate block">
                    {skillName}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                    Difficulty
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                      challenge.difficulty === 'easy'
                        ? 'bg-emerald-50 text-emerald-700'
                        : challenge.difficulty === 'hard'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {challenge.difficulty}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                    Type
                  </span>
                  <span className="text-xs font-bold text-slate-900 capitalize">
                    {challenge.type.replace('_', ' ')}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                    Status
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      challenge.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {challenge.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              {/* Creation Telemetry */}
              <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-[11px] text-slate-500 space-y-1">
                <div className="flex items-center justify-between">
                  <span>Created By Admin ID:</span>
                  <span className="font-mono text-slate-700 font-bold">{challenge.createdBy || 'System'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Created At:</span>
                  <span className="text-slate-700 font-medium">{formatDate(challenge.createdAt)}</span>
                </div>
                {challenge.updatedAt && (
                  <div className="flex items-center justify-between">
                    <span>Last Updated:</span>
                    <span className="text-slate-700 font-medium">{formatDate(challenge.updatedAt)}</span>
                  </div>
                )}
              </div>

              {/* Translations List */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                  Translations ({(challenge.translations || []).length})
                </h4>

                {(challenge.translations || []).map((tr, index) => (
                  <div
                    key={index}
                    className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-orange-50 text-[#B83806] border border-orange-200/60">
                        {formatLanguageName(tr.language)}
                      </span>
                      {tr.correctAnswer && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          Correct: {tr.correctAnswer}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        Prompt / Question
                      </span>
                      <p className="text-xs font-bold text-slate-900 leading-relaxed">
                        "{tr.prompt}"
                      </p>
                    </div>

                    {tr.options && tr.options.length > 0 && (
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                          Options
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {tr.options.map((opt, i) => {
                            const isCorrect = opt === tr.correctAnswer;
                            return (
                              <div
                                key={i}
                                className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
                                  isCorrect
                                    ? 'bg-emerald-50/60 border-emerald-300 text-emerald-900 font-bold'
                                    : 'bg-slate-50 border-slate-200 text-slate-700'
                                }`}
                              >
                                <span>{opt}</span>
                                {isCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Footer Action */}
          <div className="pt-3 flex justify-end border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
