import React, { useState, useRef } from 'react';
import {
  X,
  Lock,
  Mail,
  Phone,
  User,
  CheckCircle,
  Loader2,
  ArrowLeft,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { t } from '../../data/translations';
import { formatFirebaseAuthError } from '../../lib/firebaseAuth';
import { evaluateStrongPassword } from '../../lib/security';

export const AuthModal: React.FC = () => {
  const {
    language,
    isAuthModalOpen,
    setIsAuthModalOpen,
    authModalMode,
    setAuthModalMode,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    sendPasswordReset,
    resendVerificationEmail,
    reloadVerificationStatus,
    sessionNotice,
    clearSessionNotice,
    setActivePage,
    adminSettings,
  } = useShop();

  const tr = t[language];
  const [viewMode, setViewMode] = useState<'auth' | 'forgot' | 'verify-sent'>('auth');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const errorBoxRef = useRef<HTMLDivElement | null>(null);

  if (!isAuthModalOpen) return null;

  const websiteLogo = adminSettings.websiteLogo || '/assets/aistudio/RaSa-Shop-Logo_1b3628b6.png';
  const passwordAudit = evaluateStrongPassword(password, email);

  const showAuthError = (msg: string) => {
    setError(msg);
    requestAnimationFrame(() => {
      errorBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const resetMessages = () => {
    setError('');
    setNotice('');
  };

  const handleClose = () => {
    resetMessages();
    setShowPassword(false);
    setViewMode('auth');
    setIsAuthModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError(
        language === 'bn'
          ? 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা দিন।'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (viewMode === 'forgot') {
      setSubmitting(true);
      try {
        await sendPasswordReset(cleanEmail);
        setNotice(
          language === 'bn'
            ? `${cleanEmail} ঠিকানায় পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।`
            : `Password reset link sent to ${cleanEmail}. Check your inbox or spam folder.`
        );
      } catch (err) {
        setError(formatFirebaseAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (authModalMode === 'register') {
      if (!passwordAudit.isValid) {
        setError(
          passwordAudit.errorMessage ||
            (language === 'bn'
              ? 'শক্তিশালী পাসওয়ার্ড দিন (কমপক্ষে ৮ অক্ষর, বড়/ছোট হাতের অক্ষর, সংখ্যা ও বিশেষ চিহ্ন)।'
              : 'Please enter a stronger password meeting all requirements.')
        );
        return;
      }
    } else if (password.length < 6) {
      setError(
        language === 'bn'
          ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (authModalMode === 'register') {
        if (!name.trim()) {
          setError(language === 'bn' ? 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।' : 'Please enter your full name.');
          setSubmitting(false);
          return;
        }
        const res = await registerWithEmail({
          name: name.trim(),
          email: cleanEmail,
          password,
          phone: phone.trim(),
        });
        if (res.verificationSent) {
          setViewMode('verify-sent');
          setNotice(
            language === 'bn'
              ? `${cleanEmail} ঠিকানায় ইমেইল ভেরিফিকেশন লিংক পাঠানো হয়েছে।`
              : `Verification email sent to ${cleanEmail}. Please verify your email to secure your account.`
          );
        } else {
          handleClose();
          setActivePage('account');
        }
      } else {
        await loginWithEmail(cleanEmail, password, 'customer');
        handleClose();
      }
    } catch (err) {
      showAuthError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    resetMessages();
    setGoogleSubmitting(true);
    try {
      const isAdmin = await loginWithGoogle('customer');
      handleClose();
      if (isAdmin) {
        setActivePage('admin');
      }
    } catch (err) {
      showAuthError(formatFirebaseAuthError(err));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    resetMessages();
    setSubmitting(true);
    try {
      await resendVerificationEmail();
      setNotice(
        language === 'bn'
          ? 'ভেরিফিকেশন ইমেইল পুনরায় পাঠানো হয়েছে।'
          : 'Verification email resent. Please check your inbox.'
      );
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    resetMessages();
    setSubmitting(true);
    try {
      const verified = await reloadVerificationStatus();
      if (verified) {
        handleClose();
        setActivePage('account');
      } else {
        setError(
          language === 'bn'
            ? 'ইমেইল এখনো ভেরিফাই হয়নি। অনুগ্রহ করে ইনবক্সের লিংকে ক্লিক করে আবার চেষ্টা করুন।'
            : 'Email is not verified yet. Please click the verification link in your inbox, then check again.'
        );
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs transition-opacity"
        onClick={handleClose}
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-neutral-800 p-5 sm:p-6">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close authentication modal"
            className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 dark:text-neutral-400 hover:text-slate-600 dark:hover:text-neutral-100 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-center mb-5">
            <div className="inline-flex items-center justify-center mx-auto dark:bg-neutral-100 dark:px-3 dark:py-1.5 dark:rounded-xl">
              {!logoLoadError && websiteLogo ? (
                <img
                  src={websiteLogo}
                  alt={adminSettings.websiteLogoText || 'RaSa Shop'}
                  onError={() => setLogoLoadError(true)}
                  className="h-14 sm:h-16 w-auto object-contain mx-auto"
                />
              ) : (
                <div className="flex items-center gap-2 py-1.5 px-3 rounded-xl bg-blue-50 dark:bg-neutral-900 border border-blue-200 dark:border-neutral-800">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-xs shadow-2xs">
                    RS
                  </div>
                  <span className="font-black text-base text-blue-900 dark:text-neutral-100 tracking-tight">
                    {adminSettings.websiteLogoText || 'RaSa'}
                    <span className="text-blue-600 dark:text-neutral-400">Shop</span>
                  </span>
                </div>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-neutral-100 mt-2.5">
              {viewMode === 'forgot'
                ? language === 'bn'
                  ? 'পাসওয়ার্ড রিসেট করুন'
                  : 'Reset Password'
                : viewMode === 'verify-sent'
                ? language === 'bn'
                  ? 'ইমেইল ভেরিফাই করুন'
                  : 'Verify Your Email'
                : authModalMode === 'login'
                ? tr.signInToAccount
                : tr.createAccount}
            </h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              RaSa Shop · Verified Customer &amp; Storefront Account
            </p>
          </div>

          {error && (
            <div
              ref={errorBoxRef}
              className="p-3 mb-4 rounded-lg bg-red-50 dark:bg-neutral-800 text-red-700 dark:text-red-300 text-xs font-medium border border-red-200 dark:border-red-900/60"
            >
              {error}
            </div>
          )}

          {(notice || sessionNotice) && (
            <div className="p-3 mb-4 rounded-lg bg-emerald-50 dark:bg-neutral-800 text-emerald-800 dark:text-neutral-100 text-xs font-medium border border-emerald-200 dark:border-neutral-700 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-neutral-200 shrink-0 mt-0.5" />
                <span>{notice || sessionNotice}</span>
              </div>
              {!notice && sessionNotice && (
                <button
                  type="button"
                  onClick={clearSessionNotice}
                  className="text-[11px] font-bold underline shrink-0"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}

          {viewMode === 'verify-sent' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-neutral-300 text-center leading-relaxed">
                {language === 'bn'
                  ? 'আপনার অ্যাকাউন্ট তৈরি হয়েছে! ইনবক্স থেকে ভেরিফিকেশন লিংকে ক্লিক করুন অথবা এখান থেকেই কেনাকাটা চালিয়ে যান।'
                  : 'Your account is created and signed in! Click the verification link in your inbox before placing orders or writing reviews.'}
              </p>
              <button
                type="button"
                disabled={submitting}
                onClick={handleCheckVerification}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl transition-colors disabled:opacity-60"
              >
                {language === 'bn' ? 'ভেরিফিকেশন সম্পন্ন হয়েছে — স্ট্যাটাস দেখুন' : "I've Verified — Refresh Status"}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleResendVerification}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-100 font-semibold text-xs rounded-xl transition-colors disabled:opacity-60"
              >
                {language === 'bn' ? 'পুনরায় ভেরিফিকেশন ইমেইল পাঠান' : 'Resend Verification Email'}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  setActivePage('account');
                }}
                className="w-full py-3 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl transition-colors shadow-md"
              >
                {language === 'bn' ? 'প্রোফাইলে যান' : 'Continue to My Account'}
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {viewMode === 'auth' && authModalMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-200 mb-1">
                        {tr.fullName}
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-3" />
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Name"
                          className="w-full py-2.5 pl-9 pr-3 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-200 mb-1">
                        {language === 'bn' ? 'মোবাইল নম্বর (ঐচ্ছিক)' : 'Mobile Number (Optional)'}
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-3" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="w-full py-2.5 pl-9 pr-3 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-200 mb-1">
                    {language === 'bn' ? 'ইমেইল ঠিকানা' : 'Email Address'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className="w-full py-2.5 pl-9 pr-3 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
                    />
                  </div>
                </div>

                {viewMode === 'auth' && (
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200">
                        {language === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                      </label>
                      {authModalMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            resetMessages();
                            setViewMode('forgot');
                          }}
                          className="text-[11px] text-blue-700 dark:text-neutral-300 hover:underline"
                        >
                          {language === 'bn' ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?'}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={authModalMode === 'register' ? 8 : 6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full py-2.5 pl-9 pr-10 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? language === 'bn'
                              ? 'পাসওয়ার্ড লুকান'
                              : 'Hide password'
                            : language === 'bn'
                            ? 'পাসওয়ার্ড দেখুন'
                            : 'Show password'
                        }
                        title={
                          showPassword
                            ? language === 'bn'
                              ? 'পাসওয়ার্ড লুকান'
                              : 'Hide password'
                            : language === 'bn'
                            ? 'পাসওয়ার্ড দেখুন'
                            : 'Show password'
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {authModalMode === 'register' && (
                      <div className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-800/80 border border-slate-200 dark:border-neutral-700 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between font-semibold text-slate-700 dark:text-neutral-200">
                          <span>Password Security</span>
                          <span className={passwordAudit.isValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-neutral-400'}>
                            {passwordAudit.score}/6
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
                          <span className={passwordAudit.checks.minLength ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-neutral-400'}>
                            {passwordAudit.checks.minLength ? '✓' : '•'} 8+ characters
                          </span>
                          <span className={passwordAudit.checks.hasUppercase ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-neutral-400'}>
                            {passwordAudit.checks.hasUppercase ? '✓' : '•'} Uppercase (A-Z)
                          </span>
                          <span className={passwordAudit.checks.hasLowercase ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-neutral-400'}>
                            {passwordAudit.checks.hasLowercase ? '✓' : '•'} Lowercase (a-z)
                          </span>
                          <span className={passwordAudit.checks.hasNumber ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-neutral-400'}>
                            {passwordAudit.checks.hasNumber ? '✓' : '•'} Number (0-9)
                          </span>
                          <span className={passwordAudit.checks.hasSpecial ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-neutral-400'}>
                            {passwordAudit.checks.hasSpecial ? '✓' : '•'} Special (!@#$...)
                          </span>
                          <span className={passwordAudit.checks.noEmailOrCommonPattern ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-neutral-400'}>
                            {passwordAudit.checks.noEmailOrCommonPattern ? '✓' : '•'} Not common/email
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || googleSubmitting}
                  className="w-full py-3 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl transition-colors shadow-md mt-2 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {viewMode === 'forgot'
                      ? language === 'bn'
                        ? 'রিসেট লিংক পাঠান'
                        : 'Send Password Reset Email'
                      : authModalMode === 'login'
                      ? tr.login
                      : tr.register}
                  </span>
                </button>
              </form>

              {viewMode === 'forgot' ? (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-neutral-800 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      resetMessages();
                      setViewMode('auth');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 dark:text-neutral-200 hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{language === 'bn' ? 'লগইনে ফিরে যান' : 'Back to Sign In'}</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="my-4 flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-200 dark:bg-neutral-800" />
                    <span className="text-[11px] font-medium text-slate-400 dark:text-neutral-500 uppercase">
                      {language === 'bn' ? 'অথবা' : 'or'}
                    </span>
                    <div className="h-px flex-1 bg-slate-200 dark:bg-neutral-800" />
                  </div>

                  <button
                    type="button"
                    disabled={submitting || googleSubmitting}
                    onClick={handleGoogleLogin}
                    className="w-full py-2.5 px-4 bg-white dark:bg-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-100 font-semibold text-xs rounded-xl border border-slate-200 dark:border-neutral-700 transition-colors flex items-center justify-center gap-2.5 shadow-2xs disabled:opacity-60 cursor-pointer"
                  >
                    {googleSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-neutral-200" />
                    ) : (
                      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                    )}
                    <span>
                      {googleSubmitting
                        ? language === 'bn'
                          ? 'গুগলে সংযুক্ত হচ্ছে...'
                          : 'Connecting to Google...'
                        : language === 'bn'
                        ? 'গুগল দিয়ে সাইন ইন করুন'
                        : 'Continue with Google'}
                    </span>
                  </button>

                  {error && (
                    <p className="mt-2.5 text-[11px] font-medium text-center text-red-600 dark:text-red-400">
                      {error}
                    </p>
                  )}

                  {/* Toggle Login / Register */}
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-neutral-800 text-center text-xs text-slate-600 dark:text-neutral-400">
                    {authModalMode === 'login' ? (
                      <p>
                        {tr.dontHaveAccount}{' '}
                        <button
                          type="button"
                          onClick={() => {
                            resetMessages();
                            setAuthModalMode('register');
                          }}
                          className="font-bold text-orange-600 dark:text-neutral-100 hover:underline"
                        >
                          {tr.register}
                        </button>
                      </p>
                    ) : (
                      <p>
                        {tr.alreadyHaveAccount}{' '}
                        <button
                          type="button"
                          onClick={() => {
                            resetMessages();
                            setAuthModalMode('login');
                          }}
                          className="font-bold text-blue-900 dark:text-neutral-100 hover:underline"
                        >
                          {tr.login}
                        </button>
                      </p>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
