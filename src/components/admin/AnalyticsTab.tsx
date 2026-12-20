import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  Users,
  KeyRound,
  Package,
  Download,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Clock,
  UserPlus,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { fetchAdminAnalyticsBundle } from '../../services/adminService';
import { parseUserAgent, toSafeUserErrorMessage } from '../../lib/security';
import type {
  AdminOverviewStats,
  AppItem,
  LoginLogItem,
  Profile,
} from '../../types/database';

const FORMAT_COLORS: Record<string, string> = {
  APK: '#10b981',
  EXE: '#0ea5e9',
  MSI: '#f59e0b',
};

export const AnalyticsTab: React.FC = () => {
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminOverviewStats>({
    totalUsers: 0,
    totalLogins: 0,
    publishedApps: 0,
    totalDownloads: 0,
    unresolvedReports: 0,
  });
  const [apps, setApps] = useState<AppItem[]>([]);
  const [recentUsers, setRecentUsers] = useState<Profile[]>([]);
  const [recentLogins, setRecentLogins] = useState<LoginLogItem[]>([]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const bundle = await fetchAdminAnalyticsBundle();
      setStats(bundle.stats);
      setApps(bundle.apps);
      setRecentUsers(bundle.recentUsers);
      setRecentLogins(bundle.recentLogins);
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setLoading(false);
    }
  }, [lang, showToast]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const topDownloadedChartData = useMemo(() => {
    return apps.slice(0, 8).map((app) => ({
      name: app.title.length > 16 ? `${app.title.slice(0, 15)}…` : app.title,
      downloads: app.downloads,
    }));
  }, [apps]);

  const formatDistributionData = useMemo(() => {
    const counts = { apk: 0, exe: 0, msi: 0 };
    for (const app of apps) {
      counts[app.file_format] = (counts[app.file_format] ?? 0) + 1;
    }
    return [
      { name: 'APK', value: counts.apk },
      { name: 'EXE', value: counts.exe },
      { name: 'MSI', value: counts.msi },
    ].filter((entry) => entry.value > 0);
  }, [apps]);

  const kpiCards = [
    {
      label: lang === 'ar' ? 'إجمالي المستخدمين' : 'Registered Users',
      value: stats.totalUsers.toLocaleString(),
      Icon: Users,
      tone: 'text-accent bg-accent/15',
    },
    {
      label: lang === 'ar' ? 'عمليات تسجيل الدخول' : 'Total Login Events',
      value: stats.totalLogins.toLocaleString(),
      Icon: KeyRound,
      tone: 'text-sky-400 bg-sky-500/15',
    },
    {
      label: lang === 'ar' ? 'الإصدارات المنشورة' : 'Published Releases',
      value: stats.publishedApps.toLocaleString(),
      Icon: Package,
      tone: 'text-emerald-400 bg-emerald-500/15',
    },
    {
      label: lang === 'ar' ? 'إجمالي التحميلات' : 'Total Downloads',
      value: stats.totalDownloads.toLocaleString(),
      Icon: Download,
      tone: 'text-violet-400 bg-violet-500/15',
    },
    {
      label: lang === 'ar' ? 'بلاغات غير محلولة' : 'Unresolved Reports',
      value: stats.unresolvedReports.toLocaleString(),
      Icon: AlertTriangle,
      tone:
        stats.unresolvedReports > 0
          ? 'text-amber-400 bg-amber-500/15'
          : 'text-fg-muted bg-elevated',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-3xl border border-subtle bg-surface py-24">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-fg">
            {lang === 'ar' ? 'نظرة عامة وإحصائيات المنصة' : 'Platform Analytics & Overview'}
          </h2>
          <p className="text-xs text-fg-muted">
            {lang === 'ar'
              ? 'مؤشرات الأداء الحية من قاعدة بيانات Supabase'
              : 'Live operational telemetry queried directly from Supabase'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAnalytics()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-subtle bg-surface px-3.5 py-2 text-xs font-bold text-fg hover:border-accent/50 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5 text-accent" />
          <span>{lang === 'ar' ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map(({ label, value, Icon, tone }) => (
          <div
            key={label}
            className="rounded-2xl border border-subtle bg-surface p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-fg-muted">{label}</span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-mono text-2xl font-black text-fg">{value}</p>
          </div>
        ))}
      </div>

      {/* Recharts Visualizations Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Bar Chart: Downloads by App */}
        <div className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm lg:col-span-2">
          <h3 className="mb-4 text-sm font-extrabold text-fg">
            {lang === 'ar' ? 'التحميلات حسب التطبيق / اللعبة' : 'Downloads by Application'}
          </h3>
          {topDownloadedChartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-fg-muted">
              {lang === 'ar' ? 'لا توجد بيانات تحميل بعد' : 'No release download data yet'}
            </div>
          ) : (
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topDownloadedChartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(148,163,184,0.25)' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(148,163,184,0.25)' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="downloads" fill="rgb(var(--accent))" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Donut Chart: APK vs EXE vs MSI */}
        <div className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-extrabold text-fg">
            {lang === 'ar'
              ? 'توزيع الصيغ (APK مقابل EXE مقابل MSI)'
              : 'Format Distribution (APK vs EXE vs MSI)'}
          </h3>
          {formatDistributionData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-fg-muted">
              {lang === 'ar' ? 'لم يتم نشر ملفات بعد' : 'No packages published yet'}
            </div>
          ) : (
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={formatDistributionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={4}
                  >
                    {formatDistributionData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={FORMAT_COLORS[entry.name] ?? '#10b981'}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Signups & Recent Logins Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-fg">
            <UserPlus className="h-4 w-4 text-accent" />
            <span>{lang === 'ar' ? 'أحدث الحسابات المسجلة' : 'Recent User Signups'}</span>
          </h3>
          {recentUsers.length === 0 ? (
            <p className="py-6 text-center text-xs text-fg-muted">
              {lang === 'ar' ? 'لا يوجد مستخدمون مسجلون بعد' : 'No registered users yet'}
            </p>
          ) : (
            <div className="divide-y divide-subtle">
              {recentUsers.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-fg">{u.username}</p>
                    <p className="truncate text-fg-muted" dir="ltr">
                      {u.email}
                    </p>
                  </div>
                  <div className="text-end">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        u.role === 'admin'
                          ? 'bg-accent/15 text-accent'
                          : 'bg-elevated text-fg-secondary'
                      }`}
                    >
                      {u.role}
                    </span>
                    <p className="mt-0.5 text-[11px] text-fg-muted">
                      {new Date(u.created_at).toLocaleDateString(
                        lang === 'ar' ? 'ar-EG' : 'en-US'
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-fg">
            <Clock className="h-4 w-4 text-accent" />
            <span>{lang === 'ar' ? 'أحدث عمليات تسجيل الدخول' : 'Recent Login Events'}</span>
          </h3>
          {recentLogins.length === 0 ? (
            <p className="py-6 text-center text-xs text-fg-muted">
              {lang === 'ar' ? 'لا توجد سجلات دخول بعد' : 'No login events recorded yet'}
            </p>
          ) : (
            <div className="divide-y divide-subtle">
              {recentLogins.map((log) => {
                const parsed = parseUserAgent(log.user_agent);
                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-fg" dir="ltr">
                        {log.user_email}
                      </p>
                      <p className="truncate text-[11px] text-fg-muted" dir="ltr">
                        {parsed.device} • {parsed.os} • {parsed.browser}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-fg-muted" dir="ltr">
                      {new Date(log.created_at).toLocaleString(
                        lang === 'ar' ? 'ar-EG' : 'en-US',
                        { dateStyle: 'short', timeStyle: 'short' }
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
