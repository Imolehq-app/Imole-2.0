import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Languages,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Info,
  Plus,
  Trash2,
  Globe,
  HelpCircle,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { AdminApiClient } from '../../services/api/adminApiClient';
import type {
  BackendChallenge,
  BackendSkill,
  BackendLanguage,
  BackendTranslation,
  AddTranslationPayload,
  UpdateTranslationPayload,
} from '../../types/adminChallengeApi';

interface TranslationEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  challenge: BackendChallenge | null;
  skills: BackendSkill[];
  onTranslationsUpdated: (updatedTranslations: BackendTranslation[]) => void;
  initialLanguage?: BackendLanguage;
}

const SUPPORTED_LOCALES: {
  code: BackendLanguage;
  name: string;
  nativeName: string;
  flag: string;
}[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'yo', name: 'Yorùbá', nativeName: 'Èdè Yorùbá', flag: '🇳🇬' },
  { code: 'pcm', name: 'Nigerian Pidgin', nativeName: 'Naijá / Brokin', flag: '🇳🇬' },
];

export const TranslationEditorModal: React.FC<TranslationEditorModalProps> = ({
  isOpen,
  onClose,
  challenge,
  skills,
  onTranslationsUpdated,
  initialLanguage = 'yo',
}) => {
  const [activeLang, setActiveLang] = useState<BackendLanguage>(initialLanguage);
  const [prompt, setPrompt] = useState<string>('');
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [correctAnswer, setCorrectAnswer] = useState<string>('');

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successFeedback, setSuccessFeedback] = useState<string | null>(null);

  const requestSeqRef = useRef<number>(0);

  // Track if current language draft has unsaved changes
  const isDirty = React.useMemo(() => {
    if (!challenge) return false;
    const existing = challenge.translations?.find((t) => t.language === activeLang);
    const origPrompt = existing?.prompt || '';
    const origAnswer = existing?.correctAnswer || '';
    const origOptions = existing?.options || [];

    if (prompt.trim() !== origPrompt.trim()) return true;

    if (challenge.type === 'multiple_choice') {
      if (correctAnswer.trim() !== origAnswer.trim()) return true;
      const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
      const cleanOrig = origOptions.map((o) => o.trim()).filter(Boolean);
      if (cleanOpts.length !== cleanOrig.length) return true;
      if (cleanOpts.some((o, i) => o !== cleanOrig[i])) return true;
    }

    return false;
  }, [challenge, activeLang, prompt, options, correctAnswer]);

  // Sync active language when modal opens or initialLanguage changes
  useEffect(() => {
    if (isOpen) {
      setActiveLang(initialLanguage);
    }
  }, [isOpen, initialLanguage]);

  // Load translation data whenever active language or challenge changes
  useEffect(() => {
    if (!challenge) return;

    setFormError(null);
    setSuccessFeedback(null);

    const existing = challenge.translations?.find((t) => t.language === activeLang);

    if (existing) {
      setPrompt(existing.prompt || '');
      if (challenge.type === 'multiple_choice') {
        const existingOpts = existing.options && existing.options.length > 0 ? existing.options : ['', ''];
        setOptions(existingOpts);
        setCorrectAnswer(existing.correctAnswer || existingOpts[0] || '');
      } else {
        setOptions([]);
        setCorrectAnswer('');
      }
    } else {
      // New translation draft
      setPrompt('');
      if (challenge.type === 'multiple_choice') {
        // Pre-fill empty slots matching options count of English reference if available
        const enTrans = challenge.translations?.find((t) => t.language === 'en');
        const optCount = enTrans?.options?.length || 4;
        setOptions(Array(optCount).fill(''));
        setCorrectAnswer('');
      } else {
        setOptions([]);
        setCorrectAnswer('');
      }
    }
  }, [activeLang, challenge]);

  // Auto-dismiss success feedback
  useEffect(() => {
    if (successFeedback) {
      const timer = setTimeout(() => setSuccessFeedback(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successFeedback]);

  if (!isOpen || !challenge) return null;

  const skillName = skills.find((s) => s._id === challenge.skillId)?.name || 'Life Skill';
  const englishRef = challenge.translations?.find((t) => t.language === 'en');
  const existingTranslation = challenge.translations?.find((t) => t.language === activeLang);
  const isEditingExisting = Boolean(existingTranslation);

  // Handlers for option list management
  const handleOptionChange = (idx: number, val: string) => {
    const next = [...options];
    const prevVal = next[idx];
    next[idx] = val;
    setOptions(next);
    if (correctAnswer === prevVal) {
      setCorrectAnswer(val);
    }
  };

  const handleAddOption = () => {
    if (options.length < 6) {
      setOptions([...options, '']);
    }
  };

  const handleRemoveOption = (idx: number) => {
    if (options.length <= 2) return;
    const removedVal = options[idx];
    const next = options.filter((_, i) => i !== idx);
    setOptions(next);
    if (correctAnswer === removedVal) {
      setCorrectAnswer(next.find((o) => o.trim() !== '') || '');
    }
  };

  const handleMoveOption = (idx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= options.length) return;
    const next = [...options];
    const temp = next[idx];
    next[idx] = next[targetIdx];
    next[targetIdx] = temp;
    setOptions(next);
  };

  const handleSwitchLanguage = (targetLang: BackendLanguage) => {
    if (targetLang === activeLang) return;
    if (isDirty) {
      const currentName = SUPPORTED_LOCALES.find((l) => l.code === activeLang)?.name || activeLang;
      const targetName = SUPPORTED_LOCALES.find((l) => l.code === targetLang)?.name || targetLang;
      const confirmed = window.confirm(
        `You have unsaved changes in ${currentName}. Do you want to discard them and switch to ${targetName}?`
      );
      if (!confirmed) return;
    }
    setActiveLang(targetLang);
  };

  const handleClose = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        'You have unsaved translation changes. Are you sure you want to exit without saving?'
      );
      if (!confirmed) return;
    }
    onClose();
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessFeedback(null);

    if (!prompt.trim()) {
      setFormError('Please enter a localized prompt for this translation.');
      return;
    }

    let cleanOptions: string[] = [];
    let cleanAnswer = '';

    if (challenge.type === 'multiple_choice') {
      cleanOptions = options.map((o) => o.trim()).filter(Boolean);
      cleanAnswer = correctAnswer.trim();

      if (cleanOptions.length < 2) {
        setFormError('Multiple choice challenges must have at least 2 non-empty options.');
        return;
      }

      if (!cleanAnswer || !cleanOptions.includes(cleanAnswer)) {
        setFormError('Please select one of the localized options as the correct answer.');
        return;
      }
    }

    const currentSeq = ++requestSeqRef.current;
    setSubmitting(true);

    try {
      if (isEditingExisting) {
        // PATCH /admin/challenges/{id}/translations/{language}
        const payload: UpdateTranslationPayload = {
          prompt: prompt.trim(),
          ...(challenge.type === 'multiple_choice'
            ? {
                options: cleanOptions,
                correctAnswer: cleanAnswer,
              }
            : {}),
        };

        const res = await AdminApiClient.updateTranslation(
          challenge._id,
          activeLang,
          payload
        );

        if (currentSeq !== requestSeqRef.current) return;

        if (res.success && res.translations) {
          onTranslationsUpdated(res.translations);
          setSuccessFeedback(
            `${SUPPORTED_LOCALES.find((l) => l.code === activeLang)?.name || activeLang} translation updated successfully.`
          );
        } else {
          setFormError(res.message || 'Failed to update translation.');
        }
      } else {
        // POST /admin/challenges/{id}/translations
        const payload: AddTranslationPayload = {
          language: activeLang,
          prompt: prompt.trim(),
          ...(challenge.type === 'multiple_choice'
            ? {
                options: cleanOptions,
                correctAnswer: cleanAnswer,
              }
            : {}),
        };

        const res = await AdminApiClient.addTranslation(challenge._id, payload);

        if (currentSeq !== requestSeqRef.current) return;

        if (res.success && res.translations) {
          onTranslationsUpdated(res.translations);
          setSuccessFeedback(
            `${SUPPORTED_LOCALES.find((l) => l.code === activeLang)?.name || activeLang} translation created successfully.`
          );
        } else {
          setFormError(res.message || 'Failed to add translation.');
        }
      }
    } catch (err) {
      if (currentSeq !== requestSeqRef.current) return;
      setFormError(err instanceof Error ? err.message : 'An error occurred while saving.');
    } finally {
      if (currentSeq === requestSeqRef.current) {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-scaleIn">
        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-white z-10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-[#B83806] flex items-center justify-center font-bold">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900">Translation Editor</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-600">
                  {challenge._id.slice(-6)}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {skillName} •{' '}
                <span className="capitalize">{challenge.difficulty}</span> •{' '}
                <span className="capitalize">{challenge.type.replace('_', ' ')}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-left">
          {/* Feedback Banners */}
          {successFeedback && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-2xs animate-fadeIn">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successFeedback}</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccessFeedback(null)}
                className="text-emerald-500 hover:text-emerald-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {formError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2.5 shadow-2xs animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* English Reference Box (Source Truth) */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>Original English Reference (en)</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-600 border border-slate-200">
                Source
              </span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed">
              "{englishRef?.prompt || 'No English prompt provided'}"
            </p>

            {challenge.type === 'multiple_choice' && englishRef?.options && englishRef.options.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                  English Options & Correct Answer
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {englishRef.options.map((opt, i) => {
                    const isCorrect = opt === englishRef.correctAnswer;
                    return (
                      <span
                        key={i}
                        className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${
                          isCorrect
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold'
                            : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      >
                        {isCorrect ? `✓ ${opt}` : opt}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Language Tabs Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold text-slate-700">
                Target Language
              </label>
              <span className="text-[11px] text-slate-400 font-medium">
                Select language to author or edit
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {SUPPORTED_LOCALES.map((locale) => {
                const isSelected = activeLang === locale.code;
                const hasTranslation = challenge.translations?.some(
                  (t) => t.language === locale.code
                );

                return (
                  <button
                    key={locale.code}
                    type="button"
                    onClick={() => handleSwitchLanguage(locale.code)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#B83806] bg-orange-50/40 ring-2 ring-[#B83806]/15'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-base">{locale.flag}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                          hasTranslation
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {hasTranslation ? 'Existing' : 'Missing'}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 leading-tight">
                        {locale.name}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">{locale.nativeName}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Localization Form */}
          <form onSubmit={handleSubmit} className="space-y-5 pt-2">
            {/* Status explanation notice */}
            <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl text-[11px] text-amber-800 flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  {isEditingExisting
                    ? `Editing existing ${SUPPORTED_LOCALES.find((l) => l.code === activeLang)?.name} translation.`
                    : `Authoring new ${SUPPORTED_LOCALES.find((l) => l.code === activeLang)?.name} translation.`}
                </p>
                <p className="text-amber-700 mt-0.5 text-[10px]">
                  {isEditingExisting
                    ? 'Changes will be saved via PATCH /admin/challenges/{id}/translations/{language}.'
                    : 'A new translation record will be registered via POST /admin/challenges/{id}/translations.'}
                </p>
              </div>
            </div>

            {/* Prompt Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-800">
                  {SUPPORTED_LOCALES.find((l) => l.code === activeLang)?.name} Prompt / Question *
                </label>
                <span className="text-[11px] text-slate-400">Required</span>
              </div>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={`Type the localized challenge question in ${
                  SUPPORTED_LOCALES.find((l) => l.code === activeLang)?.name
                }...`}
                className="w-full p-3 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#B83806] focus:ring-2 focus:ring-[#B83806]/10 font-medium text-slate-800 leading-relaxed transition-all"
              />
            </div>

            {/* Multiple Choice Options (Rendered only for multiple_choice) */}
            {challenge.type === 'multiple_choice' && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block">
                      Localized Multiple-Choice Options *
                    </label>
                    <span className="text-[11px] text-slate-400">
                      Provide at least 2 options and select the correct answer.
                    </span>
                  </div>
                  {options.length < 6 && (
                    <button
                      type="button"
                      onClick={handleAddOption}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#B83806] bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Option</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {options.map((opt, idx) => {
                    const isSelectedAsCorrect = opt.trim() !== '' && correctAnswer === opt;

                    return (
                      <div
                        key={idx}
                        className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${
                          isSelectedAsCorrect
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        {/* Radio for Correct Answer */}
                        <button
                          type="button"
                          onClick={() => opt.trim() && setCorrectAnswer(opt)}
                          disabled={!opt.trim()}
                          title={
                            opt.trim()
                              ? 'Designate this option as correct answer'
                              : 'Enter text first to select as correct'
                          }
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border cursor-pointer transition-colors ${
                            isSelectedAsCorrect
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 hover:border-slate-400 bg-white text-transparent'
                          } ${!opt.trim() ? 'opacity-40 cursor-not-allowed' : ''}`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>

                        {/* Input Field */}
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => handleOptionChange(idx, e.target.value)}
                          placeholder={`Option ${idx + 1}...`}
                          className="flex-1 py-1 px-2 text-xs text-slate-800 bg-transparent outline-none font-medium"
                        />

                        {/* Reorder Buttons */}
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveOption(idx, 'up')}
                            className="p-1 text-slate-300 hover:text-slate-600 disabled:opacity-20 disabled:hover:text-slate-300 transition-colors"
                            title="Move Option Up"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === options.length - 1}
                            onClick={() => handleMoveOption(idx, 'down')}
                            className="p-1 text-slate-300 hover:text-slate-600 disabled:opacity-20 disabled:hover:text-slate-300 transition-colors"
                            title="Move Option Down"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Remove Option Button */}
                        {options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(idx)}
                            className="p-1 text-slate-300 hover:text-rose-500 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Click the circular badge beside an option to mark it as the correct answer.
                  </span>
                </div>
              </div>
            )}

            {/* Text Challenge explanation (no options) */}
            {challenge.type === 'text' && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-500 flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  This is an Open-Text challenge. Learners submit custom written answers, so no multiple-choice options or fixed answers are required.
                </span>
              </div>
            )}

            {/* Footer Actions */}
            <div className="pt-4 flex items-center justify-between border-t border-slate-100">
              <span className="text-[11px] text-slate-400">
                Translations are saved directly to the curriculum catalog.
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-xs font-bold bg-[#B83806] hover:bg-[#9E3005] text-white rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isEditingExisting ? 'Update Translation' : 'Save Translation'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
