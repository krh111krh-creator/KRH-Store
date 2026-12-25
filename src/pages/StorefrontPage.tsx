import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { PackageSearch, ShieldCheck, Eye, Sparkles, Loader2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { toSafeUserErrorMessage } from '../lib/security';
import { fetchPublishedApps, triggerVerifiedDownload } from '../services/appService';
import type {
  AppCategoryFilter,
  AppItem,
  FileFormatFilter,
  SortOption,
} from '../types/database';
import { Header } from '../components/common/Header';
import { AnnouncementBar } from '../components/common/AnnouncementBar';
import { Footer } from '../components/common/Footer';
import { ConfigSetupBanner } from '../components/common/ConfigSetupBanner';
import { FilterBar } from '../components/storefront/FilterBar';
import { GridLayout } from '../components/storefront/GridLayout';
import { BentoLayout } from '../components/storefront/BentoLayout';
import { CompactLayout } from '../components/storefront/CompactLayout';
import { ShowcaseLayout } from '../components/storefront/ShowcaseLayout';

export const StorefrontPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const {
    settings,
    effectiveLayout,
    previewLayout,
    previewTheme,
    setPreviewLayout,
    setPreviewTheme,
  } = useSiteSettings();
  const { isAdmin, favoriteAppIds } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get('q') ?? '');
  const [selectedFormat, setSelectedFormat] = useState<FileFormatFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<AppCategoryFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState<boolean>(false);

  const loadApps = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchPublishedApps();
      setApps(list);
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setLoading(false);
    }
  }, [lang, showToast]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = apps.filter((app) => {
      if (showFavoritesOnly && !favoriteAppIds.has(app.id)) {
        return false;
      }
      if (selectedFormat !== 'all' && app.file_format !== selectedFormat) {
        return false;
      }
      if (selectedCategory !== 'all' && app.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = `${app.title} ${app.slug} ${app.short_description} ${app.target_audience} ${app.tagline} ${app.description} ${app.developer} ${app.file_format}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'most_downloaded') {
        return b.downloads - a.downloads;
      }
      if (sortBy === 'highest_rated') {
        if (b.rating_avg !== a.rating_avg) return b.rating_avg - a.rating_avg;
        return b.rating_count - a.rating_count;
      }
      return new Date(b.release_date).getTime() - new Date(a.release_date).getTime();
    });
  }, [
    apps,
    searchQuery,
    selectedFormat,
    selectedCategory,
    sortBy,
    showFavoritesOnly,
    favoriteAppIds,
  ]);

  const handleQuickDownload = async (app: AppItem) => {
    try {
      const newCount = await triggerVerifiedDownload(app);
      setApps((prev) =>
        prev.map((item) =>
          item.id === app.id ? { ...item, downloads: newCount } : item
        )
      );
      showToast(
        lang === 'ar'
          ? `بدأ تحميل ${app.title} (.${app.file_format.toUpperCase()})`
          : `Starting verified download for ${app.title}`,
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    }
  };

  const tagline =
    lang === 'ar' ? settings.site_tagline_ar : settings.site_tagline_en;

  return (
    <div className="flex min-h-screen flex-col bg-base text-fg">
      <AnnouncementBar />
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        showFavoritesOnly={showFavoritesOnly}
        onToggleFavoritesOnly={() => setShowFavoritesOnly((prev) => !prev)}
      />

      {/* Admin Live Preview Banner */}
      {isAdmin && (previewLayout || previewTheme) && (
        <div className="border-b border-accent/35 bg-accent/15 px-4 py-2 text-xs">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-accent">
              <Eye className="h-4 w-4" />
              {lang === 'ar'
                ? 'وضع المعاينة الحية للمدير مفعّل (لم يتم النشر للزوار بعد)'
                : 'Admin Live Preview Active (not yet published to visitors)'}
            </span>
            <div className="flex items-center gap-2">
              <Link
                to="/admin?tab=appearance"
                className="rounded-lg bg-accent px-3 py-1 font-extrabold text-accent-fg"
              >
                {lang === 'ar' ? 'العودة لاستوديو المظهر' : 'Return to Studio'}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setPreviewLayout(null);
                  setPreviewTheme(null);
                }}
                className="rounded-lg border border-subtle bg-surface px-2.5 py-1 font-bold text-fg-secondary hover:text-fg"
              >
                {lang === 'ar' ? 'إنهاء المعاينة' : 'Exit Preview'}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {/* Hero Intro Strip */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-extrabold text-accent">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>SHA-256 VERIFIED RELEASES • APK / EXE / MSI</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-fg sm:text-3xl">
              {lang === 'ar' ? 'متجر إصدارات KRH الرسمي' : 'KRH Official Release Hub'}
            </h1>
            <p className="mt-1 text-sm text-fg-secondary">{tagline}</p>
          </div>

          {isAdmin && apps.length === 0 && isSupabaseConfigured && !loading && (
            <Link
              to="/admin?tab=apps"
              className="inline-flex items-center gap-2 rounded-2xl bg-accent px-5 py-3 text-xs font-black text-accent-fg shadow-glow-sm hover:bg-accent-hover transition-all"
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {lang === 'ar' ? 'نشر أول تطبيق أو لعبة' : 'Publish First Release'}
              </span>
            </Link>
          )}
        </div>

        {!isSupabaseConfigured && <ConfigSetupBanner />}

        <FilterBar
          selectedFormat={selectedFormat}
          onFormatChange={setSelectedFormat}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          sortBy={sortBy}
          onSortChange={setSortBy}
          totalResults={filteredApps.length}
        />

        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-subtle bg-surface py-24">
            <Loader2 className="h-9 w-9 animate-spin text-accent" />
            <p className="mt-3 text-sm font-semibold text-fg-muted">
              {lang === 'ar' ? 'جاري تحميل الإصدارات الموثقة...' : 'Loading verified catalog...'}
            </p>
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-subtle bg-surface px-6 py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-elevated text-accent">
              <PackageSearch className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-extrabold text-fg">
              {apps.length === 0 ? t.emptyCatalogTitle : t.noAppsFoundTitle}
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-fg-secondary">
              {apps.length === 0 ? t.emptyCatalogDesc : t.noAppsFoundDesc}
            </p>
            {apps.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedFormat('all');
                  setSelectedCategory('all');
                  setShowFavoritesOnly(false);
                }}
                className="mt-5 rounded-xl bg-accent px-5 py-2.5 text-xs font-extrabold text-accent-fg hover:bg-accent-hover transition-colors"
              >
                {t.resetFilters}
              </button>
            )}
          </div>
        ) : (
          <>
            {effectiveLayout === 'grid' && (
              <GridLayout apps={filteredApps} onQuickDownload={(app) => void handleQuickDownload(app)} />
            )}
            {effectiveLayout === 'bento' && (
              <BentoLayout apps={filteredApps} onQuickDownload={(app) => void handleQuickDownload(app)} />
            )}
            {effectiveLayout === 'compact' && (
              <CompactLayout apps={filteredApps} onQuickDownload={(app) => void handleQuickDownload(app)} />
            )}
            {effectiveLayout === 'showcase' && (
              <ShowcaseLayout apps={filteredApps} onQuickDownload={(app) => void handleQuickDownload(app)} />
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};
