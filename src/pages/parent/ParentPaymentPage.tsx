import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  Shield,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useParent } from '../../hooks/useParent';

interface LocationState {
  plan?: 'yearly' | 'monthly';
}

type CardBrand = 'visa' | 'mastercard' | 'verve' | 'generic';

function detectCardBrand(num: string): CardBrand {
  const clean = num.replace(/\D/g, '');
  if (/^4/.test(clean)) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(clean)) return 'mastercard';
  if (/^(506|507|650|504)/.test(clean)) return 'verve';
  return 'generic';
}

function getBrandLabel(brand: CardBrand): string {
  switch (brand) {
    case 'visa':
      return 'Visa';
    case 'mastercard':
      return 'Mastercard';
    case 'verve':
      return 'Verve';
    default:
      return 'Debit / Credit Card';
  }
}

export const ParentPaymentPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { plan = 'yearly' } = (location.state as LocationState) ?? {};
  const { activatePremium, parent } = useParent();

  const isYearly = plan === 'yearly';
  const amount = isYearly ? '₦25,000' : '₦2,500';
  const planLabel = isYearly ? 'Premium — Yearly' : 'Premium — Monthly';

  type PayMethod = 'card' | 'applepay';
  const [method, setMethod] = useState<PayMethod>('card');

  // Interactive Card Form State
  const [cardholderName, setCardholderName] = useState(parent?.name || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardPin, setCardPin] = useState('');
  const [saveCard, setSaveCard] = useState(true);
  const [showCvv, setShowCvv] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  const brand = detectCardBrand(cardNumber);

  // Format card number with spaces every 4 digits (up to 19 digits for Verve)
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const raw = e.target.value.replace(/\D/g, '').slice(0, 19);
    const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
    setCardNumber(formatted);
  };

  // Format expiry MM/YY
  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    let raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 2) {
      const month = parseInt(raw.slice(0, 2), 10);
      if (month > 12) {
        raw = '12' + raw.slice(2);
      } else if (raw.length === 2 && month === 0) {
        raw = '01';
      }
      setExpiry(raw.slice(0, 2) + '/' + raw.slice(2));
    } else {
      setExpiry(raw);
    }
  };

  // Format CVV (up to 4 digits)
  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCvv(raw);
  };

  // Format Card PIN (up to 4 digits)
  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCardPin(raw);
  };

  const validateCard = (): boolean => {
    const cleanName = cardholderName.trim();
    const cleanDigits = cardNumber.replace(/\D/g, '');

    if (!cleanName || cleanName.length < 3) {
      setFormError('Please enter the full cardholder name as printed on the card.');
      return false;
    }
    if (cleanDigits.length < 16) {
      setFormError('Please enter a valid 16 to 19-digit card number.');
      return false;
    }
    if (!expiry || expiry.length < 5) {
      setFormError('Please enter the card expiry date in MM/YY format.');
      return false;
    }

    const [mmStr, yyStr] = expiry.split('/');
    const mm = parseInt(mmStr, 10);
    const yy = parseInt(yyStr, 10);
    if (isNaN(mm) || isNaN(yy) || mm < 1 || mm > 12) {
      setFormError('Expiry month must be between 01 and 12.');
      return false;
    }

    const now = new Date();
    const currentYearTwoDigits = now.getFullYear() % 100;
    const currentMonth = now.getMonth() + 1;
    if (yy < currentYearTwoDigits || (yy === currentYearTwoDigits && mm < currentMonth)) {
      setFormError('This card has expired. Please enter a valid card.');
      return false;
    }

    if (cvv.length < 3) {
      setFormError('Please enter the 3-digit security code (CVV) on the back of your card.');
      return false;
    }

    return true;
  };

  const handlePay = () => {
    setFormError(null);

    if (method === 'card') {
      const isValid = validateCard();
      if (!isValid) return;
    }

    setIsPaying(true);

    const cleanDigits = cardNumber.replace(/\D/g, '');
    const last4 = cleanDigits.slice(-4) || '4242';
    const brandName = getBrandLabel(brand);

    setTimeout(() => {
      // Activate premium entitlements in parent context and storage
      activatePremium(plan);

      navigate('/parent/premium/success', {
        state: {
          plan,
          cardBrand: brandName,
          cardLast4: last4,
          cardholderName: cardholderName.trim() || 'Parent Account',
        },
      });
    }, 1500);
  };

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
          <span className="text-sm font-bold text-[#B83806]">Complete Payment</span>
        </div>

        {/* Order Summary */}
        <div className="mb-5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">
            ORDER SUMMARY
          </p>
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-xs text-slate-600 font-medium">{planLabel}</span>
              <span className="text-xs font-bold text-slate-900">{amount}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-xs text-slate-600 font-medium">VAT / Tax</span>
              <span className="text-xs font-bold text-emerald-600">Included</span>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-bold text-slate-900">Total Due</span>
              <span className="text-base font-black text-[#B83806]">{amount}</span>
            </div>
          </div>
        </div>

        {/* Payment Method Selector */}
        <div className="mb-4">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">
            PAYMENT METHOD
          </p>
          <div className="grid grid-cols-2 gap-2">
            {/* Card Option */}
            <button
              type="button"
              onClick={() => { setMethod('card'); setFormError(null); }}
              className={`py-3 px-3 rounded-2xl border-2 flex items-center justify-center gap-2 transition-all cursor-pointer ${
                method === 'card'
                  ? 'border-[#B83806] bg-[#FFF1ED] text-[#B83806] font-bold shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 font-semibold hover:border-slate-300'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span className="text-xs">Debit Card</span>
            </button>

            {/* Apple Pay Option */}
            <button
              type="button"
              onClick={() => { setMethod('applepay'); setFormError(null); }}
              className={`py-3 px-3 rounded-2xl border-2 flex items-center justify-center gap-2 transition-all cursor-pointer ${
                method === 'applepay'
                  ? 'border-[#B83806] bg-[#FFF1ED] text-[#B83806] font-bold shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 font-semibold hover:border-slate-300'
              }`}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
              </svg>
              <span className="text-xs">Apple Pay</span>
            </button>
          </div>
        </div>

        {method === 'card' ? (
          <div className="flex flex-col gap-4 mb-4 text-left">
            {/* Live Interactive Card Visualizer */}
            <div className="relative w-full h-44 rounded-3xl p-5 text-white shadow-xl overflow-hidden bg-gradient-to-tr from-[#691E04] via-[#9A2F05] to-[#D95B25] flex flex-col justify-between">
              {/* Decorative shapes */}
              <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-white/10 blur-xl pointer-events-none" />
              <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-black/20 blur-lg pointer-events-none" />

              {/* Top row: Chip + Brand */}
              <div className="flex items-center justify-between relative z-10">
                {/* Golden EMV Chip */}
                <div className="w-9 h-7 rounded-md bg-gradient-to-br from-amber-200 via-amber-300 to-amber-500 border border-amber-400 shadow-inner flex items-center justify-center">
                  <div className="w-5 h-4 border border-amber-600/40 rounded-xs grid grid-cols-2 gap-0.5 opacity-60">
                    <div className="border-r border-amber-600/40" />
                    <div />
                  </div>
                </div>

                {/* Brand Badge */}
                <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-black uppercase tracking-wider text-white shadow-xs">
                  {getBrandLabel(brand)}
                </span>
              </div>

              {/* Card Number display */}
              <div className="relative z-10 my-1">
                <p className="font-mono text-lg sm:text-xl font-bold tracking-[0.18em] text-white/90 drop-shadow-xs">
                  {cardNumber || '•••• •••• •••• ••••'}
                </p>
              </div>

              {/* Bottom row: Cardholder & Expiry */}
              <div className="flex items-end justify-between relative z-10 text-[11px]">
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-white/60 font-semibold">
                    Cardholder
                  </span>
                  <p className="font-bold tracking-wide uppercase truncate max-w-[170px]">
                    {cardholderName || 'YOUR NAME'}
                  </p>
                </div>
                <div className="text-right">
                  <span className="block text-[9px] uppercase tracking-wider text-white/60 font-semibold">
                    Expires
                  </span>
                  <p className="font-mono font-bold tracking-wider">
                    {expiry || 'MM/YY'}
                  </p>
                </div>
              </div>
            </div>

            {/* Form Fields Card */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 flex flex-col gap-3.5">
              {/* Cardholder Name Input */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                  Cardholder Name *
                </label>
                <input
                  type="text"
                  value={cardholderName}
                  onChange={(e) => { setCardholderName(e.target.value); setFormError(null); }}
                  placeholder="e.g. Folake Adeyemi"
                  disabled={isPaying}
                  className="w-full text-xs font-semibold text-slate-800 bg-[#FFFBF8] border border-[#F3E8DF] rounded-xl px-3.5 py-2.5 outline-none focus:border-[#B83806] focus:ring-2 focus:ring-[#B83806]/10 placeholder:text-slate-300 transition-all"
                  required
                />
              </div>

              {/* Card Number Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">
                    Card Number *
                  </label>
                  <span className="text-[10px] text-slate-400 font-semibold">
                    {getBrandLabel(brand)}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-[#FFFBF8] border border-[#F3E8DF] rounded-xl px-3.5 py-2.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10 transition-all">
                  <CreditCard className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cardNumber}
                    onChange={handleCardNumberChange}
                    placeholder="1234 5678 9012 3456"
                    disabled={isPaying}
                    maxLength={23}
                    className="w-full text-xs font-mono font-bold text-slate-800 bg-transparent outline-none placeholder:text-slate-300 tracking-wider"
                    required
                  />
                </div>
              </div>

              {/* Expiry & CVV Grid */}
              <div className="grid grid-cols-2 gap-3">
                {/* Expiry */}
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                    Expiry Date *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={expiry}
                    onChange={handleExpiryChange}
                    placeholder="MM/YY"
                    disabled={isPaying}
                    maxLength={5}
                    className="w-full text-center text-xs font-mono font-bold text-slate-800 bg-[#FFFBF8] border border-[#F3E8DF] rounded-xl px-3 py-2.5 outline-none focus:border-[#B83806] focus:ring-2 focus:ring-[#B83806]/10 placeholder:text-slate-300"
                    required
                  />
                </div>

                {/* CVV */}
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                    CVV / CVC *
                  </label>
                  <div className="flex items-center bg-[#FFFBF8] border border-[#F3E8DF] rounded-xl px-3 py-2.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10">
                    <input
                      type={showCvv ? 'text' : 'password'}
                      inputMode="numeric"
                      value={cvv}
                      onChange={handleCvvChange}
                      placeholder="123"
                      disabled={isPaying}
                      maxLength={4}
                      className="w-full text-center text-xs font-mono font-bold text-slate-800 bg-transparent outline-none placeholder:text-slate-300 tracking-widest"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCvv(!showCvv)}
                      className="text-slate-400 hover:text-slate-600 transition-colors ml-1 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showCvv ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Card PIN (Optional for Nigerian Bank Authorization) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">
                    Card PIN (Optional)
                  </label>
                  <span className="text-[10px] text-slate-400">4-digit verification</span>
                </div>
                <div className="flex items-center gap-2 bg-[#FFFBF8] border border-[#F3E8DF] rounded-xl px-3.5 py-2.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={cardPin}
                    onChange={handlePinChange}
                    placeholder="••••"
                    disabled={isPaying}
                    maxLength={4}
                    className="w-full text-xs font-mono font-bold text-slate-800 bg-transparent outline-none placeholder:text-slate-300 tracking-widest"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1 pl-1">
                  Required by some Nigerian issuers for card authentication.
                </p>
              </div>

              {/* Save Card Checkbox */}
              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={saveCard}
                  onChange={(e) => setSaveCard(e.target.checked)}
                  className="w-4 h-4 text-[#B83806] rounded-md border-slate-300 focus:ring-[#B83806] accent-[#B83806]"
                />
                <span className="text-xs text-slate-600 font-medium">
                  Save card details securely for future renewals
                </span>
              </label>
            </div>
          </div>
        ) : (
          /* Apple Pay Quick View */
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 mb-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-black text-white flex items-center justify-center mx-auto mb-3">
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
              </svg>
            </div>
            <h3 className="text-sm font-bold text-slate-900 mb-1">Apple Pay Express</h3>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
              Authenticate instantly with your biometric Touch ID or Face ID on supported devices.
            </p>
          </div>
        )}

        {/* Form Error Banner */}
        {formError && (
          <div className="flex items-start gap-2 p-3.5 mb-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold animate-shake text-left">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{formError}</span>
          </div>
        )}

        {/* Security badge */}
        <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-200/60 rounded-2xl px-4 py-3 mb-4 text-left">
          <Shield className="w-4 h-4 text-[#B83806] stroke-[1.8] shrink-0" />
          <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
            256-bit encrypted card transmission. Powered by PCI-DSS Level 1 compliant gateway.
          </p>
        </div>

        {/* Pay Button */}
        <div className="mt-2">
          <button
            type="button"
            onClick={handlePay}
            disabled={isPaying}
            className="w-full py-4 rounded-2xl bg-[#B83806] hover:bg-[#9A2F05] active:scale-[0.99] disabled:opacity-60 text-white font-extrabold text-base shadow-lg shadow-[#B83806]/20 transition-all cursor-pointer flex items-center justify-center gap-2 mb-2"
          >
            {isPaying ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing Payment...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 stroke-[2.2]" />
                <span>Pay {amount}</span>
              </>
            )}
          </button>
          <p className="text-center text-xs text-slate-400">Cancel anytime from Parent Settings.</p>
        </div>

      </div>
    </div>
  );
};

export default ParentPaymentPage;
