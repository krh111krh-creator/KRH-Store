import React from 'react';
import { Wrench, ShieldCheck, Globe, Lock } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteSettings } from '../../contexts/SiteSettingsContext';
import { useAuth } from '../../contexts/AuthContext';

export const MaintenanceGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang, toggleLang, t } = useLanguage();
  const { settings } = useSiteSettings();
  const { isAdmin, user, openAuthModal, signOut } = useAuth();

  if (!settings.maintenance_mode) {
    return <>{children}</>;
  }

  // Admins bypass Maintenance Mode automatically with a clear top indicator
  if (isAdmin) {
    return (
      <>
        <div className="border-b border-amber-500/30 bg-amber-500/15 px-4 py-1.5 text-center text-xs font-bold text-amber-400">
          <span className="inline-flex items-center gap-1.5">
            <Wrench className="h-3.5 w-3.5" />
            {t.maintenanceAdminBypass}
          </span>
        </div>
        {children}
      </>
    );
  }

  const message =
    lang === 'ar'
      ? settings.maintenance_message_ar
      : settings.maintenance_message_en;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-base px-4 py-12 text-fg">
      <div className="pointer-events-none absolute -top-32 h-80 w-80 rounded-full bg-accent/15 blur-3xl" />

      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-subtle bg-surface p-8 text-center shadow-2xl sm:p-10">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-accent/30 bg-accent/15 text-accent shadow-glow-sm">
          <Wrench className="h-8 w-8" />
        </div>

        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-subtle bg-elevated px-3.5 py-1 text-xs font-bold text-accent">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>KRH SYSTEM STATUS</span>
        </div>

        <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
          {t.maintenanceTitle}
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-fg-secondary sm:text-base">
          {message}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-2 rounded-xl border border-subtle bg-elevated px-4 py-2.5 text-xs font-bold text-fg hover:border-accent/40 transition-colors"
          >
            <Globe className="h-4 w-4 text-accent" />
            <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
          </button>

          {!user ? (
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-accent-fg hover:bg-accent-hover transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'دخول الإدارة' : 'Admin Sign In'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 rounded-xl border border-subtle bg-elevated px-4 py-2.5 text-xs font-bold text-fg-secondary hover:text-fg transition-colors"
            >
              <span>{t.signOut}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
