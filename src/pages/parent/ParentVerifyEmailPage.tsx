import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Mail, Pencil, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { ParentProfileService } from '../../services/parentProfileService';
import { useParent } from '../../hooks/useParent';

export const ParentVerifyEmailPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyEmail, resendOtp } = useParent();

  const passedEmail =
    (location.state as { email?: string })?.email ||
    ParentProfileService.getProfile()?.email ||
    '';

  const [email] = useState<string>(passedEmail);
  const [digits, setDigits] = useState<string[]>(['', '', '', '']);
  const [timer, setTimer] = useState<number>(60);
  const [canResend, setCanResend] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const isResetFlow = Boolean((location.state as { isResetFlow?: boolean })?.isResetFlow);

  // Focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Countdown timer
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  const handleChange = (index: number, value: string) => {
    setError('');
    setSuccessMsg('');
    const char = value.slice(-1);
    if (char && !/^\d$/.test(char)) return;

    const newDigits = [...digits];
    newDigits[index] = char;
    setDigits(newDigits);

    if (char && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        setDigits(newDigits);
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (pasted) {
      const newDigits = [...digits];
      for (let i = 0; i < 4; i++) {
        newDigits[i] = pasted[i] || '';
      }
      setDigits(newDigits);
      const nextIndex = Math.min(pasted.length, 3);
      inputRefs.current[nextIndex]?.focus();
    }
  };

  const handleResend = async () => {
    if (!canResend || isResending) return;
    if (!email) {
      setError('No email address provided to resend code.');
      return;
    }

    setIsResending(true);
    setError('');
    setSuccessMsg('');

    try {
      const res = await resendOtp({ email });
      if (res.success) {
        setTimer(60);
        setCanResend(false);
        setSuccessMsg(res.message || 'A fresh 4-digit code has been sent to your email.');
      } else {
        setError(res.message || 'Failed to resend code. Please try again.');
      }
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to resend code.');
    } finally {
      setIsResending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join('');

    if (code.length < 4) {
      setError('Please enter all 4 digits of the confirmation code.');
      return;
    }

    if (!email) {
      setError('Missing email address. Please register or log in first.');
      return;
    }

    setIsVerifying(true);
    setError('');
    setSuccessMsg('');

    try {
      const res = await verifyEmail({ email, otp: code });
      if (res.success) {
        ParentProfileService.setEmailVerified(true);
        setSuccessMsg('Email verified successfully!');

        setTimeout(() => {
          if (isResetFlow) {
            navigate('/parent/set-pin', { state: { isResetFlow } });
          } else {
            navigate('/parent/login', {
              state: {
                verified: true,
                email,
                message: 'Email successfully verified! Please log in to your account.',
              },
              replace: true,
            });
          }
        }, 1200);
      } else {
        setError(res.message || 'Invalid or expired confirmation code. Please check and try again.');
      }
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const formattedTimer = `00:${timer < 10 ? `0${timer}` : timer}`;

  return (
    <div className="min-h-screen bg-[#FFF8F6] flex flex-col font-sans select-none">
      <div className="flex-1 flex flex-col max-w-sm w-full mx-auto px-5 py-6">

        {/* Top Bar */}
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={() => navigate(isResetFlow ? '/parent/forgot-pin' : '/parent/register')}
            className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          {/* Step Pill */}
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1ED] border border-[#FBCBB7] text-[#B83806] text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-[#B83806]" />
            <span>{isResetFlow ? 'Security Verification' : 'Step 2 of 2'}</span>
          </div>

          <div className="w-10" />
        </div>

        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-[20px] bg-[#FFF1ED] flex items-center justify-center mb-4">
            <Mail className="w-8 h-8 text-[#B83806] stroke-[1.8]" />
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-2">
            Verify Your Email
          </h1>

          <p className="text-sm text-slate-500 font-medium mb-3">
            We sent a 4-digit confirmation code to
          </p>

          {/* Email chip with edit icon */}
          <button
            type="button"
            onClick={() => navigate('/parent/register')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF1ED] border border-[#FBCBB7] text-sm font-semibold text-slate-800 hover:bg-[#FFE4D9] transition-colors cursor-pointer max-w-full truncate"
          >
            <span className="truncate">{email || 'your email'}</span>
            <Pencil className="w-3.5 h-3.5 text-[#B83806] stroke-[2] shrink-0" />
          </button>
        </div>

        {/* Passcode Card */}
        <form onSubmit={handleVerify} className="flex flex-col gap-4 flex-1">
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col items-center gap-4 text-center">

            <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">
              Enter 4-Digit Passcode
            </label>

            {/* 4 input boxes */}
            <div className="flex items-center justify-center gap-3 w-full">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { inputRefs.current[index] = el; }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  disabled={isVerifying}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  className={`w-13 h-14 rounded-2xl text-center text-2xl font-black transition-all outline-none border ${
                    digit
                      ? 'bg-[#FFFBF8] border-[#B83806] text-slate-900 shadow-sm'
                      : 'bg-[#FFFBF8] border-slate-200 text-slate-400'
                  } focus:border-2 focus:border-[#B83806] focus:bg-white disabled:opacity-60`}
                />
              ))}
            </div>

            {/* Resend row */}
            <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500">
              <span>Didn&apos;t receive code?</span>
              {canResend ? (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={isResending || isVerifying}
                  className="font-bold text-[#B83806] hover:underline cursor-pointer disabled:opacity-60 inline-flex items-center gap-1"
                >
                  {isResending ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <span>Resend Code</span>
                  )}
                </button>
              ) : (
                <span>
                  Resend in{' '}
                  <span className="font-bold text-[#B83806]">{formattedTimer}</span>
                </span>
              )}
            </div>

            {/* Success message */}
            {successMsg && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Error message */}
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* CTA Button */}
          <div className="pt-2 pb-2">
            <button
              type="submit"
              disabled={isVerifying || digits.join('').length < 4}
              className="w-full py-4 rounded-2xl bg-[#B83806] hover:bg-[#9A2F05] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-base shadow-lg shadow-[#B83806]/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Verify &amp; Continue</span>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

export default ParentVerifyEmailPage;
