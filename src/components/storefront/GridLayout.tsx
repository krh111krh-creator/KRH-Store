import React from 'react';
import { Link } from 'react-router-dom';
import { Download, ShieldCheck, Sparkles, HardDrive, ArrowUpRight } from 'lucide-react';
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

export const GridLayout: React.FC<LayoutProps> = ({ apps, onQuickDownload }) => {
  const { lang, t } = useLanguage();

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {apps.map((app) => {
        const safeCover = sanitizeHttpsUrl(app.cover_url);
        const safeIcon = sanitizeHttpsUrl(app.icon_url);

        return (
          <article
            key={app.id}
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-subtle bg-surface shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent/45 hover:shadow-glow-sm"
          >
            {/* Cover Thumbnail */}
            <Link to={`/app/${app.id}`} className="relative block aspect-[16/9] overflow-hidden bg-elevated">
              {safeCover && (
                <img
                  src={safeCover}
                  alt={app.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

              <div className="absolute start-3 top-3 flex flex-wrap items-center gap-1.5">
                <FormatBadge format={app.file_format} />
                {app.is_featured && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-accent/40 bg-accent/90 px-2 py-0.5 text-[11px] font-extrabold text-accent-fg shadow-sm">
                    <Sparkles className="h-3 w-3" />
                    {t.featuredBadge}
                  </span>
                )}
              </div>

              {app.is_verified && (
                <div
                  title={t.verifiedSafe}
                  className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-black/60 px-2 py-0.5 text-[10px] font-bold text-emerald-400 backdrop-blur-md"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>SHA-256</span>
                </div>
              )}

              <div className="absolute bottom-3 start-3 end-3 flex items-end justify-between gap-2">
                <span className="rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
                  {getCategoryLabel(app.category, lang)}
                </span>
                <span dir="ltr" className="font-mono text-[11px] font-semibold text-white/90">
                  v{app.version}
                </span>
              </div>
            </Link>

            {/* Body */}
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start gap-3.5">
                {safeIcon ? (
                  <img
                    src={safeIcon}
                    alt={app.title}
                    loading="lazy"
                    className="h-14 w-14 shrink-0 rounded-2xl border border-subtle bg-elevated object-cover shadow-sm"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-subtle bg-elevated font-black text-accent">
                    KRH
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/app/${app.id}`}
                    className="block truncate text-base font-extrabold text-fg group-hover:text-accent transition-colors"
                  >
                    {app.title}
                  </Link>
                  <p className="truncate text-xs font-medium text-fg-muted">{app.developer}</p>
                  <div className="mt-1.5">
                    <StarRating
                      value={app.rating_avg}
                      showNumeric
                      count={app.rating_count}
                    />
                  </div>
                </div>
              </div>

              <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-fg-secondary">
                {app.short_description || app.tagline || app.description}
              </p>

              {/* Meta Footer */}
              <div className="mt-4 flex items-center justify-between border-t border-subtle pt-3.5 text-xs text-fg-muted">
                <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                  <HardDrive className="h-3.5 w-3.5 text-accent" />
                  {app.file_size}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Download className="h-3.5 w-3.5 text-accent" />
                  {app.downloads.toLocaleString()} {t.downloadsCount}
                </span>
              </div>

              {/* Actions */}
              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onQuickDownload(app)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-extrabold text-accent-fg shadow-sm hover:bg-accent-hover transition-all"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t.downloadNow}</span>
                </button>
                <Link
                  to={`/app/${app.id}`}
                  aria-label={t.details}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-xs font-bold text-fg hover:border-accent/50 hover:text-accent transition-colors"
                >
                  <span>{t.details}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};
