import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Maximize2, Images } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { sanitizeHttpsUrl } from '../../lib/security';

interface ScreenshotLightboxProps {
  screenshots: string[];
  appTitle: string;
}

export const ScreenshotLightbox: React.FC<ScreenshotLightboxProps> = ({
  screenshots,
  appTitle,
}) => {
  const { t } = useLanguage();
  const validShots = screenshots
    .map((url) => sanitizeHttpsUrl(url))
    .filter((url): url is string => url !== null);

  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    if (openIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenIndex(null);
      } else if (e.key === 'ArrowRight') {
        setOpenIndex((prev) =>
          prev === null ? null : (prev + 1) % validShots.length
        );
      } else if (e.key === 'ArrowLeft') {
        setOpenIndex((prev) =>
          prev === null ? null : (prev - 1 + validShots.length) % validShots.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openIndex, validShots.length]);

  if (validShots.length === 0) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-fg">
          <Images className="h-5 w-5 text-accent" />
          <span>{t.screenshotsTitle}</span>
        </h2>
        <span className="font-mono text-xs text-fg-muted">
          {validShots.length} / 6
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {validShots.map((url, idx) => (
          <button
            key={`${url}-${idx}`}
            type="button"
            onClick={() => setOpenIndex(idx)}
            className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-subtle bg-elevated focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <img
              src={url}
              alt={`${appTitle} screenshot ${idx + 1}`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/45 group-hover:opacity-100">
              <span className="rounded-xl bg-black/70 p-2 text-white backdrop-blur-sm">
                <Maximize2 className="h-4 w-4" />
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {openIndex !== null && validShots[openIndex] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setOpenIndex(null)}
            aria-label="Close lightbox"
            className="absolute end-5 top-5 rounded-xl bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>

          {validShots.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setOpenIndex((openIndex - 1 + validShots.length) % validShots.length)
                }
                aria-label="Previous screenshot"
                className="absolute left-4 rounded-2xl bg-white/10 p-3 text-white hover:bg-white/25 transition-colors"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => setOpenIndex((openIndex + 1) % validShots.length)}
                aria-label="Next screenshot"
                className="absolute right-4 rounded-2xl bg-white/10 p-3 text-white hover:bg-white/25 transition-colors"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div className="max-h-[85vh] max-w-5xl overflow-hidden rounded-2xl border border-white/15 shadow-2xl">
            <img
              src={validShots[openIndex]}
              alt={`${appTitle} preview ${openIndex + 1}`}
              className="max-h-[82vh] w-auto object-contain"
            />
          </div>

          <div className="absolute bottom-5 rounded-full bg-white/10 px-4 py-1 font-mono text-xs font-bold text-white backdrop-blur-md" dir="ltr">
            {openIndex + 1} / {validShots.length}
          </div>
        </div>
      )}
    </section>
  );
};
