import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Loader2, Lock, ArrowLeft, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

export const AdminRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAdmin, loadingAuth, openAuthModal } = useAuth();
  const { lang, isRtl, t } = useLanguage();
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  if (loadingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-base text-fg">
        <Loader2 className="h-9 w-9 animate-spin text-accent" />
        <p className="mt-3 text-xs font-bold text-fg-muted">
          {lang === 'ar' ? 'جاري التحقق من صلاحيات الإدارة...' : 'Verifying administrator privileges...'}
        </p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-base px-4 text-fg">
        <div className="w-full max-w-md rounded-3xl border border-rose-500/35 bg-surface p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-black">
            {lang === 'ar' ? 'منطقة مقيدة للمديرين فقط' : 'Restricted Administrator Zone'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-fg-secondary">
            {lang === 'ar'
              ? 'الوصول إلى لوحة تحكم الإدارة محمي بصلاحيات الدور (role = admin) وسياسات أمان قاعدة البيانات RLS.'
              : 'Access to /admin requires an active administrator role enforced by route guards and Supabase RLS.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-extrabold text-accent-fg hover:bg-accent-hover transition-colors"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{t.signIn}</span>
              </button>
            )}
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-subtle bg-elevated px-4 py-2.5 text-xs font-bold text-fg hover:border-accent/40 transition-colors"
            >
              <BackIcon className="h-3.5 w-3.5" />
              <span>{t.backToStore}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
