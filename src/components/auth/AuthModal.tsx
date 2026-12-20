import React, { useEffect, useState } from 'react';
import { X, Mail, Lock, User, ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { extractFirstZodIssue, signInSchema, signUpSchema } from '../../lib/validation';
import { toSafeUserErrorMessage } from '../../lib/security';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    authModalInitialMode,
    closeAuthModal,
    signInWithEmail,
    signUpWithEmail,
  } = useAuth();
  const { lang, t } = useLanguage();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'signin' | 'signup'>(authModalInitialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setMode(authModalInitialMode);
    setFormError(null);
  }, [authModalInitialMode, authModalOpen]);

  if (!authModalOpen) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isSupabaseConfigured) {
      setFormError(
        lang === 'ar'
          ? 'يرجى إعداد متغيرات اتصال Supabase في ملف .env أولاً.'
          : 'Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.'
      );
      return;
    }

    if (mode === 'signin') {
      const parsed = signInSchema.safeParse({ email, password });
      if (!parsed.success) {
        setFormError(extractFirstZodIssue(parsed.error));
        return;
      }

      setSubmitting(true);
      try {
        await signInWithEmail(parsed.data.email, parsed.data.password);
        showToast(
          lang === 'ar' ? 'تم تسجيل الدخول بنجاح!' : 'Signed in successfully!',
          'success'
        );
        closeAuthModal();
      } catch (err) {
        setFormError(toSafeUserErrorMessage(err, lang));
      } finally {
        setSubmitting(false);
      }
    } else {
      const parsed = signUpSchema.safeParse({
        username,
        email,
        password,
        confirmPassword,
      });
      if (!parsed.success) {
        setFormError(extractFirstZodIssue(parsed.error));
        return;
      }

      setSubmitting(true);
      try {
        const res = await signUpWithEmail(
          parsed.data.username,
          parsed.data.email,
          parsed.data.password
        );

        if (res.needsEmailConfirmation) {
          showToast(
            lang === 'ar'
              ? 'تم إنشاء الحساب! يرجى التحقق من بريدك الإلكتروني لتفعيل الحساب.'
              : 'Account created! Please check your inbox to confirm your email.',
            'info'
          );
        } else {
          showToast(
            lang === 'ar' ? 'مرحباً بك في منصة KRH!' : 'Welcome to KRH Platform!',
            'success'
          );
        }
        closeAuthModal();
      } catch (err) {
        setFormError(toSafeUserErrorMessage(err, lang));
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-3xl border border-subtle bg-surface p-6 shadow-2xl sm:p-8 animate-slide-up">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close dialog"
          className="absolute end-4 top-4 rounded-xl p-2 text-fg-muted hover:bg-elevated hover:text-fg transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-accent/35 bg-accent/15 text-accent">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-fg">
              {mode === 'signin' ? t.signIn : t.signUp}
            </h2>
            <p className="text-xs text-fg-muted">
              {lang === 'ar'
                ? 'بوابة حسابات منصة KRH المشفرة'
                : 'KRH Secure Member & Admin Portal'}
            </p>
          </div>
        </div>

        {/* Mode Switch Tabs */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-subtle bg-elevated p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setFormError(null);
            }}
            className={`rounded-lg py-2 text-xs font-bold transition-all ${
              mode === 'signin'
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-fg-secondary hover:text-fg'
            }`}
          >
            {t.signIn}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setFormError(null);
            }}
            className={`rounded-lg py-2 text-xs font-bold transition-all ${
              mode === 'signup'
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-fg-secondary hover:text-fg'
            }`}
          >
            {t.signUp}
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-fg-secondary">
                {lang === 'ar' ? 'اسم المستخدم' : 'Username'}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-fg-muted" />
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={lang === 'ar' ? 'مثال: Ahmed_Gamer' : 'e.g. AlexGamer'}
                  className="w-full rounded-xl border border-subtle bg-elevated py-2.5 ps-10 pe-3.5 text-sm text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-fg-muted" />
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-subtle bg-elevated py-2.5 ps-10 pe-3.5 text-sm text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'كلمة المرور' : 'Password'}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-fg-muted" />
              <input
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-subtle bg-elevated py-2.5 ps-10 pe-3.5 text-sm text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-fg-secondary">
                {lang === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm Password'}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-fg-muted" />
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-subtle bg-elevated py-2.5 ps-10 pe-3.5 text-sm text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                />
              </div>
            </div>
          )}

          {formError && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-400">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 text-sm font-extrabold text-accent-fg shadow-glow-sm hover:bg-accent-hover disabled:opacity-60 transition-all"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{mode === 'signin' ? t.signIn : t.signUp}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
