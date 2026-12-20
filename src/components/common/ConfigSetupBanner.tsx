import React from 'react';
import { Database, KeyRound, FileCode2, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

export const ConfigSetupBanner: React.FC = () => {
  const { lang } = useLanguage();

  return (
    <div className="mx-auto my-8 max-w-4xl rounded-2xl border border-accent/35 bg-surface p-6 shadow-glow-sm sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
          <Database className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-extrabold text-fg sm:text-xl">
            {lang === 'ar'
              ? 'منصة KRH جاهزة للربط مع قاعدة بيانات Supabase'
              : 'KRH Platform Ready — Connect Your Supabase Project'}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
            {lang === 'ar'
              ? 'لم يتم العثور على متغيرات البيئة VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY بعد. اتبع الخطوات السريعة في ملف SETUP_GUIDE.md لتفعيل المنصة بالكامل:'
              : 'Environment variables VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set yet. Follow SETUP_GUIDE.md to activate Database, Auth & Storage:'}
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-subtle bg-elevated/70 p-3.5">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-accent">
                <FileCode2 className="h-4 w-4" />
                <span>1. SQL Schema</span>
              </div>
              <p className="text-xs text-fg-secondary">
                {lang === 'ar'
                  ? 'نفّذ ملف supabase/schema.sql داخل Supabase SQL Editor.'
                  : 'Run supabase/schema.sql inside the Supabase SQL Editor.'}
              </p>
            </div>

            <div className="rounded-xl border border-subtle bg-elevated/70 p-3.5">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-accent">
                <KeyRound className="h-4 w-4" />
                <span>2. Env Variables</span>
              </div>
              <p className="text-xs text-fg-secondary">
                {lang === 'ar'
                  ? 'أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY في .env أو Netlify.'
                  : 'Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env or Netlify.'}
              </p>
            </div>

            <div className="rounded-xl border border-subtle bg-elevated/70 p-3.5">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-accent">
                <CheckCircle2 className="h-4 w-4" />
                <span>3. Admin Role</span>
              </div>
              <p className="text-xs text-fg-secondary">
                {lang === 'ar'
                  ? 'سجّل حسابك الأول ثم رقّه إلى admin باستعلام SQL واحد.'
                  : 'Sign up your account and promote it to admin via one SQL query.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
