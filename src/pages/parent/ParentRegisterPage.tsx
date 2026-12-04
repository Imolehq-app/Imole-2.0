import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  UserPlus,
  Loader2,
  Check,
} from 'lucide-react';
import { ParentProfileService } from '../../services/parentProfileService';
import { useLanguage } from '../../hooks/useLanguage';
import { useProfile } from '../../hooks/useProfile';
import { useParent } from '../../hooks/useParent';
import type { SupportedLanguage } from '../../types/i18n';

const GoogleLogo: React.FC = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
  </svg>
);

const DISALLOWED_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'test.org',
  'test.net',
  'sample.com',
  'sample.org',
  'sample.net',
  'invalid.com',
  'fake.com',
  'dummy.com',
  'temp.com',
  'mailinator.com',
  '10minutemail.com',
  'trashmail.com',
]);

const NIGERIAN_PHONE_REGEX = /^(\+?234|0)[789][01]\d{8}$/;
const RFC_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const ParentRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, t } = useLanguage();
  const { profile: childProfile } = useProfile();
  const { register } = useParent();

  const passedLang = (location.state as { preferredLanguage?: SupportedLanguage })?.preferredLanguage;
  const preferredLang: SupportedLanguage = passedLang || language || 'en';

  const [parentName, setParentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live password criteria validation
  const passwordCriteria = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(password),
  };
  const isPasswordValid = Object.values(passwordCriteria).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = parentName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }

    // 1. Email validation
    if (!trimmedEmail || !RFC_EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address (e.g., yourname@gmail.com).');
      return;
    }
    const emailDomain = trimmedEmail.split('@')[1];
    if (emailDomain && DISALLOWED_EMAIL_DOMAINS.has(emailDomain)) {
      setError(`The domain "${emailDomain}" cannot receive verification emails. Please use your real, active email address.`);
      return;
    }

    // 2. Phone validation (Optional on backend, but if provided must be a valid Nigerian number)
    let normalizedPhone: string | undefined = undefined;
    if (trimmedPhone) {
      const cleanPhone = trimmedPhone.replace(/[\s\-()]/g, '');
      if (!NIGERIAN_PHONE_REGEX.test(cleanPhone)) {
        setError(
          'Phone number must be a valid Nigerian mobile number starting with 070, 080, 081, 090, 091, or +234 (e.g. 08012345678).'
        );
        return;
      }
      const digits = cleanPhone.replace(/\D/g, '');
      if (
        '012345678901'.includes(digits) ||
        '12345678901'.includes(digits) ||
        '09876543210'.includes(digits)
      ) {
        setError(
          'Sequential test phone numbers like 12345678901 are not allowed. Please enter your genuine mobile number.'
        );
        return;
      }
      const suffix = digits.slice(-7);
      if (/^(\d)\1+$/.test(suffix)) {
        setError('Repeating test phone numbers are not allowed. Please enter your genuine mobile number.');
        return;
      }
      normalizedPhone = cleanPhone;
    }

    // 3. Password validation
    if (!isPasswordValid) {
      if (!passwordCriteria.length) {
        setError('Password must be at least 8 characters long.');
      } else if (!passwordCriteria.upper) {
        setError('Password must contain at least one uppercase letter (A-Z).');
      } else if (!passwordCriteria.lower) {
        setError('Password must contain at least one lowercase letter (a-z).');
      } else if (!passwordCriteria.number) {
        setError('Password must contain at least one number (0-9).');
      } else if (!passwordCriteria.special) {
        setError('Password must contain at least one special character (!, @, #, $, etc.).');
      }
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify your password.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await register({
        name: trimmedName,
        email: trimmedEmail,
        phone: normalizedPhone,
        password,
      });

      if (res.success) {
        ParentProfileService.saveProfile({
          parentName: trimmedName,
          email: trimmedEmail,
          password,
          preferredLanguage: preferredLang,
          childName: childProfile?.name || 'Your Child',
          childAge: childProfile?.age || 10,
          relationship: 'Guardian',
          receiveUpdates: true,
          isEmailVerified: false,
        });
        setLanguage(preferredLang);

        navigate('/parent/verify-email', {
          state: { email: trimmedEmail },
          replace: true,
        });
      } else {
        setError(res.message || 'Registration failed. Please check your details and try again.');
      }
    } catch (err: unknown) {
      const message = (err as Error)?.message || 'An unexpected error occurred during registration.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = () => {
    ParentProfileService.saveProfile({
      parentName: parentName.trim() || 'Folake Adeyemi',
      email: email.trim() || 'folake.adeyemi@gmail.com',
      preferredLanguage: preferredLang,
      childName: childProfile?.name || 'Your Child',
      childAge: childProfile?.age || 10,
      relationship: 'Guardian',
      receiveUpdates: true,
      isEmailVerified: true,
    });
    setLanguage(preferredLang);

    if (!ParentProfileService.hasPin()) {
      navigate('/parent/set-pin');
    } else {
      navigate('/parent');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F6] flex flex-col font-sans select-none">
      <div className="flex-1 flex flex-col max-w-sm w-full mx-auto px-5 py-6 overflow-y-auto">

        {/* Top Bar */}
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={() => navigate('/parent/language')}
            className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1ED] border border-[#FBCBB7] text-[#B83806] text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-[#B83806]" />
            <span>{t.parentFlow.step1Of2}</span>
          </div>

          <div className="w-10" />
        </div>

        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-[20px] bg-[#FFF1ED] flex items-center justify-center mb-4">
            <UserPlus className="w-8 h-8 text-[#B83806] stroke-[1.8]" />
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-1">
            {t.parentFlow.accountSetup}
          </h1>

          <p className="text-sm text-slate-500 font-medium leading-relaxed">
            {t.parentFlow.welcomeHub}
          </p>
        </div>

        {/* Form Card */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="bg-white rounded-3xl px-5 py-6 border border-slate-100 shadow-sm flex flex-col gap-4 text-left">

            {/* Name */}
            <div>
              <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-2">
                {t.parentFlow.parentNameLabel}
              </label>
              <div className="flex items-center gap-3 bg-[#FFFBF8] border border-[#F3E8DF] rounded-2xl px-4 py-3.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10 transition-all">
                <User className="w-4 h-4 text-slate-400 stroke-[1.8] shrink-0" />
                <input
                  type="text"
                  value={parentName}
                  onChange={(e) => { setParentName(e.target.value); setError(null); }}
                  placeholder="Folake Adeyemi"
                  disabled={isSubmitting}
                  className="w-full text-sm text-slate-800 bg-transparent outline-none placeholder:text-slate-300 disabled:opacity-60"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-2">
                {t.parentFlow.emailAddress} *
              </label>
              <div className="flex items-center gap-3 bg-[#FFFBF8] border border-[#F3E8DF] rounded-2xl px-4 py-3.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10 transition-all">
                <Mail className="w-4 h-4 text-slate-400 stroke-[1.8] shrink-0" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); }}
                  placeholder="folake.adeyemi@gmail.com"
                  disabled={isSubmitting}
                  className="w-full text-sm text-slate-800 bg-transparent outline-none placeholder:text-slate-300 disabled:opacity-60"
                  required
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">
                  {t.parentFlow.phoneLabel}
                </label>
                <span className="text-[10px] text-slate-400 font-semibold">{t.parentFlow.nigerianMobile}</span>
              </div>
              <div className="flex items-center gap-3 bg-[#FFFBF8] border border-[#F3E8DF] rounded-2xl px-4 py-3.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10 transition-all">
                <Phone className="w-4 h-4 text-slate-400 stroke-[1.8] shrink-0" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); setError(null); }}
                  placeholder="0803 123 4567 or +234..."
                  disabled={isSubmitting}
                  className="w-full text-sm text-slate-800 bg-transparent outline-none placeholder:text-slate-300 disabled:opacity-60"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1 pl-1">
                Must start with a valid Nigerian mobile prefix (e.g. 070, 080, 081, 090, 091, or +234).
              </p>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-2">
                {t.parentFlow.createPasswordLabel}
              </label>
              <div className="flex items-center gap-3 bg-[#FFFBF8] border border-[#F3E8DF] rounded-2xl px-4 py-3.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10 transition-all">
                <Lock className="w-4 h-4 text-slate-400 stroke-[1.8] shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(null); }}
                  placeholder="Min 8 characters with Aa, 1, #"
                  disabled={isSubmitting}
                  className="w-full text-sm text-slate-800 bg-transparent outline-none placeholder:text-slate-400 disabled:opacity-60"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4 stroke-[1.8]" /> : <Eye className="w-4 h-4 stroke-[1.8]" />}
                </button>
              </div>

              {/* Live Password Criteria Indicators */}
              {password.length > 0 && (
                <div className="mt-2.5 p-3 rounded-2xl bg-[#FFF9F5] border border-[#FCE6DB] text-[11px] space-y-1.5 animate-in fade-in duration-150">
                  <p className="font-extrabold text-slate-600 text-[10px] uppercase tracking-wider">
                    Password Must Include:
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <span className={`flex items-center gap-1.5 text-xs ${passwordCriteria.length ? 'text-emerald-700 font-bold' : 'text-slate-400 font-medium'}`}>
                      {passwordCriteria.length ? <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-300 ml-1 mr-1" />}
                      8+ characters
                    </span>
                    <span className={`flex items-center gap-1.5 text-xs ${passwordCriteria.upper ? 'text-emerald-700 font-bold' : 'text-slate-400 font-medium'}`}>
                      {passwordCriteria.upper ? <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-300 ml-1 mr-1" />}
                      Uppercase (A-Z)
                    </span>
                    <span className={`flex items-center gap-1.5 text-xs ${passwordCriteria.lower ? 'text-emerald-700 font-bold' : 'text-slate-400 font-medium'}`}>
                      {passwordCriteria.lower ? <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-300 ml-1 mr-1" />}
                      Lowercase (a-z)
                    </span>
                    <span className={`flex items-center gap-1.5 text-xs ${passwordCriteria.number ? 'text-emerald-700 font-bold' : 'text-slate-400 font-medium'}`}>
                      {passwordCriteria.number ? <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-300 ml-1 mr-1" />}
                      Number (0-9)
                    </span>
                    <span className={`flex items-center gap-1.5 text-xs col-span-2 ${passwordCriteria.special ? 'text-emerald-700 font-bold' : 'text-slate-400 font-medium'}`}>
                      {passwordCriteria.special ? <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-300 ml-1 mr-1" />}
                      Special character (!@#$%^&*...)
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-2">
                Confirm Password *
              </label>
              <div className="flex items-center gap-3 bg-[#FFFBF8] border border-[#F3E8DF] rounded-2xl px-4 py-3.5 focus-within:border-[#B83806] focus-within:ring-2 focus-within:ring-[#B83806]/10 transition-all">
                <Lock className="w-4 h-4 text-slate-400 stroke-[1.8] shrink-0" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setError(null); }}
                  placeholder="Repeat your password"
                  disabled={isSubmitting}
                  className="w-full text-sm text-slate-800 bg-transparent outline-none placeholder:text-slate-400 disabled:opacity-60"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4 stroke-[1.8]" /> : <Eye className="w-4 h-4 stroke-[1.8]" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 rounded-2xl bg-[#B83806] hover:bg-[#9A2F05] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white font-extrabold text-base shadow-lg shadow-[#B83806]/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{t.parentFlow.creatingAccount}</span>
              </>
            ) : (
              <span>{t.parentFlow.createAccount}</span>
            )}
          </button>

          {/* Link to Login */}
          <div className="text-center pt-1 pb-1">
            <p className="text-sm text-slate-600">
              {t.parentFlow.alreadyHaveAccount}{' '}
              <Link to="/parent/login" className="font-bold text-[#B83806] hover:underline">
                {t.parentFlow.logIn}
              </Link>
            </p>
          </div>

          {/* OR QUICK LINK */}
          <div className="flex items-center gap-3 my-1">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">OR QUICK LINK</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Continue with Google */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="w-full py-3.5 px-4 rounded-2xl bg-white border border-slate-200 text-slate-700 font-semibold text-sm flex items-center justify-center gap-3 hover:bg-slate-50 active:scale-[0.99] transition-all cursor-pointer shadow-sm disabled:opacity-60"
          >
            <GoogleLogo />
            <span>Continue with Google</span>
          </button>

          <p className="text-center text-[11px] text-slate-400 leading-tight pb-2">
            By continuing, you agree to IMÖLE Parent Terms &amp; Safety Policy.
          </p>
        </form>
      </div>
    </div>
  );
};

export default ParentRegisterPage;
