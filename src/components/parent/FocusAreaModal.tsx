import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ChevronRight, Crown, Target, Info } from 'lucide-react';
import { useParent } from '../../hooks/useParent';

export interface FocusSkill {
  name: string;
  emoji: string;
  pct: number;
  badge: string | null;
  barColor: string;
  category: string;
}

export const FOCUS_SKILLS: FocusSkill[] = [
  { name: 'Basic Finance', emoji: '🧮', pct: 40, badge: 'Needs Practice', barColor: 'bg-blue-500', category: 'Finance' },
  { name: 'Speaking & Comms', emoji: '🗣️', pct: 65, badge: null, barColor: 'bg-emerald-500', category: 'Speaking' },
  { name: 'Math & Logic', emoji: '🧠', pct: 80, badge: 'Strong', barColor: 'bg-[#B83806]', category: 'Math' },
  { name: 'Emotional Intelligence', emoji: '❤️', pct: 70, badge: 'Good', barColor: 'bg-rose-500', category: 'Wellbeing' },
  { name: 'Critical Thinking', emoji: '🔍', pct: 55, badge: 'Developing', barColor: 'bg-amber-500', category: 'Problem Solving' },
];

type Step = 'select' | 'confirm';

interface FocusAreaModalProps {
  childName: string;
  currentFocus: string | null;
  onClose: () => void;
  onConfirm: (skill: FocusSkill) => void;
}

export const FocusAreaModal: React.FC<FocusAreaModalProps> = ({
  childName,
  currentFocus,
  onClose,
  onConfirm,
}) => {
  const navigate = useNavigate();
  const { entitlements } = useParent();
  const defaultSkill = FOCUS_SKILLS.find((s) => s.name === currentFocus) ?? FOCUS_SKILLS[0];
  const [selected, setSelected] = useState<FocusSkill>(defaultSkill);
  const [step, setStep] = useState<Step>('select');

  // Freemium restriction: Focus areas are a Premium-only feature
  if (!entitlements.canSetFocusAreas) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
        <div
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden text-left"
          role="dialog"
          aria-modal="true"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#fff7ed] to-[#ffedd5] px-6 py-5 border-b border-[#fed7aa]/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
                <Crown className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Premium Focus Areas
                </h2>
                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                  Premium Feature
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-white/80 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 flex flex-col gap-5 text-center">
            <div className="w-16 h-16 rounded-full bg-amber-50 text-[#B83806] flex items-center justify-center mx-auto shadow-sm">
              <Target className="w-8 h-8 stroke-[1.8]" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-2">
                Personalized Learning Focus
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xs mx-auto">
                Help each child grow in the areas that matter most. Upgrade to Premium to set personalized focus areas.
              </p>
            </div>

            <div className="bg-[#FAF8F5] rounded-2xl p-4 border border-[#F3E8DF] text-left text-xs space-y-2 text-slate-700">
              <div className="flex items-center gap-2 font-bold text-slate-900 mb-1">
                <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Why Set Focus Areas?</span>
              </div>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B83806]" />
                <span>Tailored challenges adapted to {childName}&apos;s strengths and growth needs</span>
              </p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B83806]" />
                <span>Boost weekly milestone progression in priority life skills</span>
              </p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B83806]" />
                <span>Independent focus area settings for each child linked to your account</span>
              </p>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Return to Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/parent/premium');
                }}
                className="flex-1 py-3.5 px-4 rounded-xl bg-[#B83806] hover:bg-[#9A2F05] text-white font-extrabold text-sm shadow-md shadow-[#B83806]/20 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Crown className="w-4 h-4" />
                <span>Upgrade to Premium</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'confirm') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
        <div className="absolute inset-0 bg-black/50" onClick={() => setStep('select')} />
        <div className="relative bg-[#FFF8F6] rounded-3xl p-6 max-w-sm w-full shadow-xl">
          {/* Skill icon */}
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center text-3xl shadow-sm">
              {selected.emoji}
            </div>
          </div>

          <h2 className="text-lg font-extrabold text-slate-900 text-center mb-2">
            Make {selected.name} a focus?
          </h2>
          <p className="text-sm text-slate-500 text-center leading-relaxed mb-4">
            We&apos;ll prioritise {selected.category} challenges in <span className="font-bold text-slate-800">{childName}</span>&apos;s recommendations.
          </p>

          {/* Progress bar */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-4 py-3.5 mb-4">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-700">Current progress</span>
              <span className="text-xs font-black text-blue-500">{selected.pct}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full ${selected.barColor} rounded-full`}
                style={{ width: `${selected.pct}%` }}
              />
            </div>
          </div>

          {/* Transparent API Notice */}
          <div className="flex items-start gap-2 p-3 bg-amber-50/80 rounded-xl border border-amber-200/60 mb-5 text-[11px] text-amber-800 text-left">
            <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <span>Focus area is saved locally per child. Cloud synchronization will activate once backend focus-area endpoints are live.</span>
          </div>

          <button
            type="button"
            onClick={() => onConfirm(selected)}
            className="w-full py-4 rounded-2xl bg-[#B83806] text-white font-extrabold text-sm hover:bg-[#9A2F05] active:scale-[0.99] transition-all cursor-pointer mb-3"
          >
            Set as Focus Area for {childName}
          </button>
          <button
            type="button"
            onClick={() => setStep('select')}
            className="w-full py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 transition-all cursor-pointer"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  // step === 'select' — bottom sheet
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-[#FFF8F6] rounded-t-3xl pt-3 pb-8 max-w-sm w-full mx-auto shadow-2xl">
        {/* Drag handle */}
        <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-5" />

        {/* Header */}
        <div className="flex items-start justify-between px-5 mb-1">
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <h2 className="text-lg font-extrabold text-slate-900">Select Focus Area</h2>
              <span className="px-2 py-0.5 rounded-full bg-[#FFF1ED] text-[#B83806] text-[10px] font-black uppercase">
                {childName}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Choose a skill you want {childName} to prioritise.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors cursor-pointer shrink-0 mt-0.5"
            aria-label="Close"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Skill list */}
        <div className="flex flex-col gap-3 px-5 mt-4 mb-5">
          {FOCUS_SKILLS.map((skill) => {
            const isSelected = selected.name === skill.name;
            return (
              <button
                key={skill.name}
                type="button"
                onClick={() => setSelected(skill)}
                className={`w-full text-left rounded-2xl border-2 p-4 flex items-center gap-4 transition-all cursor-pointer ${
                  isSelected ? 'border-[#B83806] bg-white shadow-sm' : 'border-slate-100 bg-white'
                }`}
              >
                {/* Emoji icon */}
                <div className="w-11 h-11 rounded-2xl bg-amber-50 flex items-center justify-center text-2xl shrink-0">
                  {skill.emoji}
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900">{skill.name}</p>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    Current: {skill.pct}%{skill.badge ? ` • ${skill.badge}` : ''}
                  </p>
                </div>

                {/* Radio */}
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                  isSelected ? 'border-[#B83806] bg-[#B83806]' : 'border-slate-200'
                }`}>
                  {isSelected && (
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Buttons */}
        <div className="px-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setStep('confirm')}
            className="w-full py-4 rounded-2xl bg-[#B83806] text-white font-extrabold text-sm hover:bg-[#9A2F05] active:scale-[0.99] transition-all cursor-pointer shadow-lg shadow-[#B83806]/20"
          >
            Continue
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 text-slate-500 font-semibold text-sm hover:text-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export { ChevronRight };
