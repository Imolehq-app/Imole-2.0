import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  AlertCircle,
  RefreshCw,
  BookOpen,
} from 'lucide-react';
import { AdminApiClient } from '../../services/api/adminApiClient';
import type {
  BackendSkill,
  BackendChallengeType,
  BackendDifficulty,
  BackendLanguage,
  BackendTranslation,
  CreateChallengePayload,
  BackendChallenge,
} from '../../types/adminChallengeApi';

interface ChallengeCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  skills: BackendSkill[];
  onCreated: (newChallenge: BackendChallenge) => void;
}

export const ChallengeCreateModal: React.FC<ChallengeCreateModalProps> = ({
  isOpen,
  onClose,
  skills,
  onCreated,
}) => {
  // Core Challenge Properties
  const [skillId, setSkillId] = useState<string>(skills[0]?._id || '');
  const [type, setType] = useState<BackendChallengeType>('multiple_choice');
  const [difficulty, setDifficulty] = useState<BackendDifficulty>('medium');
  const [isActive, setIsActive] = useState<boolean>(true);

  // Active translation tab for editing
  const [activeLang, setActiveLang] = useState<BackendLanguage>('en');

  // Trilingual Translations State
  // English (required)
  const [promptEn, setPromptEn] = useState('');
  const [optionsEn, setOptionsEn] = useState<string[]>(['', '', '', '']);
  const [correctAnswerEn, setCorrectAnswerEn] = useState<string>('');

  // Yoruba (optional)
  const [promptYo, setPromptYo] = useState('');
  const [optionsYo, setOptionsYo] = useState<string[]>(['', '', '', '']);
  const [correctAnswerYo, setCorrectAnswerYo] = useState<string>('');

  // Nigerian Pidgin (optional)
  const [promptPcm, setPromptPcm] = useState('');
  const [optionsPcm, setOptionsPcm] = useState<string[]>(['', '', '', '']);
  const [correctAnswerPcm, setCorrectAnswerPcm] = useState<string>('');

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Option modification helpers
  const handleOptionChange = (lang: BackendLanguage, index: number, value: string) => {
    if (lang === 'en') {
      const updated = [...optionsEn];
      const oldValue = updated[index];
      updated[index] = value;
      setOptionsEn(updated);
      if (correctAnswerEn === oldValue) {
        setCorrectAnswerEn(value);
      }
    } else if (lang === 'yo') {
      const updated = [...optionsYo];
      const oldValue = updated[index];
      updated[index] = value;
      setOptionsYo(updated);
      if (correctAnswerYo === oldValue) {
        setCorrectAnswerYo(value);
      }
    } else {
      const updated = [...optionsPcm];
      const oldValue = updated[index];
      updated[index] = value;
      setOptionsPcm(updated);
      if (correctAnswerPcm === oldValue) {
        setCorrectAnswerPcm(value);
      }
    }
  };

  const handleAddOption = (lang: BackendLanguage) => {
    if (lang === 'en') {
      if (optionsEn.length < 6) setOptionsEn([...optionsEn, '']);
    } else if (lang === 'yo') {
      if (optionsYo.length < 6) setOptionsYo([...optionsYo, '']);
    } else {
      if (optionsPcm.length < 6) setOptionsPcm([...optionsPcm, '']);
    }
  };

  const handleRemoveOption = (lang: BackendLanguage, index: number) => {
    if (lang === 'en') {
      if (optionsEn.length > 2) {
        const removed = optionsEn[index];
        const updated = optionsEn.filter((_, i) => i !== index);
        setOptionsEn(updated);
        if (correctAnswerEn === removed) {
          setCorrectAnswerEn(updated[0] || '');
        }
      }
    } else if (lang === 'yo') {
      if (optionsYo.length > 2) {
        const removed = optionsYo[index];
        const updated = optionsYo.filter((_, i) => i !== index);
        setOptionsYo(updated);
        if (correctAnswerYo === removed) {
          setCorrectAnswerYo(updated[0] || '');
        }
      }
    } else {
      if (optionsPcm.length > 2) {
        const removed = optionsPcm[index];
        const updated = optionsPcm.filter((_, i) => i !== index);
        setOptionsPcm(updated);
        if (correctAnswerPcm === removed) {
          setCorrectAnswerPcm(updated[0] || '');
        }
      }
    }
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const selectedSkillId = skillId || skills[0]?._id;
    if (!selectedSkillId) {
      setFormError('Please select a valid Life Skill category.');
      return;
    }

    // English prompt is mandatory
    if (!promptEn.trim()) {
      setFormError('English challenge prompt is required.');
      setActiveLang('en');
      return;
    }

    if (type === 'multiple_choice') {
      const cleanOptionsEn = optionsEn.map((o) => o.trim()).filter(Boolean);
      if (cleanOptionsEn.length < 2) {
        setFormError('Multiple choice challenges must have at least 2 non-empty options in English.');
        setActiveLang('en');
        return;
      }
      if (!correctAnswerEn.trim() || !cleanOptionsEn.includes(correctAnswerEn.trim())) {
        setFormError('Please select one of the English options as the correct answer.');
        setActiveLang('en');
        return;
      }

      // If Yoruba prompt is provided, ensure valid options and correct answer
      if (promptYo.trim()) {
        const cleanOptionsYo = optionsYo.map((o) => o.trim()).filter(Boolean);
        if (cleanOptionsYo.length < 2) {
          setFormError('Yorùbá translation must include at least 2 options for multiple choice challenges.');
          setActiveLang('yo');
          return;
        }
        if (!correctAnswerYo.trim() || !cleanOptionsYo.includes(correctAnswerYo.trim())) {
          setFormError('Please select one of the Yorùbá options as the correct answer.');
          setActiveLang('yo');
          return;
        }
      }

      // If Pidgin prompt is provided, ensure valid options and correct answer
      if (promptPcm.trim()) {
        const cleanOptionsPcm = optionsPcm.map((o) => o.trim()).filter(Boolean);
        if (cleanOptionsPcm.length < 2) {
          setFormError('Nigerian Pidgin translation must include at least 2 options for multiple choice challenges.');
          setActiveLang('pcm');
          return;
        }
        if (!correctAnswerPcm.trim() || !cleanOptionsPcm.includes(correctAnswerPcm.trim())) {
          setFormError('Please select one of the Nigerian Pidgin options as the correct answer.');
          setActiveLang('pcm');
          return;
        }
      }
    }

    // Build translations array
    const translations: BackendTranslation[] = [
      {
        language: 'en',
        prompt: promptEn.trim(),
        ...(type === 'multiple_choice'
          ? {
              options: optionsEn.map((o) => o.trim()).filter(Boolean),
              correctAnswer: correctAnswerEn.trim(),
            }
          : {}),
      },
    ];

    // Optional Yoruba translation
    if (promptYo.trim()) {
      translations.push({
        language: 'yo',
        prompt: promptYo.trim(),
        ...(type === 'multiple_choice'
          ? {
              options: optionsYo.map((o) => o.trim()).filter(Boolean),
              correctAnswer: correctAnswerYo.trim() || optionsYo[0]?.trim() || '',
            }
          : {}),
      });
    }

    // Optional Pidgin translation
    if (promptPcm.trim()) {
      translations.push({
        language: 'pcm',
        prompt: promptPcm.trim(),
        ...(type === 'multiple_choice'
          ? {
              options: optionsPcm.map((o) => o.trim()).filter(Boolean),
              correctAnswer: correctAnswerPcm.trim() || optionsPcm[0]?.trim() || '',
            }
          : {}),
      });
    }

    setSubmitting(true);
    try {
      const payload: CreateChallengePayload = {
        skillId: selectedSkillId,
        type,
        difficulty,
        isActive,
        translations,
      };

      const res = await AdminApiClient.createChallenge(payload);
      if (res.success && res.challenge) {
        onCreated(res.challenge);
        onClose();
      } else {
        setFormError(res.message || 'Failed to create challenge.');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error submitting challenge.');
    } finally {
      setSubmitting(false);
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
              <h3 className="text-sm font-black text-slate-900">Create Challenge</h3>
              <p className="text-[11px] text-slate-400">Add a new curriculum challenge</p>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-left">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Core Properties Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Skill Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Life Skill Category
              </label>
              <select
                value={skillId || (skills[0]?._id ?? '')}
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

            {/* Difficulty Level */}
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

            {/* Type */}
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

          {/* Active Status Checkbox */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActiveCheck"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 text-[#B83806] rounded border-slate-300 focus:ring-[#B83806]"
            />
            <label htmlFor="isActiveCheck" className="text-xs font-bold text-slate-700 cursor-pointer">
              Challenge is active for learners
            </label>
          </div>

          {/* Translations Tabs Section */}
          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Translations &amp; Prompts
              </span>

              {/* Language Switcher Tabs */}
              <div className="inline-flex p-1 bg-white border border-slate-200 rounded-xl shadow-2xs">
                <button
                  type="button"
                  onClick={() => setActiveLang('en')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    activeLang === 'en'
                      ? 'bg-[#B83806] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English (Default)*
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLang('yo')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    activeLang === 'yo'
                      ? 'bg-[#B83806] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Yorùbá {promptYo ? '✓' : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLang('pcm')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    activeLang === 'pcm'
                      ? 'bg-[#B83806] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pidgin {promptPcm ? '✓' : ''}
                </button>
              </div>
            </div>

            {/* English Content */}
            {activeLang === 'en' && (
              <div className="space-y-3 animate-fadeIn">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Question / Prompt (English)*
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={promptEn}
                    onChange={(e) => setPromptEn(e.target.value)}
                    placeholder="Enter the challenge prompt or question..."
                    className="w-full p-3 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#B83806] focus:ring-1 focus:ring-[#B83806]"
                  />
                </div>

                {type === 'multiple_choice' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        Options &amp; Correct Answer
                      </span>
                      {optionsEn.length < 6 && (
                        <button
                          type="button"
                          onClick={() => handleAddOption('en')}
                          className="text-[11px] font-bold text-[#B83806] hover:underline inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Option</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {optionsEn.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="correctAnswerEn"
                            checked={Boolean(correctAnswerEn && correctAnswerEn === opt)}
                            onChange={() => setCorrectAnswerEn(opt)}
                            title="Select as correct answer"
                            className="w-4 h-4 text-[#B83806] focus:ring-[#B83806] cursor-pointer"
                          />
                          <input
                            type="text"
                            required
                            value={opt}
                            onChange={(e) => handleOptionChange('en', idx, e.target.value)}
                            placeholder={`Option ${idx + 1}`}
                            className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#B83806]"
                          />
                          {optionsEn.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveOption('en', idx)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                              title="Remove option"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Select the radio button next to the correct answer.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Yoruba Content */}
            {activeLang === 'yo' && (
              <div className="space-y-3 animate-fadeIn">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Question / Prompt (Yorùbá - Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={promptYo}
                    onChange={(e) => setPromptYo(e.target.value)}
                    placeholder="Kọ ìbéèrè tàbí àkòrí ní Èdè Yorùbá..."
                    className="w-full p-3 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#B83806] focus:ring-1 focus:ring-[#B83806]"
                  />
                </div>

                {type === 'multiple_choice' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Options (Yorùbá)</span>
                      {optionsYo.length < 6 && (
                        <button
                          type="button"
                          onClick={() => handleAddOption('yo')}
                          className="text-[11px] font-bold text-[#B83806] hover:underline inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Option</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {optionsYo.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="correctAnswerYo"
                            checked={Boolean(correctAnswerYo && correctAnswerYo === opt)}
                            onChange={() => setCorrectAnswerYo(opt)}
                            className="w-4 h-4 text-[#B83806] focus:ring-[#B83806] cursor-pointer"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => handleOptionChange('yo', idx, e.target.value)}
                            placeholder={`Àṣàyàn ${idx + 1}`}
                            className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#B83806]"
                          />
                          {optionsYo.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveOption('yo', idx)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Pidgin Content */}
            {activeLang === 'pcm' && (
              <div className="space-y-3 animate-fadeIn">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Question / Prompt (Nigerian Pidgin - Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={promptPcm}
                    onChange={(e) => setPromptPcm(e.target.value)}
                    placeholder="Write di question for Nigerian Pidgin..."
                    className="w-full p-3 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#B83806] focus:ring-1 focus:ring-[#B83806]"
                  />
                </div>

                {type === 'multiple_choice' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Options (Pidgin)</span>
                      {optionsPcm.length < 6 && (
                        <button
                          type="button"
                          onClick={() => handleAddOption('pcm')}
                          className="text-[11px] font-bold text-[#B83806] hover:underline inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Option</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {optionsPcm.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="correctAnswerPcm"
                            checked={Boolean(correctAnswerPcm && correctAnswerPcm === opt)}
                            onChange={() => setCorrectAnswerPcm(opt)}
                            className="w-4 h-4 text-[#B83806] focus:ring-[#B83806] cursor-pointer"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => handleOptionChange('pcm', idx, e.target.value)}
                            placeholder={`Option ${idx + 1}`}
                            className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#B83806]"
                          />
                          {optionsPcm.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveOption('pcm', idx)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Buttons */}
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
              <span>Create Challenge</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
