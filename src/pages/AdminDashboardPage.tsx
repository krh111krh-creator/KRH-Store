import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Package,
  Users,
  Palette,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { Header } from '../components/common/Header';
import { Footer } from '../components/common/Footer';
import { AdminRouteGuard } from '../components/admin/AdminRouteGuard';
import { AnalyticsTab } from '../components/admin/AnalyticsTab';
import { AppsManagerTab } from '../components/admin/AppsManagerTab';
import { UsersAuditTab } from '../components/admin/UsersAuditTab';
import { AppearanceStudioTab } from '../components/admin/AppearanceStudioTab';
import { ModerationTab } from '../components/admin/ModerationTab';

type AdminTabId = 'analytics' | 'apps' | 'users' | 'appearance' | 'moderation';

const VALID_TABS: ReadonlySet<AdminTabId> = new Set([
  'analytics',
  'apps',
  'users',
  'appearance',
  'moderation',
]);

export const AdminDashboardPage: React.FC = () => {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as AdminTabId) || 'analytics';
  const [activeTab, setActiveTab] = useState<AdminTabId>(
    VALID_TABS.has(initialTab) ? initialTab : 'analytics'
  );

  useEffect(() => {
    const paramTab = searchParams.get('tab') as AdminTabId | null;
    if (paramTab && VALID_TABS.has(paramTab) && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [searchParams, activeTab]);

  const handleSelectTab = (tab: AdminTabId) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const tabs: Array<{
    id: AdminTabId;
    labelAr: string;
    labelEn: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'analytics',
      labelAr: 'الإحصائيات والنظرة العامة',
      labelEn: 'Analytics & Overview',
      Icon: BarChart3,
    },
    {
      id: 'apps',
      labelAr: 'التطبيقات والألعاب',
      labelEn: 'Apps & Games Manager',
      Icon: Package,
    },
    {
      id: 'users',
      labelAr: 'المستخدمون وسجل الدخول',
      labelEn: 'Users & Login Audit',
      Icon: Users,
    },
    {
      id: 'appearance',
      labelAr: 'استوديو المظهر والإعدادات',
      labelEn: 'Appearance & Settings Studio',
      Icon: Palette,
    },
    {
      id: 'moderation',
      labelAr: 'البلاغات والإشراف',
      labelEn: 'Moderation & Reports',
      Icon: ShieldAlert,
    },
  ];

  return (
    <AdminRouteGuard>
      <div className="flex min-h-screen flex-col bg-base text-fg">
        <Header />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6">
          {/* Admin Control Header */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent/10 px-3 py-0.5 text-[11px] font-extrabold text-accent">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>RLS-PROTECTED ADMIN CONTROL CENTER</span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-fg sm:text-3xl">
                {lang === 'ar' ? 'لوحة تحكم إدارة منصة KRH' : 'KRH Executive Admin Panel'}
              </h1>
            </div>
          </div>

          {/* 5-Tab Clean Navigation */}
          <nav
            aria-label="Admin sections"
            className="mb-7 flex gap-2 overflow-x-auto rounded-2xl border border-subtle bg-surface p-2 no-scrollbar"
          >
            {tabs.map(({ id, labelAr, labelEn, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectTab(id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-all ${
                    active
                      ? 'bg-accent text-accent-fg shadow-glow-sm'
                      : 'text-fg-secondary hover:bg-elevated hover:text-fg'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{lang === 'ar' ? labelAr : labelEn}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Tab Content */}
          {activeTab === 'analytics' && <AnalyticsTab />}
          {activeTab === 'apps' && <AppsManagerTab />}
          {activeTab === 'users' && <UsersAuditTab />}
          {activeTab === 'appearance' && <AppearanceStudioTab />}
          {activeTab === 'moderation' && <ModerationTab />}
        </main>

        <Footer />
      </div>
    </AdminRouteGuard>
  );
};
