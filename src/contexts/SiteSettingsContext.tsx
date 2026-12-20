import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { SiteSettings, StoreLayout, ThemeId } from '../types/database';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  active_layout: 'grid',
  active_theme: 'cyber-emerald',
  site_tagline_ar: 'منصتك الموثوقة لتحميل التطبيقات والألعاب والأدوات المفحوصة أمنياً ببصمة SHA-256',
  site_tagline_en: 'Your trusted platform for SHA-256 security-verified Apps, Games & Tools',
  announcement_text_ar:
    'مرحباً بكم في منصة KRH الرسمية — جميع الإصدارات مفحوصة وموثقة ببصمة SHA-256 الأمنية!',
  announcement_text_en:
    'Welcome to KRH Official Platform — Every release is verified with cryptographic SHA-256 checksums!',
  announcement_enabled: true,
  maintenance_mode: false,
  maintenance_message_ar:
    'نقوم حالياً بإجراء صيانة دورية وتحديث الخوادم. سنعود للعمل قريباً جداً!',
  maintenance_message_en:
    'We are performing scheduled maintenance and upgrading our servers. We will be right back!',
  social_youtube: '',
  social_discord: '',
  social_telegram: '',
  social_x: '',
  social_github: '',
  updated_at: new Date().toISOString(),
};

interface SiteSettingsContextValue {
  settings: SiteSettings;
  effectiveTheme: ThemeId;
  effectiveLayout: StoreLayout;
  previewTheme: ThemeId | null;
  previewLayout: StoreLayout | null;
  setPreviewTheme: (theme: ThemeId | null) => void;
  setPreviewLayout: (layout: StoreLayout | null) => void;
  refreshSettings: () => Promise<void>;
  applyPublishedSettingsLocally: (next: SiteSettings) => void;
  loadingSettings: boolean;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | undefined>(undefined);

export const SiteSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [previewTheme, setPreviewTheme] = useState<ThemeId | null>(null);
  const [previewLayout, setPreviewLayout] = useState<StoreLayout | null>(null);
  const [loadingSettings, setLoadingSettings] = useState<boolean>(isSupabaseConfigured);

  const refreshSettings = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoadingSettings(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (!error && data) {
        setSettings(data as SiteSettings);
      }
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    void refreshSettings();

    if (!isSupabaseConfigured) {
      return;
    }

    const channel = supabase
      .channel('krh_site_settings_live')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'site_settings',
          filter: 'id=eq.1',
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object' && 'active_theme' in payload.new) {
            setSettings(payload.new as SiteSettings);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [refreshSettings]);

  const effectiveTheme: ThemeId = previewTheme ?? settings.active_theme;
  const effectiveLayout: StoreLayout = previewLayout ?? settings.active_layout;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        effectiveTheme === 'clean-slate' ? '#f5f8fc' : '#080b0e'
      );
    }
  }, [effectiveTheme]);

  const applyPublishedSettingsLocally = useCallback((next: SiteSettings) => {
    setSettings(next);
    setPreviewTheme(null);
    setPreviewLayout(null);
  }, []);

  const value = useMemo<SiteSettingsContextValue>(
    () => ({
      settings,
      effectiveTheme,
      effectiveLayout,
      previewTheme,
      previewLayout,
      setPreviewTheme,
      setPreviewLayout,
      refreshSettings,
      applyPublishedSettingsLocally,
      loadingSettings,
    }),
    [
      settings,
      effectiveTheme,
      effectiveLayout,
      previewTheme,
      previewLayout,
      refreshSettings,
      applyPublishedSettingsLocally,
      loadingSettings,
    ]
  );

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
};

export function useSiteSettings(): SiteSettingsContextValue {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) {
    throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  }
  return ctx;
}
