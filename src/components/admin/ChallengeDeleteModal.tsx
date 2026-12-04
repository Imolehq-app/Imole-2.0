import React, { useState } from 'react';
import { ShieldAlert, RefreshCw, AlertCircle } from 'lucide-react';
import { AdminApiClient } from '../../services/api/adminApiClient';
import type { BackendChallenge } from '../../types/adminChallengeApi';

interface ChallengeDeleteModalProps {
  isOpen: boolean;
  challenge: BackendChallenge | null;
  onClose: () => void;
  onDeleted: (challenge: BackendChallenge) => void;
}

export const ChallengeDeleteModal: React.FC<ChallengeDeleteModalProps> = ({
  isOpen,
  challenge,
  onClose,
  onDeleted,
}) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !challenge) return null;

  const promptPreview =
    challenge.translations.find((t) => t.language === 'en')?.prompt ||
    challenge.translations[0]?.prompt ||
    'Challenge';

  const handleDelete = async () => {
    setError(null);
    setDeleting(true);
    try {
      const res = await AdminApiClient.deleteChallenge(challenge._id);
      if (res.success) {
        onDeleted(res.challenge || { ...challenge, isActive: false });
        onClose();
      } else {
        setError(res.message || 'Failed to deactivate challenge.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error deactivating challenge.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 animate-scaleIn text-left">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <h3 className="text-base font-black text-slate-900 mb-1">
          Deactivate Challenge?
        </h3>

        <p className="text-xs text-slate-500 leading-relaxed mb-4">
          Are you sure you want to deactivate this challenge? Deactivated challenges will no longer appear in learners' daily challenge rotations.
        </p>

        {/* Challenge Preview */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl mb-4">
          <span className="text-[10px] font-extrabold uppercase text-slate-400 block mb-1">
            Challenge Prompt
          </span>
          <p className="text-xs font-bold text-slate-800 line-clamp-2">
            "{promptPreview}"
          </p>
          <span className="text-[10px] font-mono text-slate-400 block mt-1">
            ID: {challenge._id}
          </span>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="px-5 py-2.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
          >
            {deleting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            <span>Deactivate Challenge</span>
          </button>
        </div>
      </div>
    </div>
  );
};
