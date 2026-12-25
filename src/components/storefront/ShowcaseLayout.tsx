import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Sparkles,
  ShieldCheck,
  Gamepad2,
  AppWindow,
  Wrench,
  ArrowUpRight,
  HardDrive,
} from 'lucide-react';
import type { AppCategory, AppItem } from '../../types/database';
import { useLanguage } from '../../contexts/LanguageContext';
import { getCategoryLabel } from '../../i18n/translations';
import { FormatBadge } from '../common/FormatBadge';
import { StarRating } from '../common/StarRating';
import { sanitizeHttpsUrl } from '../../lib/security';

interface LayoutProps {
  apps: AppItem[];
  onQuickDownload: (app: AppItem) => void;
}

export const ShowcaseLayout: React.FC<LayoutProps> = ({ apps, onQuickDownload }) => {
  const { lang, t } = useLanguage();

  const heroPool = useMemo(() => {
    const featured = apps.filter((a) => a.is_featured);
    return (featured.length > 0 ? featured : apps).slice(0, 5);
  }, [apps]);

  const [activeHeroIdx, setActiveHeroIdx] = useState(0);
  const hero = heroPool[activeHeroIdx] ?? heroPool[0];

  const grouped = useMemo(() => {
    const categories: Array<{
      cat: AppCategory;
      Icon: React.ComponentType<{ className?: string }>;
      items: AppItem[];
    }> = [
      {
        cat: 'Games',
        Icon: Gamepad2,
        items: apps.filter((a) => a.category === 'Games'),
      },
      {
        cat: 'Apps',
        Icon: AppWindow,
        items: apps.filter((a) => a.category === 'Apps'),
      },
      {
        cat: 'Tools',
        Icon: Wrench,
        items: apps.filter((a) => a.category === 'Tools'),
      },
    ];
    return categories.filter((section) => section.items.length > 0);
  }, [apps]);

  if (!hero) return null;

  const heroCover = sanitizeHttpsUrl(hero.cover_url);
  const heroIcon = sanitizeHttpsUrl(hero.icon_url);

  return (
    <div className="space-y-10">
      {/* Full-Width Gaming Hero Spotlight Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-accent/35 bg-surface shadow-glow">
        <div className="relative min-h-[360px] w-full sm:min-h-[420px]">
          {heroCover && (
            <img
              src={heroCover}
              alt={hero.title}
              className="absolute inset-0 h-full w-full object-cover opacity-55 transition-all duration-700"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/25" />

          <div className="relative z-10 flex min-h-[360px] flex-col justify-end p-6 sm:min-h-[420px] sm:p-10">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1 text-xs font-black text-accent-fg shadow-md">
                <Sparkles className="h-3.5 w-3.5" />
                {t.featuredBadge}
              </span>
              <FormatBadge format={hero.file_format} size="md" showPlatform />
              {hero.is_verified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 backdrop-blur-md">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {t.verifiedSafe}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-start gap-4 max-w-2xl">
                {heroIcon && (
                  <img
                    src={heroIcon}
                    alt={hero.title}
                    className="hidden h-20 w-20 shrink-0 rounded-2xl border-2 border-white/20 bg-elevated object-cover shadow-2xl sm:block"
                  />
                )}
                <div className="text-white">
                  <h2 className="text-2xl font-black tracking-tight sm:text-4xl">
                    {hero.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/80 sm:text-base">
                    {hero.short_description || hero.tagline || hero.description}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-white/75">
                    <StarRating
                      value={hero.rating_avg}
                      showNumeric
                      count={hero.rating_count}
                    />
                    <span dir="ltr" className="font-mono font-bold">
                      v{hero.version} • {hero.file_size}
                    </span>
                    <span>
                      {hero.downloads.toLocaleString()} {t.downloadsCount}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onQuickDownload(hero)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-accent px-6 py-3.5 text-sm font-black text-accent-fg shadow-glow hover:bg-accent-hover transition-all"
                >
                  <Download className="h-4 w-4" />
                  <span>{t.downloadNow}</span>
                </button>
                <Link
                  to={`/app/${hero.id}`}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white backdrop-blur-md hover:bg-white/20 transition-colors"
                >
                  <span>{t.details}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Spotlight Selector Thumbnails */}
            {heroPool.length > 1 && (
              <div className="mt-6 flex items-center gap-2 overflow-x-auto pt-2 no-scrollbar">
                {heroPool.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveHeroIdx(idx)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                      idx === activeHeroIdx
                        ? 'border-accent bg-accent/25 text-white'
                        : 'border-white/15 bg-black/45 text-white/70 hover:text-white'
                    }`}
                  >
                    <span className="max-w-[130px] truncate">{item.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Categorized Horizontal Carousels (Games, Apps, Tools) */}
      {grouped.map(({ cat, Icon, items }) => (
        <section key={cat} className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/35 bg-accent/15 text-accent">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-fg">
                  {getCategoryLabel(cat, lang)}
                </h3>
                <p className="text-xs text-fg-muted">
                  {items.length}{' '}
                  {lang === 'ar' ? 'إصدار متوفر للتحميل المباشر' : 'verified releases ready'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-3 pt-1 no-scrollbar snap-x">
            {items.map((app) => {
              const safeCover = sanitizeHttpsUrl(app.cover_url);
              const safeIcon = sanitizeHttpsUrl(app.icon_url);

              return (
                <article
                  key={app.id}
                  className="group flex w-72 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-subtle bg-surface transition-all hover:-translate-y-1 hover:border-accent/45 hover:shadow-glow-sm sm:w-80"
                >
                  <Link
                    to={`/app/${app.id}`}
                    className="relative block aspect-[16/9] overflow-hidden bg-elevated"
                  >
                    {safeCover && (
                      <img
                        src={safeCover}
                        alt={app.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute start-2.5 top-2.5">
                      <FormatBadge format={app.file_format} />
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="flex items-center gap-3">
                      {safeIcon && (
                        <img
                          src={safeIcon}
                          alt={app.title}
                          loading="lazy"
                          className="h-11 w-11 shrink-0 rounded-xl border border-subtle bg-elevated object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/app/${app.id}`}
                          className="block truncate text-sm font-extrabold text-fg group-hover:text-accent transition-colors"
                        >
                          {app.title}
                        </Link>
                        <div className="mt-0.5 flex items-center gap-2">
                          <StarRating value={app.rating_avg} showNumeric />
                        </div>
                      </div>
                    </div>

                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-fg-secondary">
                      {app.short_description || app.tagline || app.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-subtle pt-3">
                      <span dir="ltr" className="inline-flex items-center gap-1 font-mono text-[11px] text-fg-muted">
                        <HardDrive className="h-3 w-3 text-accent" />
                        {app.file_size}
                      </span>
                      <button
                        type="button"
                        onClick={() => onQuickDownload(app)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs font-extrabold text-accent-fg hover:bg-accent-hover transition-colors"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{t.downloadNow}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};
