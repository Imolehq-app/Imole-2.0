import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { ParentProfileService } from '../../services/parentProfileService';
import { useParent } from '../../hooks/useParent';
import { useLanguage } from '../../hooks/useLanguage';

export const ParentLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useParent();
  const { t } = useLanguage();

  const stateData = location.state as {
    email?: string;
    message?: string;
    verified?: boolean;
  } | null;

  const [email, setEmail] = useState(stateData?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(
    stateData?.message || (stateData?.verified ? 'Email verified! Please sign in.' : null)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUnverifiedEmail(null);
    setSuccessNotice(null);

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await login({
        email: trimmedEmail,
        password,
      });

      if (res.success && res.token) {
        const existing = ParentProfileService.getProfile();
        ParentProfileService.saveProfile({
          parentName: res.parent?.name || existing?.parentName || 'Parent',
          email: trimmedEmail,
          preferredLanguage: existing?.preferredLanguage || 'en',
          isEmailVerified: true,
        });
        ParentProfileService.unlockSession();

        navigate('/parent', { replace: true });
      } else {
        const errorMsg = res.message || 'Login failed. Please check your credentials.';
        setError(errorMsg);

        // Check if error is due to unverified email (403 forbidden or message mentioning verification)
        if (
          errorMsg.toLowerCase().includes('verif') ||
          errorMsg.toLowerCase().includes('not verified')
        ) {
          setUnverifiedEmail(trimmedEmail);
        }
      }
    } catch (err: unknown) {
      const message = (err as Error)?.message || 'An error occurred during login.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F6] flex flex-col font-sans select-none">
      <div className="flex-1 flex flex-col max-w-sm w-full mx-auto px-5 py-6">

        {/* Back arrow */}
        <button
          type="button"
          onClick={() => navigate('/parent/auth')}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer self-start mb-8"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        {/* Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="text-5xl mb-4">☀️</div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-1">
            Welcome Back!
          </h1>
          <p className="text-sm text-slate-500 font-medium max-w-xs leading-relaxed">
            Log in to monitor your child&apos;s daily learning progress.
          </p>
        </div>

        {/* Success Notice if coming from email verification */}
        {successNotice && (
          <div className="flex items-center gap-2 p-3.5 mb-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successNotice}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="bg-white rounded-3xl px-5 py-6 border border-slate-100 shadow-sm flex flex-col gap-4 text-left">

            {/* Email */}
            <div>
              <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-2">
                {t.parentFlow.emailAddress}
              </label>
              <div className="flex items-center gap-3 bg-[#FFFBF8] border border-[#F3E8DF] rounded-2xl px-4 py-3.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10 transition-all">
                <Mail className="w-4 h-4 text-slate-400 stroke-[1.8] shrink-0" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); setUnverifiedEmail(null); }}
                  placeholder="parent@example.com"
                  autoComplete="email"
                  disabled={isSubmitting}
                  className="w-full text-sm text-slate-800 bg-transparent outline-none placeholder:text-slate-300 disabled:opacity-60"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">
                  {t.parentFlow.password}
                </label>
                <Link
                  to="/parent/forgot-pin"
                  className="text-[11px] font-bold text-[#B83806] hover:underline"
                >
                  {t.parentFlow.forgot}
                </Link>
              </div>
              <div className="flex items-center gap-3 bg-[#FFFBF8] border border-[#F3E8DF] rounded-2xl px-4 py-3.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10 transition-all">
                <Lock className="w-4 h-4 text-slate-400 stroke-[1.8] shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(null); }}
                  placeholder="Your password"
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  className="w-full text-sm text-slate-800 bg-transparent outline-none placeholder:text-slate-300 disabled:opacity-60"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword
                    ? <EyeOff className="w-4 h-4 stroke-[1.8]" />
                    : <Eye className="w-4 h-4 stroke-[1.8]" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex flex-col gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
                {unverifiedEmail && (
                  <button
                    type="button"
                    onClick={() => navigate('/parent/verify-email', { state: { email: unverifiedEmail } })}
                    className="self-start mt-1 px-3 py-1.5 rounded-lg bg-[#B83806] text-white text-[11px] font-bold hover:bg-[#9A2F05] transition-colors cursor-pointer"
                  >
                    Verify Email Now →
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 rounded-2xl bg-[#B83806] hover:bg-[#9A2F05] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white font-extrabold text-base shadow-lg shadow-[#B83806]/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{t.parentFlow.signingIn}</span>
              </>
            ) : (
              <span>{t.parentFlow.logIn}</span>
            )}
          </button>

          <p className="text-center text-sm text-slate-500">
            {t.parentFlow.noAccount}{' '}
            <Link to="/parent/register" className="font-bold text-[#B83806] hover:underline">
              {t.parentFlow.registerHere}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default ParentLoginPage;
