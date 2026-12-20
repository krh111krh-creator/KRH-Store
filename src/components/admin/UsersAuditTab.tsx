import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Ban,
  CheckCircle2,
  Shield,
  Laptop,
  Smartphone,
  Tablet,
  RefreshCw,
  Loader2,
  KeyRound,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  fetchAllUsersAndLoginLogs,
  setUserBanStatus,
} from '../../services/adminService';
import { parseUserAgent, toSafeUserErrorMessage } from '../../lib/security';
import type { LoginLogItem, Profile } from '../../types/database';

export const UsersAuditTab: React.FC = () => {
  const { lang } = useLanguage();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<Profile[]>([]);
  const [logs, setLogs] = useState<LoginLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAllUsersAndLoginLogs();
      setUsers(res.users);
      setLogs(res.logs);
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setLoading(false);
    }
  }, [lang, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.user_email.toLowerCase().includes(q) ||
        l.user_agent.toLowerCase().includes(q)
    );
  }, [logs, logSearch]);

  const handleToggleBan = async (target: Profile) => {
    if (target.id === currentUser?.id) {
      showToast(
        lang === 'ar' ? 'لا يمكنك حظر حسابك الإداري الحالي.' : 'You cannot ban your own account.',
        'error'
      );
      return;
    }

    setUpdatingId(target.id);
    try {
      const nextBan = !target.is_banned;
      await setUserBanStatus(target.id, nextBan);
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, is_banned: nextBan } : u))
      );
      showToast(
        lang === 'ar'
          ? nextBan
            ? `تم حظر حساب ${target.username}`
            : `تم رفع الحظر عن ${target.username}`
          : nextBan
            ? `Banned user ${target.username}`
            : `Unbanned user ${target.username}`,
        'info'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-3xl border border-subtle bg-surface py-24">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* SECTION 1: Registered Users Management Table */}
      <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-black text-fg">
              {lang === 'ar' ? 'إدارة المستخدمين المسجلين' : 'Registered Users Directory'}
            </h2>
            <p className="text-xs text-fg-muted">
              {users.length}{' '}
              {lang === 'ar' ? 'حساب مسجل في المنصة' : 'total registered accounts'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-fg-muted" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={
                  lang === 'ar' ? 'بحث بالبريد أو الاسم...' : 'Search email or username...'
                }
                className="w-60 rounded-xl border border-subtle bg-elevated py-2 ps-9 pe-3 text-xs text-fg focus:border-accent focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-xl border border-subtle bg-elevated p-2 text-fg-secondary hover:border-accent/40 hover:text-fg"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-subtle bg-elevated/70 text-[11px] font-extrabold uppercase text-fg-muted">
                <th className="px-3.5 py-3 text-start">
                  {lang === 'ar' ? 'المستخدم / البريد' : 'User / Email'}
                </th>
                <th className="px-3.5 py-3 text-start">
                  {lang === 'ar' ? 'الصلاحية' : 'Role'}
                </th>
                <th className="px-3.5 py-3 text-start">
                  {lang === 'ar' ? 'تاريخ الانضمام' : 'Join Date'}
                </th>
                <th className="px-3.5 py-3 text-start">
                  {lang === 'ar' ? 'آخر دخول' : 'Last Login'}
                </th>
                <th className="px-3.5 py-3 text-start">
                  {lang === 'ar' ? 'الحالة' : 'Status'}
                </th>
                <th className="px-3.5 py-3 text-end">
                  {lang === 'ar' ? 'إجراء' : 'Action'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-elevated/35">
                  <td className="px-3.5 py-3">
                    <p className="font-extrabold text-fg">{u.username}</p>
                    <p className="text-fg-muted" dir="ltr">
                      {u.email}
                    </p>
                  </td>
                  <td className="px-3.5 py-3">
                    {u.role === 'admin' ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-accent/15 px-2.5 py-1 font-extrabold text-accent">
                        <Shield className="h-3 w-3" />
                        Admin
                      </span>
                    ) : (
                      <span className="rounded-lg bg-elevated px-2.5 py-1 font-semibold text-fg-secondary">
                        User
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-fg-secondary">
                    {new Date(u.created_at).toLocaleDateString(
                      lang === 'ar' ? 'ar-EG' : 'en-US'
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 font-mono text-fg-secondary" dir="ltr">
                    {u.last_login
                      ? new Date(u.last_login).toLocaleString(
                          lang === 'ar' ? 'ar-EG' : 'en-US',
                          { dateStyle: 'short', timeStyle: 'short' }
                        )
                      : '—'}
                  </td>
                  <td className="px-3.5 py-3">
                    {u.is_banned ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 font-bold text-rose-400">
                        <Ban className="h-3 w-3" />
                        {lang === 'ar' ? 'محظور' : 'Banned'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-500">
                        <CheckCircle2 className="h-3 w-3" />
                        {lang === 'ar' ? 'نشط' : 'Active'}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-end">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        disabled={updatingId === u.id}
                        onClick={() => void handleToggleBan(u)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-bold transition-colors ${
                          u.is_banned
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                            : 'border-rose-500/35 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                        }`}
                      >
                        {u.is_banned
                          ? lang === 'ar'
                            ? 'إلغاء الحظر'
                            : 'Unban'
                          : lang === 'ar'
                            ? 'حظر الحساب'
                            : 'Ban User'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 2: Login Audit Log Table */}
      <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-fg">
              <KeyRound className="h-5 w-5 text-accent" />
              <span>
                {lang === 'ar'
                  ? 'سجل تدقيق عمليات تسجيل الدخول (Login Audit Log)'
                  : 'Security Login Audit Log'}
              </span>
            </h2>
            <p className="text-xs text-fg-muted">
              {lang === 'ar'
                ? 'مرتب من الأحدث إلى الأقدم مع تحليل نوع الجهاز ونظام التشغيل والمتصفح'
                : 'Sorted newest first with parsed Device, Operating System, and Browser telemetry'}
            </p>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-fg-muted" />
            <input
              type="search"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder={
                lang === 'ar' ? 'تصفية السجل بالبريد أو النظام...' : 'Filter logs by email or OS...'
              }
              className="w-64 rounded-xl border border-subtle bg-elevated py-2 ps-9 pe-3 text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-subtle bg-elevated/70 text-[11px] font-extrabold uppercase text-fg-muted">
                <th className="px-3.5 py-3 text-start">
                  {lang === 'ar' ? 'البريد الإلكتروني' : 'User Email'}
                </th>
                <th className="px-3.5 py-3 text-start">
                  {lang === 'ar' ? 'التوقيت الدقيق' : 'Exact Timestamp'}
                </th>
                <th className="px-3.5 py-3 text-start">
                  {lang === 'ar' ? 'الجهاز / النظام / المتصفح' : 'Device / OS / Browser'}
                </th>
                <th className="px-3.5 py-3 text-start">User-Agent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-fg-muted">
                    {lang === 'ar' ? 'لا توجد سجلات مطابقة' : 'No matching login events found'}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const parsed = parseUserAgent(log.user_agent);
                  const DeviceIcon =
                    parsed.device === 'Mobile'
                      ? Smartphone
                      : parsed.device === 'Tablet'
                        ? Tablet
                        : Laptop;

                  return (
                    <tr key={log.id} className="hover:bg-elevated/35">
                      <td className="whitespace-nowrap px-3.5 py-3 font-bold text-fg" dir="ltr">
                        {log.user_email}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3 font-mono text-fg-secondary" dir="ltr">
                        {new Date(log.created_at).toLocaleString(
                          lang === 'ar' ? 'ar-EG' : 'en-US',
                          {
                            year: 'numeric',
                            month: 'short',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          }
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3">
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-elevated px-2.5 py-1 font-semibold text-fg"
                        >
                          <DeviceIcon className="h-3.5 w-3.5 text-accent" />
                          <span>
                            {parsed.device} • {parsed.os} • {parsed.browser}
                          </span>
                        </span>
                      </td>
                      <td className="max-w-xs truncate px-3.5 py-3 font-mono text-[11px] text-fg-muted" dir="ltr" title={log.user_agent}>
                        {log.user_agent}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
