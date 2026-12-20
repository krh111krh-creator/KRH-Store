import React, { useState } from 'react';
import { X, Flag, Loader2 } from 'lucide-react';
import type { BugReportReason } from '../../types/database';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { getBugReasonLabel } from '../../i18n/translations';
import { bugReportFormSchema, extractFirstZodIssue } from '../../lib/validation';
import { submitBugReport } from '../../services/appService';
import { toSafeUserErrorMessage } from '../../lib/security';

interface ReportIssueModalProps {
  open: boolean;
  onClose: () => void;
  appId: string;
  appTitle: string;
}

const REASONS: BugReportReason[] = [
  'broken_link',
  'corrupted_file',
  'wrong_version',
  'security_concern',
  'other',
];

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  open,
  onClose,
  appId,
  appTitle,
}) => {
  const { lang, t } = useLanguage();
  const { user, profile, isBanned, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [reason, setReason] = useState<BugReportReason>('broken_link');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onClose();
      openAuthModal('signin');
      return;
    }
    if (isBanned) {
      showToast(t.bannedNotice, 'error');
      return;
    }

    const parsed = bugReportFormSchema.safeParse({ reason, details });
    if (!parsed.success) {
      showToast(extractFirstZodIssue(parsed.error), 'error');
      return;
    }

    setSubmitting(true);
    try {
      await submitBugReport({
        appId,
        userId: user.id,
        reporterEmail: profile?.email || user.email || 'member@krh',
        reason: parsed.data.reason,
        details: parsed.data.details,
      });

      showToast(
        lang === 'ar'
          ? 'تم إرسال بلاغك إلى صندوق الإدارة بنجاح. شكراً لمساهمتك!'
          : 'Your report has been sent to the Admin Moderation Inbox. Thank you!',
        'success'
      );
      setDetails('');
      onClose();
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg rounded-3xl border border-subtle bg-surface p-6 shadow-2xl sm:p-8 animate-slide-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute end-4 top-4 rounded-xl p-2 text-fg-muted hover:bg-elevated hover:text-fg"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
            <Flag className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-fg">{t.reportIssue}</h2>
            <p className="truncate max-w-xs text-xs text-fg-muted">{appTitle}</p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'نوع المشكلة' : 'Issue Category'}
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as BugReportReason)}
              className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-sm font-semibold text-fg focus:border-accent focus:outline-none"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {getBugReasonLabel(r, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-fg-secondary">
              {lang === 'ar' ? 'تفاصيل البلاغ' : 'Issue Details'}
            </label>
            <textarea
              rows={4}
              required
              maxLength={1500}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'اشرح المشكلة التي واجهتك (مثل خطأ التحميل أو عدم تطابق الإصدار)...'
                  : 'Describe what went wrong (e.g., HTTP 404 on link, installer error)...'
              }
              className="w-full rounded-xl border border-subtle bg-elevated p-3 text-sm text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-subtle bg-elevated px-4 py-2.5 text-xs font-bold text-fg-secondary hover:text-fg"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-extrabold text-accent-fg hover:bg-accent-hover disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{lang === 'ar' ? 'إرسال البلاغ للإدارة' : 'Submit Report'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
