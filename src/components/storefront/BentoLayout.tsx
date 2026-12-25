import React from 'react';
import { Link } from 'react-router-dom';
import { Download, ShieldCheck, Sparkles, HardDrive, Cpu, ArrowUpRight } from 'lucide-react';
import type { AppItem } from '../../types/database';
import { useLanguage } from '../../contexts/LanguageContext';
import { getCategoryLabel } from '../../i18n/translations';
import { FormatBadge } from '../common/FormatBadge';
import { StarRating } from '../common/StarRating';
import { sanitizeHttpsUrl } from '../../lib/security';

interface LayoutProps {
  apps: AppItem[];
  onQuickDownload: (app: AppItem) => void;
}

export const BentoLayout: React.FC<LayoutProps> = ({ apps, onQuickDownload }) => {
  const { lang, t } = useLanguage();

  if (apps.length === 0) return null;

  // Pick first featured app (or newest app) as the Asymmetric Bento Spotlight Tile
  const spotlightIndex = Math.max(
    0,
    apps.findIndex((item) => item.is_featured)
  );
  const spotlight = apps[spotlightIndex];
  const secondaryApps = apps.filter((_, idx) => idx !== spotlightIndex);

  const spotlightCover = sanitizeHttpsUrl(spotlight.cover_url);
  const spotlightIcon = sanitizeHttpsUrl(spotlight.icon_url);

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
      {/* Large Spotlight Tile (2x2 on Desktop) */}
      <article className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-accent/35 bg-surface shadow-glow-sm md:col-span-2 lg:col-span-2 lg:row-span-2">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-elevated lg:aspect-auto lg:h-64">
          {spotlightCover && (
            <img
              src={spotlightCover}
              alt={spotlight.title}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

          <div className="absolute start-4 top-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1 text-xs font-black text-accent-fg shadow-md">
              <Sparkles className="h-3.5 w-3.5" />
              {t.featuredBadge}
            </span>
            <FormatBadge format={spotlight.file_format} size="md" showPlatform />
          </div>

          <div className="absolute bottom-4 start-4 end-4 flex items-end gap-4">
            {spotlightIcon && (
              <img
                src={spotlightIcon}
                alt={spotlight.title}
                className="h-16 w-16 shrink-0 rounded-2xl border-2 border-white/20 bg-elevated object-cover shadow-xl sm:h-20 sm:w-20"
              />
            )}
            <div className="min-w-0 flex-1 text-white">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                {getCategoryLabel(spotlight.category, lang)} • v{spotlight.version}
              </span>
              <Link
                to={`/app/${spotlight.id}`}
                className="mt-0.5 block truncate text-xl font-black sm:text-2xl hover:underline"
              >
                {spotlight.title}
              </Link>
              <p className="truncate text-xs text-white/75">{spotlight.developer}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-6">
          <div>
            <p className="line-clamp-3 text-sm leading-relaxed text-fg-secondary">
              {spotlight.short_description || spotlight.tagline || spotlight.description}
            </p>

            {/* Technical Bento Pills */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-subtle bg-elevated/70 p-2.5">
                <span className="block text-[10px] font-bold text-fg-muted">{t.fileSize}</span>
                <span dir="ltr" className="mt-0.5 flex items-center gap-1 font-mono text-xs font-bold text-fg">
                  <HardDrive className="h-3.5 w-3.5 text-accent" />
                  {spotlight.file_size}
                </span>
              </div>
              <div className="rounded-xl border border-subtle bg-elevated/70 p-2.5">
                <span className="block text-[10px] font-bold text-fg-muted">{t.reqOs}</span>
                <span className="mt-0.5 flex items-center gap-1 truncate text-xs font-bold text-fg">
                  <Cpu className="h-3.5 w-3.5 shrink-0 text-accent" />
                  <span className="truncate">{spotlight.req_os}</span>
                </span>
              </div>
              <div className="col-span-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5 sm:col-span-1">
                <span className="block text-[10px] font-bold text-emerald-500">SHA-256</span>
                <span dir="ltr" className="mt-0.5 flex items-center gap-1 truncate font-mono text-[11px] font-semibold text-emerald-500">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  {spotlight.sha256.slice(0, 10)}…
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-4">
            <div className="flex items-center gap-3">
              <StarRating
                value={spotlight.rating_avg}
                size="md"
                showNumeric
                count={spotlight.rating_count}
              />
              <span className="text-xs font-bold text-fg-muted">
                • {spotlight.downloads.toLocaleString()} {t.downloadsCount}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onQuickDownload(spotlight)}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-extrabold text-accent-fg shadow-glow-sm hover:bg-accent-hover transition-all"
              >
                <Download className="h-4 w-4" />
                <span>{t.downloadNow}</span>
              </button>
              <Link
                to={`/app/${spotlight.id}`}
                className="inline-flex items-center gap-1 rounded-xl border border-subtle bg-elevated px-4 py-2.5 text-xs font-bold text-fg hover:border-accent/50 transition-colors"
              >
                <span>{t.details}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </article>

      {/* Structured Secondary Bento Tiles */}
      {secondaryApps.map((app, index) => {
        const safeIcon = sanitizeHttpsUrl(app.icon_url);
        const safeCover = sanitizeHttpsUrl(app.cover_url);
        const isWideTile = index === 0 || (index > 2 && index % 5 === 0);

        return (
          <article
            key={app.id}
            className={`group flex flex-col justify-between overflow-hidden rounded-3xl border border-subtle bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-accent/45 hover:shadow-md ${
              isWideTile ? 'md:col-span-2' : 'md:col-span-1'
            }`}
          >
            <div>
              {isWideTile && safeCover && (
                <Link
                  to={`/app/${app.id}`}
                  className="mb-4 block h-32 w-full overflow-hidden rounded-2xl bg-elevated"
                >
                  <img
                    src={safeCover}
                    alt={app.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
              )}

              <div className="flex items-start justify-between gap-2">
                <FormatBadge format={app.file_format} />
                <span className="text-[11px] font-bold text-fg-muted">
                  {getCategoryLabel(app.category, lang)}
                </span>
              </div>

              <div className="mt-3.5 flex items-center gap-3">
                {safeIcon && (
                  <img
                    src={safeIcon}
                    alt={app.title}
                    loading="lazy"
                    className="h-12 w-12 shrink-0 rounded-2xl border border-subtle bg-elevated object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/app/${app.id}`}
                    className="block truncate text-sm font-extrabold text-fg group-hover:text-accent transition-colors"
                  >
                    {app.title}
                  </Link>
                  <span dir="ltr" className="font-mono text-[11px] text-fg-muted">
                    v{app.version} • {app.file_size}
                  </span>
                </div>
              </div>

              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-fg-secondary">
                {app.short_description || app.tagline || app.description}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-subtle pt-3">
              <StarRating value={app.rating_avg} showNumeric />
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/app/${app.id}`}
                  className="rounded-lg border border-subtle bg-elevated px-2.5 py-1.5 text-[11px] font-bold text-fg-secondary hover:text-fg transition-colors"
                >
                  {t.details}
                </Link>
                <button
                  type="button"
                  onClick={() => onQuickDownload(app)}
                  aria-label={`${t.downloadNow} ${app.title}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-[11px] font-extrabold text-accent-fg hover:bg-accent-hover transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{lang === 'ar' ? 'تحميل' : 'Get'}</span>
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};
