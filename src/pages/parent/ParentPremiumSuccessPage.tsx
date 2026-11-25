import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Crown, Check, CreditCard, ArrowRight } from 'lucide-react';
import { useParent } from '../../hooks/useParent';

interface LocationState {
  plan?: 'yearly' | 'monthly';
  cardBrand?: string;
  cardLast4?: string;
  cardholderName?: string;
}

export const ParentPremiumSuccessPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { selectedChild } = useParent();

  const {
    plan = 'yearly',
    cardBrand = 'Card',
    cardLast4,
    cardholderName,
  } = (location.state as LocationState) ?? {};

  const isYearly = plan === 'yearly';
  const childName = selectedChild?.name || 'your family';

  // Compute renews-on date (1 year or 1 month from today)
  const renewsOn = new Date();
  if (isYearly) renewsOn.setFullYear(renewsOn.getFullYear() + 1);
  else renewsOn.setMonth(renewsOn.getMonth() + 1);
  const renewsLabel = renewsOn.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const handleGoToDashboard = () => {
    navigate('/parent', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#FFF8F6] flex flex-col font-sans select-none">
      <div className="flex-1 flex flex-col items-center justify-center max-w-sm w-full mx-auto px-5 py-8">

        {/* Success icon with Crown Badge */}
        <div className="relative mb-6">
          <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-200">
              <Check className="w-8 h-8 text-white stroke-[3]" />
            </div>
          </div>
          {/* Crown badge */}
          <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-amber-400 flex items-center justify-center shadow-md">
            <Crown className="w-4 h-4 text-white stroke-[2]" />
          </div>
        </div>

        {/* Title & Subtitle */}
        <h1 className="text-2xl font-black text-slate-900 mb-2 text-center">
          Welcome to Premium!
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-medium text-center max-w-xs mb-8 leading-relaxed">
          Your payment was processed successfully. Premium multi-child features and personalized Focus Areas are now active for <span className="font-bold text-[#B83806]">{childName}</span>.
        </p>

        {/* Receipt / Plan Summary Card */}
        <div className="w-full bg-white rounded-3xl border border-slate-100 shadow-sm p-5 mb-8 text-left">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Subscription</span>
            <span className="text-xs font-black text-slate-900">
              {isYearly ? 'Premium Yearly' : 'Premium Monthly'}
            </span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Amount Billed</span>
            <span className="text-xs font-black text-[#B83806]">
              {isYearly ? '₦25,000' : '₦2,500'}
            </span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Payment Method</span>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <CreditCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{cardLast4 ? `${cardBrand} •••• ${cardLast4}` : cardBrand}</span>
            </div>
          </div>
          {cardholderName && (
            <div className="flex items-center justify-between py-3 border-b border-slate-100">
              <span className="text-xs text-slate-500 font-medium">Cardholder</span>
              <span className="text-xs font-bold text-slate-800 uppercase">{cardholderName}</span>
            </div>
          )}
          <div className="flex items-center justify-between pt-3">
            <span className="text-xs text-slate-500 font-medium">Next Renewal</span>
            <span className="text-xs font-bold text-slate-900">{renewsLabel}</span>
          </div>
        </div>

        {/* Next Step Actions */}
        <div className="w-full flex flex-col gap-3">
          <button
            type="button"
            onClick={handleGoToDashboard}
            className="w-full py-4 rounded-2xl bg-[#B83806] hover:bg-[#9A2F05] active:scale-[0.99] text-white font-extrabold text-base shadow-lg shadow-[#B83806]/20 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Go to Parent Portal</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};

export default ParentPremiumSuccessPage;
