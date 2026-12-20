import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Palette,
  LayoutGrid,
  Megaphone,
  Wrench,
  Share2,
  Eye,
  Rocket,
  RotateCcw,
  Check,
  Loader2,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteSettings } from '../../contexts/SiteSettingsContext';
import { useToast } from '../../contexts/ToastContext';
import { LAYOUT_CATALOG, THEME_CATALOG } from '../../i18n/translations';
import { extractFirstZodIssue, siteSettingsFormSchema } from '../../lib/validation';
import { publishSiteSettings } from '../../services/adminService';
import { toSafeUserErrorMessage } from '../../lib/security';
import type { SiteSettings, StoreLayout, ThemeId } from '../../types/database';

export const AppearanceStudioTab: React.FC = () => {
  const { lang } = useLanguage();
  const {
    settings,
    setPreviewTheme,
    setPreviewLayout,
    applyPublishedSettingsLocally,
  } = useSiteSettings();
  const { showToast } = useToast();

  const [form, setForm] = useState<Omit<SiteSettings, 'id' | 'updated_at'>>({
    active_layout: settings.active_layout,
    active_theme: settings.active_theme,
    site_tagline_ar: settings.site_tagline_ar,
    site_tagline_en: settings.site_tagline_en,
    announcement_text_ar: settings.announcement_text_ar,
    announcement_text_en: settings.announcement_text_en,
    announcement_enabled: settings.announcement_enabled,
    maintenance_mode: settings.maintenance_mode,
    maintenance_message_ar: settings.maintenance_message_ar,
    maintenance_message_en: settings.maintenance_message_en,
    social_youtube: settings.social_youtube,
    social_discord: settings.social_discord,
    social_telegram: settings.social_telegram,
    social_x: settings.social_x,
    social_github: settings.social_github,
  });
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    setForm({
      active_layout: settings.active_layout,
      active_theme: settings.active_theme,
      site_tagline_ar: settings.site_tagline_ar,
      site_tagline_en: settings.site_tagline_en,
      announcement_text_ar: settings.announcement_text_ar,
      announcement_text_en: settings.announcement_text_en,
      announcement_enabled: settings.announcement_enabled,
      maintenance_mode: settings.maintenance_mode,
      maintenance_message_ar: settings.maintenance_message_ar,
      maintenance_message_en: settings.maintenance_message_en,
      social_youtube: settings.social_youtube,
      social_discord: settings.social_discord,
      social_telegram: settings.social_telegram,
      social_x: settings.social_x,
      social_github: settings.social_github,
    });
  }, [settings]);

  const handleSelectTheme = (themeId: ThemeId) => {
    setForm((prev) => ({ ...prev, active_theme: themeId }));
    setPreviewTheme(themeId);
  };

  const handleSelectLayout = (layoutId: StoreLayout) => {
    setForm((prev) => ({ ...prev, active_layout: layoutId }));
    setPreviewLayout(layoutId);
  };

  const handleResetPreview = () => {
    setPreviewTheme(null);
    setPreviewLayout(null);
    setForm((prev) => ({
      ...prev,
      active_theme: settings.active_theme,
      active_layout: settings.active_layout,
    }));
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = siteSettingsFormSchema.safeParse(form);
    if (!parsed.success) {
      showToast(extractFirstZodIssue(parsed.error), 'error');
      return;
    }

    setPublishing(true);
    try {
      const updated = await publishSiteSettings(parsed.data);
      applyPublishedSettingsLocally(updated);
      showToast(
        lang === 'ar'
          ? 'تم نشر المظهر والإعدادات لجميع زوار المنصة فوراً!'
          : 'Appearance & site settings published globally to all visitors!',
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setPublishing(false);
    }
  };

  const hasUnpublishedVisualChange =
    form.active_theme !== settings.active_theme ||
    form.active_layout !== settings.active_layout;

  return (
    <form onSubmit={(e) => void handlePublish(e)} className="space-y-7">
      {/* Sticky Studio Action Header */}
      <div className="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-accent/40 bg-surface/95 p-5 shadow-glow-sm backdrop-blur-xl">
        <div>
          <h2 className="text-lg font-black text-fg">
            {lang === 'ar'
              ? 'استوديو المظهر الحي وإعدادات المنصة'
              : 'Live Appearance & Global Site Settings Studio'}
          </h2>
          <p className="text-xs text-fg-secondary">
            {lang === 'ar'
              ? 'اختر التخطيط والسمة اللونية لمعاينتها فوراً ثم اضغط "نشر لجميع الزوار"'
              : 'Click any layout or theme for instant live preview, then publish globally'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-xs font-bold text-fg hover:border-accent/50 transition-colors"
          >
            <Eye className="h-3.5 w-3.5 text-accent" />
            <span>{lang === 'ar' ? 'معاينة المتجر' : 'Preview Storefront'}</span>
          </Link>

          {hasUnpublishedVisualChange && (
            <button
              type="button"
              onClick={handleResetPreview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-xs font-bold text-fg-secondary hover:text-fg"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'تراجع' : 'Reset'}</span>
            </button>
          )}

          <button
            type="submit"
            disabled={publishing}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-black text-accent-fg shadow-glow-sm hover:bg-accent-hover disabled:opacity-60 transition-all"
          >
            {publishing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Rocket className="h-4 w-4" />
            )}
            <span>
              {lang === 'ar' ? 'نشر لجميع الزوار' : 'Publish to All Visitors'}
            </span>
          </button>
        </div>
      </div>

      {/* 1. 4 Switchable Storefront Layouts */}
      <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <LayoutGrid className="h-5 w-5 text-accent" />
          <h3 className="text-base font-extrabold text-fg">
            {lang === 'ar'
              ? 'تخطيط واجهة المتجر (4 تخطيطات احترافية)'
              : 'Storefront Layout Engine (4 Switchable Layouts)'}
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {LAYOUT_CATALOG.map((layout) => {
            const selected = form.active_layout === layout.id;
            const isLive = settings.active_layout === layout.id;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => handleSelectLayout(layout.id)}
                className={`relative flex flex-col items-start rounded-2xl border p-4 text-start transition-all ${
                  selected
                    ? 'border-accent bg-accent/10 shadow-glow-sm'
                    : 'border-subtle bg-elevated/45 hover:border-accent/40'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-black text-fg">
                    {lang === 'ar' ? layout.nameAr : layout.nameEn}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isLive && (
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                        LIVE
                      </span>
                    )}
                    {selected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-fg">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Mini Wireframe Visual Illustration */}
                <div className="mt-3 flex h-14 w-full items-center gap-1.5 rounded-xl border border-subtle bg-surface/80 p-2">
                  {layout.id === 'grid' && (
                    <div className="grid h-full w-full grid-cols-3 gap-1.5">
                      <div className="rounded bg-accent/30" />
                      <div className="rounded bg-accent/20" />
                      <div className="rounded bg-accent/20" />
                    </div>
                  )}
                  {layout.id === 'bento' && (
                    <div className="grid h-full w-full grid-cols-4 gap-1.5">
                      <div className="col-span-2 rounded bg-accent/35" />
                      <div className="rounded bg-accent/20" />
                      <div className="rounded bg-accent/20" />
                    </div>
                  )}
                  {layout.id === 'compact' && (
                    <div className="flex h-full w-full flex-col justify-between">
                      <div className="h-2.5 w-full rounded bg-accent/30" />
                      <div className="h-2.5 w-full rounded bg-accent/20" />
                      <div className="h-2.5 w-full rounded bg-accent/20" />
                    </div>
                  )}
                  {layout.id === 'showcase' && (
                    <div className="flex h-full w-full flex-col gap-1">
                      <div className="h-6 w-full rounded bg-accent/35" />
                      <div className="grid h-3 w-full grid-cols-4 gap-1">
                        <div className="rounded bg-accent/20" />
                        <div className="rounded bg-accent/20" />
                        <div className="rounded bg-accent/20" />
                        <div className="rounded bg-accent/20" />
                      </div>
                    </div>
                  )}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-fg-secondary">
                  {lang === 'ar' ? layout.descAr : layout.descEn}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. 6 Curated Color Themes */}
      <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Palette className="h-5 w-5 text-accent" />
          <h3 className="text-base font-extrabold text-fg">
            {lang === 'ar'
              ? 'السمات اللونية المعتمدة (6 ثيمات احترافية)'
              : 'Curated Color Themes (6 Live CSS Variable Themes)'}
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_CATALOG.map((theme) => {
            const selected = form.active_theme === theme.id;
            const isLive = settings.active_theme === theme.id;

            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSelectTheme(theme.id)}
                className={`flex flex-col items-start rounded-2xl border p-4 text-start transition-all ${
                  selected
                    ? 'border-accent bg-accent/10 shadow-glow-sm'
                    : 'border-subtle bg-elevated/45 hover:border-accent/40'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 shadow-sm"
                      style={{ backgroundColor: theme.bgPreview }}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: theme.accentPreview }}
                      />
                    </span>
                    <span className="text-sm font-black text-fg">
                      {lang === 'ar' ? theme.nameAr : theme.nameEn}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isLive && (
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                        LIVE
                      </span>
                    )}
                    {selected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-fg">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-2.5 text-xs text-fg-secondary">
                  {lang === 'ar' ? theme.descAr : theme.descEn}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Announcement Banner & Tagline */}
      <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-accent" />
            <h3 className="text-base font-extrabold text-fg">
              {lang === 'ar'
                ? 'شريط الإعلانات العلوي والشعار التعريفي'
                : 'Global Announcement Banner & Site Tagline'}
            </h3>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-fg">
            <input
              type="checkbox"
              checked={form.announcement_enabled}
              onChange={(e) =>
                setForm({ ...form, announcement_enabled: e.target.checked })
              }
              className="h-4 w-4 rounded accent-emerald-500"
            />
            <span>{lang === 'ar' ? 'تفعيل الشريط العلوي' : 'Enable Top Banner'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'نص الإعلان العلوي (عربي)' : 'Announcement Banner (Arabic)'}
            </label>
            <input
              type="text"
              dir="rtl"
              maxLength={300}
              value={form.announcement_text_ar}
              onChange={(e) => setForm({ ...form, announcement_text_ar: e.target.value })}
              className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'نص الإعلان العلوي (إنجليزي)' : 'Announcement Banner (English)'}
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={300}
              value={form.announcement_text_en}
              onChange={(e) => setForm({ ...form, announcement_text_en: e.target.value })}
              className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'الشعار التعريفي للمنصة (عربي)' : 'Site Tagline (Arabic)'}
            </label>
            <input
              type="text"
              dir="rtl"
              required
              maxLength={240}
              value={form.site_tagline_ar}
              onChange={(e) => setForm({ ...form, site_tagline_ar: e.target.value })}
              className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'الشعار التعريفي للمنصة (إنجليزي)' : 'Site Tagline (English)'}
            </label>
            <input
              type="text"
              dir="ltr"
              required
              maxLength={240}
              value={form.site_tagline_en}
              onChange={(e) => setForm({ ...form, site_tagline_en: e.target.value })}
              className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 4. Maintenance Mode Controls */}
      <section className="rounded-3xl border border-amber-500/30 bg-surface p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-amber-500" />
            <div>
              <h3 className="text-base font-extrabold text-fg">
                {lang === 'ar' ? 'وضع الصيانة الشامل' : 'Global Maintenance Mode'}
              </h3>
              <p className="text-xs text-fg-muted">
                {lang === 'ar'
                  ? 'يعرض شاشة صيانة احترافية للزوار بينما يتجاوزه المدير تلقائياً'
                  : 'Displays branded maintenance gate to visitors while Admins bypass automatically'}
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs font-extrabold text-amber-500">
            <input
              type="checkbox"
              checked={form.maintenance_mode}
              onChange={(e) => setForm({ ...form, maintenance_mode: e.target.checked })}
              className="h-4 w-4 rounded accent-amber-500"
            />
            <span>
              {lang === 'ar' ? 'تفعيل وضع الصيانة' : 'Enable Maintenance Mode'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'رسالة الصيانة (عربي)' : 'Maintenance Message (Arabic)'}
            </label>
            <textarea
              rows={2}
              dir="rtl"
              required
              value={form.maintenance_message_ar}
              onChange={(e) =>
                setForm({ ...form, maintenance_message_ar: e.target.value })
              }
              className="w-full rounded-xl border border-subtle bg-elevated p-3 text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'رسالة الصيانة (إنجليزي)' : 'Maintenance Message (English)'}
            </label>
            <textarea
              rows={2}
              dir="ltr"
              required
              value={form.maintenance_message_en}
              onChange={(e) =>
                setForm({ ...form, maintenance_message_en: e.target.value })
              }
              className="w-full rounded-xl border border-subtle bg-elevated p-3 text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 5. Footer Social Links (HTTPS Enforced) */}
      <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Share2 className="h-5 w-5 text-accent" />
          <h3 className="text-base font-extrabold text-fg">
            {lang === 'ar'
              ? 'روابط التواصل الاجتماعي في الفوتر (HTTPS فقط)'
              : 'Footer Social Links (Strict HTTPS Only)'}
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">YouTube</label>
            <input
              type="url"
              dir="ltr"
              placeholder="https://youtube.com/@..."
              value={form.social_youtube}
              onChange={(e) => setForm({ ...form, social_youtube: e.target.value })}
              className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2 font-mono text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">Discord</label>
            <input
              type="url"
              dir="ltr"
              placeholder="https://discord.gg/..."
              value={form.social_discord}
              onChange={(e) => setForm({ ...form, social_discord: e.target.value })}
              className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2 font-mono text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">Telegram</label>
            <input
              type="url"
              dir="ltr"
              placeholder="https://t.me/..."
              value={form.social_telegram}
              onChange={(e) => setForm({ ...form, social_telegram: e.target.value })}
              className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2 font-mono text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">X (Twitter)</label>
            <input
              type="url"
              dir="ltr"
              placeholder="https://x.com/..."
              value={form.social_x}
              onChange={(e) => setForm({ ...form, social_x: e.target.value })}
              className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2 font-mono text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-fg-secondary">GitHub</label>
            <input
              type="url"
              dir="ltr"
              placeholder="https://github.com/..."
              value={form.social_github}
              onChange={(e) => setForm({ ...form, social_github: e.target.value })}
              className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2 font-mono text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </section>
    </form>
  );
};
