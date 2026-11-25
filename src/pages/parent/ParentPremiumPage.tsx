import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Crown, Users, Target, ShieldCheck, Zap } from 'lucide-react';
import { useParent } from '../../hooks/useParent';

type Plan = 'yearly' | 'monthly';

const PREMIUM_HIGHLIGHTS = [
  {
    icon: <Users className="w-4 h-4 text-amber-500" />,
    title: 'Link Multiple Children',
    desc: 'Manage and monitor all your learners in one single parent portal.',
  },
  {
    icon: <Target className="w-4 h-4 text-[#B83806]" />,
    title: 'Personalized Focus Areas',
    desc: 'Select specific competencies for each child to guide challenge recommendations.',
  },
  {
    icon: <Zap className="w-4 h-4 text-blue-500" />,
    title: 'Expanded Progress & Mastery',
    desc: 'Deeper analytical breakdowns across all core life skills and developmental benchmarks.',
  },
  {
    icon: <ShieldCheck className="w-4 h-4 text-emerald-500" />,
    title: 'Grace Period Guarantee',
    desc: 'Cancel anytime with full Premium access retained through your paid period.',
  },
];

const COMPARISON = [
  {
    feature: 'Child Accounts Linked',
    free: '1 child maximum',
    premium: 'Multiple children (up to 10)',
  },
  {
    feature: 'Personalized Focus Areas',
    free: 'Standard challenges only',
    premium: 'Individual focus for each child',
  },
  {
    feature: 'Progress Monitoring',
    free: 'Standard milestones',
    premium: 'Expanded competency insights',
  },
  {
    feature: 'Parent Dashboard',
    free: 'Single-child dashboard',
    premium: 'Unified multi-child portal',
  },
];

export const ParentPremiumPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedChild } = useParent();
  const [selectedPlan, setSelectedPlan] = useState<Plan>('yearly');

  const childName = selectedChild?.name || 'your family';

  return (
    <div className="min-h-screen bg-[#FFF8F6] flex flex-col font-sans select-none">
      <div className="flex-1 flex flex-col max-w-sm w-full mx-auto px-5 py-6 overflow-y-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.2]" />
          </button>
          <span className="text-sm font-bold text-[#B83806]">Upgrade Plan</span>
        </div>

        {/* Icon + Title */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-18 h-18 rounded-3xl bg-gradient-to-br from-amber-400 to-[#B83806] flex items-center justify-center mb-4 shadow-lg shadow-[#B83806]/20">
            <Crown className="w-9 h-9 text-white stroke-[2]" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 mb-1">IMÖLE Premium</h1>
          <p className="text-sm text-slate-500 font-medium">Empower {childName} with personalized life-skill learning</p>
        </div>

        {/* Plan Cards */}
        <div className="flex flex-col gap-3 mb-6">

          {/* Yearly */}
          <button
            type="button"
            onClick={() => setSelectedPlan('yearly')}
            className={`relative w-full text-left rounded-3xl border-2 p-5 transition-all cursor-pointer ${
              selectedPlan === 'yearly'
                ? 'border-[#B83806] bg-white shadow-md shadow-[#B83806]/10'
                : 'border-slate-100 bg-white hover:border-slate-200'
            }`}
          >
            {/* SAVE badge */}
            <span className="absolute -top-3 right-5 bg-amber-400 text-white text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide shadow-xs">
              SAVE 17%
            </span>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900 mb-1.5">Annual Family Plan</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-[#B83806]">₦25,000</span>
                  <span className="text-xs text-slate-500 font-medium">/year</span>
                </div>
                <p className="text-xs text-slate-400 font-medium mt-1">₦2,083/month • billed annually</p>
              </div>
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                selectedPlan === 'yearly' ? 'border-[#B83806] bg-[#B83806]' : 'border-slate-200'
              }`}>
                {selectedPlan === 'yearly' && (
                  <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
            </div>
          </button>

          {/* Monthly */}
          <button
            type="button"
            onClick={() => setSelectedPlan('monthly')}
            className={`w-full text-left rounded-3xl border-2 p-5 transition-all cursor-pointer ${
              selectedPlan === 'monthly'
                ? 'border-[#B83806] bg-white shadow-md shadow-[#B83806]/10'
                : 'border-slate-100 bg-white hover:border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900 mb-1.5">Monthly Family Plan</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-slate-900">₦2,500</span>
                  <span className="text-xs text-slate-500 font-medium">/month</span>
                </div>
                <p className="text-xs text-slate-400 font-medium mt-1">Billed monthly • cancel anytime</p>
              </div>
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                selectedPlan === 'monthly' ? 'border-[#B83806] bg-[#B83806]' : 'border-slate-200'
              }`}>
                {selectedPlan === 'monthly' && (
                  <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
            </div>
          </button>
        </div>

        {/* Highlights List */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 mb-5 text-left">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3.5">
            PREMIUM BENEFITS
          </p>
          <div className="flex flex-col gap-3.5">
            {PREMIUM_HIGHLIGHTS.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#FFF1ED] flex items-center justify-center shrink-0 mt-0.5">
                  {item.icon}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">{item.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Freemium vs Premium Comparison Table */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 mb-6 text-left">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
            PLAN COMPARISON
          </p>
          <div className="divide-y divide-slate-100">
            {COMPARISON.map((row, idx) => (
              <div key={idx} className="py-2.5 text-xs">
                <p className="font-bold text-slate-900 mb-1">{row.feature}</p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-slate-50 rounded-lg p-2 text-slate-600">
                    <span className="font-bold text-slate-400 block text-[9px] uppercase">FREE</span>
                    <span>{row.free}</span>
                  </div>
                  <div className="bg-[#FFF1ED] rounded-lg p-2 text-[#8A2908] font-semibold">
                    <span className="font-bold text-[#B83806] block text-[9px] uppercase">PREMIUM</span>
                    <span>{row.premium}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Button */}
        <button
          type="button"
          onClick={() => navigate('/parent/premium/payment', { state: { plan: selectedPlan } })}
          className="w-full py-4 rounded-2xl bg-[#B83806] hover:bg-[#9A2F05] active:scale-[0.99] text-white font-extrabold text-base shadow-lg shadow-[#B83806]/20 transition-all cursor-pointer mb-3 flex items-center justify-center gap-2"
        >
          <Crown className="w-5 h-5 text-amber-300" />
          <span>Continue with {selectedPlan === 'yearly' ? 'Annual Plan' : 'Monthly Plan'}</span>
        </button>

        <p className="text-center text-xs text-slate-400 pb-2">
          Secure payment with Flutterwave. Cancel anytime in settings.
        </p>
      </div>
    </div>
  );
};

export default ParentPremiumPage;
