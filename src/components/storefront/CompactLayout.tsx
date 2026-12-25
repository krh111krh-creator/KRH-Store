import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Copy, Check, ShieldCheck, ExternalLink } from 'lucide-react';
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

export const CompactLayout: React.FC<LayoutProps> = ({ apps, onQuickDownload }) => {
  const { lang, t } = useLanguage();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopySha = async (appId: string, sha: string) => {
    try {
      await navigator.clipboard.writeText(sha);
      setCopiedId(appId);
      window.setTimeout(() => {
        setCopiedId((current) => (current === appId ? null : current));
      }, 2000);
    } catch {
      // Clipboard blocked fallback
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-subtle bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-start text-sm">
          <thead>
            <tr className="border-b border-subtle bg-elevated/80 text-[11px] font-extrabold uppercase tracking-wider text-fg-muted">
              <th className="px-4 py-3.5 text-start">
                {lang === 'ar' ? 'الإصدار / المطور' : 'Release / Publisher'}
              </th>
              <th className="px-3 py-3.5 text-start">{t.version}</th>
              <th className="px-3 py-3.5 text-start">{t.format}</th>
              <th className="px-3 py-3.5 text-start">{t.fileSize}</th>
              <th className="px-3 py-3.5 text-start">SHA-256</th>
              <th className="px-3 py-3.5 text-start">{t.downloadsCount}</th>
              <th className="px-4 py-3.5 text-end">
                {lang === 'ar' ? 'الإجراء' : 'Action'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {apps.map((app) => {
              const safeIcon = sanitizeHttpsUrl(app.icon_url);
              const isCopied = copiedId === app.id;

              return (
                <tr
                  key={app.id}
                  className="group transition-colors hover:bg-elevated/45"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      {safeIcon ? (
                        <img
                          src={safeIcon}
                          alt={app.title}
                          loading="lazy"
                          className="h-10 w-10 shrink-0 rounded-xl border border-subtle bg-elevated object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-elevated text-xs font-black text-accent">
                          KRH
                        </div>
                      )}
                      <div className="min-w-0">
                        <Link
                          to={`/app/${app.id}`}
                          className="flex items-center gap-1.5 font-extrabold text-fg group-hover:text-accent transition-colors"
                        >
                          <span className="truncate max-w-[200px] sm:max-w-[260px]">
                            {app.title}
                          </span>
                          {app.is_verified && (
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          )}
                        </Link>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-fg-muted">
                          <span>{getCategoryLabel(app.category, lang)}</span>
                          <span>•</span>
                          <span className="truncate max-w-[140px]">{app.developer}</span>
                          <span>•</span>
                          <StarRating value={app.rating_avg} showNumeric />
                        </div>
                        {(app.short_description || app.tagline || app.description) && (
                          <p className="mt-1 line-clamp-1 max-w-xs text-[11px] text-fg-secondary">
                            {app.short_description || app.tagline || app.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs font-bold text-fg-secondary" dir="ltr">
                    v{app.version}
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5">
                    <FormatBadge format={app.file_format} />
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs font-semibold text-fg" dir="ltr">
                    {app.file_size}
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5">
                    <button
                      type="button"
                      onClick={() => void handleCopySha(app.id, app.sha256)}
                      title={app.sha256}
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-elevated px-2.5 py-1 font-mono text-[11px] text-fg-secondary hover:border-accent/40 hover:text-fg transition-colors"
                    >
                      <span>
                        {app.sha256.slice(0, 8)}…{app.sha256.slice(-6)}
                      </span>
                      {isCopied ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3 text-fg-muted" />
                      )}
                    </button>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs font-bold text-fg-secondary">
                    {app.downloads.toLocaleString()}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/app/${app.id}`}
                        title={t.details}
                        className="inline-flex items-center justify-center rounded-lg border border-subtle bg-elevated p-2 text-fg-secondary hover:border-accent/50 hover:text-fg transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => onQuickDownload(app)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-extrabold text-accent-fg hover:bg-accent-hover transition-colors"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{t.downloadNow}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
