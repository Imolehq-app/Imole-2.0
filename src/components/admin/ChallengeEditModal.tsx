import React, { useState } from 'react';
import { X, RefreshCw, AlertCircle, Edit3, Info } from 'lucide-react';
import { AdminApiClient } from '../../services/api/adminApiClient';
import type {
  BackendSkill,
  BackendChallenge,
  BackendChallengeType,
  BackendDifficulty,
  UpdateChallengePayload,
} from '../../types/adminChallengeApi';

interface ChallengeEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  challenge: BackendChallenge | null;
  skills: BackendSkill[];
  onUpdated: (updated: BackendChallenge) => void;
}

export const ChallengeEditModal: React.FC<ChallengeEditModalProps> = ({
  isOpen,
  onClose,
  challenge,
  skills,
  onUpdated,
}) => {
  const [skillId, setSkillId] = useState<string>(() => challenge?.skillId || '');
  const [type, setType] = useState<BackendChallengeType>(() => challenge?.type || 'multiple_choice');
  const [difficulty, setDifficulty] = useState<BackendDifficulty>(() => challenge?.difficulty || 'medium');
  const [isActive, setIsActive] = useState<boolean>(() => challenge?.isActive ?? true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync state if challenge changes
  React.useEffect(() => {
    if (challenge) {
      setSkillId(challenge.skillId);
      setType(challenge.type);
      setDifficulty(challenge.difficulty);
      setIsActive(challenge.isActive);
      setError(null);
    }
  }, [challenge]);

  if (!isOpen || !challenge) return null;

  // Primary prompt preview
  const primaryTranslation = challenge.translations.find((t) => t.language === 'en') || challenge.translations[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    setSubmitting(true);
    try {
      const payload: UpdateChallengePayload = {
        skillId,
        type,
        difficulty,
        isActive,
      };

      const res = await AdminApiClient.updateChallenge(challenge._id, payload);
      if (res.success && res.challenge) {
        onUpdated(res.challenge);
        onClose();
      } else {
        setError(res.message || 'Failed to update challenge.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error updating challenge.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scaleIn">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#B83806] flex items-center justify-center font-bold">
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Edit Challenge</h3>
              <p className="text-[11px] text-slate-400">Modify properties for challenge {challenge._id.slice(-6)}</p>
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-left">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Prompt Preview */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">
              Challenge Prompt Preview
            </span>
            <p className="text-xs font-bold text-slate-800 leading-relaxed">
              "{primaryTranslation?.prompt || 'No prompt recorded'}"
            </p>
            {primaryTranslation?.options && primaryTranslation.options.length > 0 && (
              <div className="mt-2 pt-2 border-t border-slate-200 flex flex-wrap gap-1.5">
                {primaryTranslation.options.map((opt, i) => (
                  <span
                    key={i}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                      opt === primaryTranslation.correctAnswer
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {opt === primaryTranslation.correctAnswer ? `✓ ${opt}` : opt}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Swagger Note */}
          <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl flex items-start gap-2.5 text-[11px] text-amber-800">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              Per backend specification, <strong>PATCH /admin/challenges/{'{id}'}</strong> updates category, type,
              difficulty, and active status. Prompts and options are managed via localized translation endpoints.
            </p>
          </div>

          {/* Skill Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Life Skill Category
            </label>
            <select
              value={skillId}
              onChange={(e) => setSkillId(e.target.value)}
              className="w-full py-2.5 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#B83806] font-medium"
            >
              {skills.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty & Type Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as BackendDifficulty)}
                className="w-full py-2.5 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#B83806] font-medium"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Response Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as BackendChallengeType)}
                className="w-full py-2.5 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#B83806] font-medium"
              >
                <option value="multiple_choice">Multiple Choice</option>
                <option value="text">Open Text</option>
              </select>
            </div>
          </div>

          {/* Type change notice if changed */}
          {type !== challenge.type && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Note: Changing response type does not modify options in existing translations. You can review and update prompt options in Translation Management.
              </span>
            </div>
          )}

          {/* Active Status Toggle */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="editIsActive"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 text-[#B83806] rounded border-slate-300 focus:ring-[#B83806] cursor-pointer"
            />
            <label htmlFor="editIsActive" className="text-xs font-bold text-slate-700 cursor-pointer">
              Challenge is active for learners
            </label>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 text-xs font-bold bg-[#B83806] hover:bg-[#9E3005] text-white rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
