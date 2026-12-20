import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flag,
  CheckCircle2,
  Clock,
  Trash2,
  MessageSquareWarning,
  RefreshCw,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { getBugReasonLabel } from '../../i18n/translations';
import { StarRating } from '../common/StarRating';
import {
  deleteBugReportAdmin,
  deleteReviewAsAdmin,
  fetchModerationInbox,
  updateBugReportStatus,
} from '../../services/adminService';
import { toSafeUserErrorMessage } from '../../lib/security';
import type { BugReportItem, ReviewItem } from '../../types/database';

export const ModerationTab: React.FC = () => {
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const [reports, setReports] = useState<BugReportItem[]>([]);
  const [reviews, setReviews] = useState<Array<ReviewItem & { app_title?: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('all');

  const loadInbox = useCallback(async () => {
    setLoading(true);
    try {
      const bundle = await fetchModerationInbox();
      setReports(bundle.reports);
      setReviews(bundle.reviews);
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setLoading(false);
    }
  }, [lang, showToast]);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const filteredReports = useMemo(() => {
    if (statusFilter === 'all') return reports;
    return reports.filter((r) => r.status === statusFilter);
  }, [reports, statusFilter]);

  const handleToggleStatus = async (report: BugReportItem) => {
    const nextStatus = report.status === 'open' ? 'resolved' : 'open';
    try {
      await updateBugReportStatus(report.id, nextStatus);
      setReports((prev) =>
        prev.map((item) =>
          item.id === report.id ? { ...item, status: nextStatus } : item
        )
      );
      showToast(
        lang === 'ar'
          ? nextStatus === 'resolved'
            ? 'تم تعليم البلاغ كمحلول'
            : 'تمت إعادة فتح البلاغ'
          : `Report marked as ${nextStatus}`,
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    try {
      await deleteBugReportAdmin(reportId);
      setReports((prev) => prev.filter((item) => item.id !== reportId));
      showToast(
        lang === 'ar' ? 'تم حذف البلاغ.' : 'Report deleted.',
        'info'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await deleteReviewAsAdmin(reviewId);
      setReviews((prev) => prev.filter((item) => item.id !== reviewId));
      showToast(
        lang === 'ar' ? 'تم حذف المراجعة المخالفة.' : 'Review removed.',
        'info'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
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
      {/* 1. Bug & Broken-Link Reports Inbox */}
      <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-fg">
              <Flag className="h-5 w-5 text-amber-500" />
              <span>
                {lang === 'ar'
                  ? 'صندوق بلاغات المشاكل والروابط المعطلة'
                  : 'Bug & Broken-Link Reports Inbox'}
              </span>
            </h2>
            <p className="text-xs text-fg-muted">
              {reports.filter((r) => r.status === 'open').length}{' '}
              {lang === 'ar' ? 'بلاغ مفتوح بانتظار المراجعة' : 'open reports awaiting action'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-subtle bg-elevated p-1 text-xs font-bold">
              {(['all', 'open', 'resolved'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    statusFilter === st
                      ? 'bg-accent text-accent-fg'
                      : 'text-fg-secondary hover:text-fg'
                  }`}
                >
                  {st === 'all'
                    ? lang === 'ar'
                      ? 'الكل'
                      : 'All'
                    : st === 'open'
                      ? lang === 'ar'
                        ? 'مفتوح'
                        : 'Open'
                      : lang === 'ar'
                        ? 'محلول'
                        : 'Resolved'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void loadInbox()}
              className="rounded-xl border border-subtle bg-elevated p-2 text-fg-secondary hover:text-fg"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <p className="py-10 text-center text-xs text-fg-muted">
            {lang === 'ar' ? 'لا توجد بلاغات في هذا القسم.' : 'No reports in this view.'}
          </p>
        ) : (
          <div className="space-y-3">
            {filteredReports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-subtle bg-elevated/45 p-4 sm:flex-row sm:items-start"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${
                        rep.status === 'open'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-emerald-500/15 text-emerald-500'
                      }`}
                    >
                      {rep.status === 'open' ? (
                        <Clock className="h-3 w-3" />
                      ) : (
                        <CheckCircle2 className="h-3 w-3" />
                      )}
                      {rep.status === 'open'
                        ? lang === 'ar'
                          ? 'مفتوح'
                          : 'Open'
                        : lang === 'ar'
                          ? 'تم الحل'
                          : 'Resolved'}
                    </span>

                    <Link
                      to={`/app/${rep.app_id}`}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-accent hover:underline"
                    >
                      <span>{rep.app_title}</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>

                    <span className="rounded-md border border-subtle bg-surface px-2 py-0.5 text-[11px] font-bold text-fg-secondary">
                      {getBugReasonLabel(rep.reason, lang)}
                    </span>
                  </div>

                  <p className="whitespace-pre-line text-xs leading-relaxed text-fg">
                    {rep.details}
                  </p>

                  <p className="text-[11px] text-fg-muted" dir="ltr">
                    {rep.reporter_email} •{' '}
                    {new Date(rep.created_at).toLocaleString(
                      lang === 'ar' ? 'ar-EG' : 'en-US'
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleStatus(rep)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors ${
                      rep.status === 'open'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                        : 'border-subtle bg-surface text-fg-secondary hover:text-fg'
                    }`}
                  >
                    {rep.status === 'open'
                      ? lang === 'ar'
                        ? 'تعليم كمحلول'
                        : 'Mark Resolved'
                      : lang === 'ar'
                        ? 'إعادة فتح'
                        : 'Reopen'}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDeleteReport(rep.id)}
                    className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Community Reviews Moderation */}
      <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="flex items-center gap-2 text-lg font-black text-fg">
            <MessageSquareWarning className="h-5 w-5 text-accent" />
            <span>
              {lang === 'ar'
                ? 'الإشراف على مراجعات وتقييمات المستخدمين'
                : 'Community Reviews Moderation'}
            </span>
          </h2>
          <p className="text-xs text-fg-muted">
            {lang === 'ar'
              ? 'حذف التعليقات المزعجة أو المسيئة وتحديث متوسط التقييم تلقائياً'
              : 'Remove spam or abusive reviews; app rating averages recalculate automatically'}
          </p>
        </div>

        {reviews.length === 0 ? (
          <p className="py-10 text-center text-xs text-fg-muted">
            {lang === 'ar' ? 'لا توجد مراجعات منشورة بعد.' : 'No community reviews yet.'}
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-subtle bg-elevated/40 p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-fg">{rev.author_name}</span>
                    <span className="text-fg-muted">→</span>
                    <Link
                      to={`/app/${rev.app_id}`}
                      className="font-bold text-accent hover:underline"
                    >
                      {rev.app_title}
                    </Link>
                    <StarRating value={rev.rating} />
                  </div>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-fg-secondary">
                    {rev.comment}
                  </p>
                  <span className="block text-[11px] text-fg-muted">
                    {new Date(rev.created_at).toLocaleString(
                      lang === 'ar' ? 'ar-EG' : 'en-US'
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDeleteReview(rev.id)}
                  title={lang === 'ar' ? 'حذف المراجعة' : 'Delete review'}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {lang === 'ar' ? 'حذف' : 'Delete'}
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
