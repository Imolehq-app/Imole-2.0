import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, AlertCircle, Clock, Loader2, ArrowLeft } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAdmin();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    return (location.state as any)?.error || null;
  });
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already authenticated, redirect to /admin
  React.useEffect(() => {
    if (isAuthenticated) {
      const destination = (location.state as any)?.from?.pathname || '/admin';
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, navigate, location.state]);

  const validate = (): string | null => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return 'Please enter your administrator email address.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (!password) {
      return 'Please enter your password.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setIsRateLimited(false);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await login({
        email: email.trim().toLowerCase(),
        password,
      });

      if (res.success) {
        const destination = (location.state as any)?.from?.pathname || '/admin';
        navigate(destination, { replace: true });
      } else {
        const msg = res.message || 'Invalid administrator credentials. Please try again.';
        setError(msg);
        if (msg.toLowerCase().includes('too many') || msg.toLowerCase().includes('15 minutes') || msg.toLowerCase().includes('wait')) {
          setIsRateLimited(true);
        }
      }
    } catch (err) {
      const msg = (err as Error)?.message || 'An unexpected error occurred during login. Please try again.';
      setError(msg);
      if (msg.includes('429') || msg.toLowerCase().includes('too many')) {
        setIsRateLimited(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row font-sans select-none bg-white">
      {/* Left Column — Branding & Illustration */}
      <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-[#FFF9F6] via-[#FFF3EE] to-[#FFEFEA] flex-col items-center justify-between p-12 lg:p-16 border-r border-[#F4E9E2] relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#B83806]/5 rounded-full blur-3xl pointer-events-none" />

        {/* Top: Logo & Title */}
        <div className="flex flex-col items-center text-center relative z-10 pt-4">
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-tr from-[#EA580C] via-[#F59E0B] to-[#F97316] p-0.5 shadow-lg shadow-orange-500/20 flex items-center justify-center mb-4">
            <div className="w-full h-full rounded-full bg-gradient-to-br from-[#FB923C] via-[#EA580C] to-[#C2410C] flex items-center justify-center relative overflow-hidden">
              <svg viewBox="0 0 48 48" className="w-11 h-11 text-white fill-current" xmlns="http://www.w3.org/2000/svg">
                <circle cx="24" cy="24" r="7" fill="white" />
                <line x1="24" y1="6" x2="24" y2="11" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="24" y1="37" x2="24" y2="42" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="6" y1="24" x2="11" y2="24" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="37" y1="24" x2="42" y2="24" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="11.3" y1="11.3" x2="14.8" y2="14.8" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="33.2" y1="33.2" x2="36.7" y2="36.7" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="11.3" y1="36.7" x2="14.8" y2="33.2" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="33.2" y1="14.8" x2="36.7" y2="11.3" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none">
            IMOLE
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1.5">
            Admin Management Portal
          </p>
        </div>

        {/* Center: Badge & Description */}
        <div className="relative z-10 my-auto py-8 max-w-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-white shadow-md border border-[#F4E9E2] flex items-center justify-center mx-auto mb-4 text-[#B83806]">
            <ShieldCheck className="w-8 h-8 stroke-[1.8]" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-1.5">Platform Administration</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Manage challenges, localized translations, platform analytics, and staff access control.
          </p>
        </div>

        {/* Bottom Security Note */}
        <div className="relative z-10 flex items-center gap-2 text-[11px] font-semibold text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[#B83806]" />
          <span>Restricted to authorized personnel only</span>
        </div>
      </div>

      {/* Right Column — Login Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-12 lg:p-16 max-w-xl mx-auto w-full">
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to App</span>
          </Link>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
            Secure Gateway
          </span>
        </div>

        {/* Center Form Card */}
        <div className="my-auto py-8">
          <div className="mb-6">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Admin Sign In</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your official administrator credentials to continue.
            </p>
          </div>

          {/* Error / Rate Limit Alert */}
          {error && (
            <div
              className={`p-4 rounded-2xl mb-5 flex items-start gap-3 text-xs ${
                isRateLimited
                  ? 'bg-amber-50 border border-amber-200 text-amber-900'
                  : 'bg-rose-50 border border-rose-200 text-rose-800'
              }`}
            >
              {isRateLimited ? (
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="font-bold">{isRateLimited ? 'Rate Limit Exceeded' : 'Authentication Error'}</p>
                <p className="mt-0.5 leading-relaxed">{error}</p>
                {isRateLimited && (
                  <p className="mt-1 font-semibold text-amber-800">
                    Maximum 10 attempts allowed per 15 minutes. Please wait before retrying.
                  </p>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4.5">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="admin-email">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  disabled={isSubmitting}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@imole.app"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 font-medium outline-none focus:border-[#B83806] focus:ring-2 focus:ring-[#B83806]/10 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="admin-password">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 font-medium outline-none focus:border-[#B83806] focus:ring-2 focus:ring-[#B83806]/10 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 stroke-[1.8]" />
                  ) : (
                    <Eye className="w-4 h-4 stroke-[1.8]" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 rounded-xl bg-[#B83806] hover:bg-[#9A2F05] text-white text-xs font-bold transition-all shadow-sm shadow-[#B83806]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Informational Help Note */}
          <div className="mt-8 pt-6 border-t border-slate-100 text-center text-[11px] text-slate-400">
            <p>
              Forgot your credentials? Contact your organization&apos;s Super Administrator to reset your access.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-[10px] text-slate-400 font-medium">
          IMOLE Life Skills &copy; {new Date().getFullYear()} &bull; Admin Portal
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
