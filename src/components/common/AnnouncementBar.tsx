import React, { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteSettings } from '../../contexts/SiteSettingsContext';

const DISMISS_STORAGE_KEY = 'krh_dismissed_announcement';

export const AnnouncementBar: React.FC = () => {
  const { lang } = useLanguage();
  const { settings } = useSiteSettings();
  const [dismissedText, setDismissedText] = useState<string>('');

  const text =
    lang === 'ar'
      ? settings.announcement_text_ar?.trim()
      : settings.announcement_text_en?.trim();

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(DISMISS_STORAGE_KEY);
      if (saved) setDismissedText(saved);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  if (!settings.announcement_enabled || !text || dismissedText === text) {
    return null;
  }

  const handleDismiss = () => {
    setDismissedText(text);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, text);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="relative border-b border-accent/25 bg-accent/10 px-4 py-2 text-fg">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex flex-1 items-center justify-center gap-2 text-center text-xs font-semibold sm:text-sm">
          <Sparkles className="h-4 w-4 shrink-0 text-accent" />
          <span>{text}</span>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={lang === 'ar' ? 'إغلاق الإعلان' : 'Dismiss announcement'}
          className="rounded-lg p-1 text-fg-secondary hover:bg-elevated hover:text-fg transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
