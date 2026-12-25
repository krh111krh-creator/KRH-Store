import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Download,
  Share2,
  Bookmark,
  Flag,
  Cpu,
  MemoryStick,
  HardDrive,
  Calendar,
  History,
  FileText,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Users,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { getCategoryLabel } from '../i18n/translations';
import { sanitizeHttpsUrl, toSafeUserErrorMessage } from '../lib/security';
import { fetchAppDetailsById, triggerVerifiedDownload } from '../services/appService';
import type { AppItem, AppVersion, ReviewItem } from '../types/database';
import { Header } from '../components/common/Header';
import { AnnouncementBar } from '../components/common/AnnouncementBar';
import { Footer } from '../components/common/Footer';
import { FormatBadge } from '../components/common/FormatBadge';
import { StarRating } from '../components/common/StarRating';
import { ScreenshotLightbox } from '../components/details/ScreenshotLightbox';
import { SecurityVerifyBox } from '../components/details/SecurityVerifyBox';
import { ReviewsSection } from '../components/details/ReviewsSection';
import { ReportIssueModal } from '../components/details/ReportIssueModal';

export const AppDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { lang, isRtl, t } = useLanguage();
  const { favoriteAppIds, toggleFavorite } = useAuth();
  const { showToast } = useToast();

  const [app, setApp] = useState<AppItem | null>(null);
  const [versions, setVersions] = useState<AppVersion[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    try {
      const bundle = await fetchAppDetailsById(id);
      setApp(bundle.app);
      setVersions(bundle.versions);
      setReviews(bundle.reviews);
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, lang, showToast]);

  useEffect(() => {
    setLoading(true);
    void loadDetails();
  }, [loadDetails]);

  const handleDownload = async () => {
    if (!app) return;
    try {
      const nextCount = await triggerVerifiedDownload(app);
      setApp((prev) => (prev ? { ...prev, downloads: nextCount } : prev));
      showToast(
        lang === 'ar'
          ? `بدأ التحميل المباشر لملف ${app.title}`
          : `Direct download started for ${app.title}`,
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast(t.linkCopied, 'success');
    } catch {
      showToast(
        lang === 'ar' ? 'تعذر نسخ الرابط' : 'Unable to copy link',
        'error'
      );
    }
  };

  const handleToggleFavorite = async () => {
    if (!app) return;
    try {
      const saved = await toggleFavorite(app.id);
      if (saved) {
        showToast(
          lang === 'ar' ? 'تمت الإضافة إلى مفضلتك' : 'Added to your favorites',
          'success'
        );
      }
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    }
  };

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-base text-fg">
        <AnnouncementBar />
        <Header />
        <div className="flex flex-1 flex-col items-center justify-center py-28">
          <Loader2 className="h-9 w-9 animate-spin text-accent" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!app) {
    return (
      <div className="flex min-h-screen flex-col bg-base text-fg">
        <AnnouncementBar />
        <Header />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <AlertCircle className="mb-4 h-12 w-12 text-rose-400" />
          <h1 className="text-xl font-black">
            {lang === 'ar' ? 'لم يتم العثور على هذا الإصدار' : 'Release Not Found'}
          </h1>
          <p className="mt-2 text-sm text-fg-secondary">
            {lang === 'ar'
              ? 'قد يكون الرابط غير صحيح أو تم إزالة الإصدار من المتجر.'
              : 'The requested release ID does not exist or has been unpublished.'}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-extrabold text-accent-fg"
          >
            <BackIcon className="h-4 w-4" />
            <span>{t.backToStore}</span>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const safeCover = sanitizeHttpsUrl(app.cover_url);
  const safeIcon = sanitizeHttpsUrl(app.icon_url);
  const isSaved = favoriteAppIds.has(app.id);

  return (
    <div className="flex min-h-screen flex-col bg-base text-fg">
      <AnnouncementBar />
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {/* Breadcrumb Back Link */}
        <div className="mb-5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-subtle bg-surface px-3.5 py-2 text-xs font-bold text-fg-secondary hover:border-accent/50 hover:text-fg transition-colors"
          >
            <BackIcon className="h-4 w-4 text-accent" />
            <span>{t.backToStore}</span>
          </Link>
        </div>

        {/* Wide Hero Cover Banner + Header Card */}
        <section className="overflow-hidden rounded-3xl border border-subtle bg-surface shadow-sm">
          <div className="relative h-52 w-full bg-elevated sm:h-72 md:h-80">
            {safeCover && (
              <img
                src={safeCover}
                alt={app.title}
                className="h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

            <div className="absolute start-5 top-5 flex flex-wrap items-center gap-2">
              <FormatBadge format={app.file_format} size="md" showPlatform />
              <span className="rounded-lg bg-black/60 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                {getCategoryLabel(app.category, lang)}
              </span>
            </div>
          </div>

          <div className="relative px-6 pb-6 pt-4 sm:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="-mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end">
                {safeIcon ? (
                  <img
                    src={safeIcon}
                    alt={app.title}
                    className="h-24 w-24 shrink-0 rounded-3xl border-4 border-surface bg-elevated object-cover shadow-xl sm:h-28 sm:w-28"
                  />
                ) : (
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border-4 border-surface bg-elevated text-xl font-black text-accent shadow-xl">
                    KRH
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-black tracking-tight text-fg sm:text-3xl">
                      {app.title}
                    </h1>
                    {app.is_verified && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-500">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {t.verifiedSafe}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-fg-secondary">
                    {app.developer}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-fg-muted">
                    <StarRating
                      value={app.rating_avg}
                      size="md"
                      showNumeric
                      count={app.rating_count}
                    />
                    <span dir="ltr" className="font-mono font-bold text-fg-secondary">
                      v{app.version}
                    </span>
                    <span dir="ltr" className="font-mono font-bold text-fg-secondary">
                      {app.file_size}
                    </span>
                    <span>
                      {app.downloads.toLocaleString()} {t.downloadsCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-accent" />
                      {new Date(app.release_date).toLocaleDateString(
                        lang === 'ar' ? 'ar-EG' : 'en-US'
                      )}
                    </span>
                    {app.target_audience && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent/10 px-2.5 py-0.5 font-bold text-accent">
                        <Users className="h-3.5 w-3.5" />
                        <span>
                          {t.targetAudience}: {app.target_audience}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent px-7 py-3.5 text-sm font-black text-accent-fg shadow-glow-sm hover:bg-accent-hover transition-all sm:flex-initial"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {t.downloadNow} (.{app.file_format.toUpperCase()})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleToggleFavorite()}
                  title={isSaved ? t.favorited : t.favorite}
                  className={`inline-flex items-center gap-1.5 rounded-2xl border px-4 py-3.5 text-xs font-extrabold transition-all ${
                    isSaved
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-subtle bg-elevated text-fg hover:border-accent/40'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                  <span>{isSaved ? t.favorited : t.favorite}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  title={t.shareLink}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-subtle bg-elevated px-4 py-3.5 text-xs font-bold text-fg hover:border-accent/40 transition-colors"
                >
                  <Share2 className="h-4 w-4 text-accent" />
                  <span className="hidden sm:inline">{t.shareLink}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  title={t.reportIssue}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3.5 text-xs font-bold text-amber-500 hover:bg-amber-500/20 transition-colors"
                >
                  <Flag className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Two-Column Content Grid */}
        <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-3">
          {/* Main Left/Start Column (2 cols) */}
          <div className="space-y-7 lg:col-span-2">
            {/* Screenshots Lightbox */}
            <ScreenshotLightbox screenshots={app.screenshots} appTitle={app.title} />

            {/* Full Description */}
            <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-fg">
                  <FileText className="h-5 w-5 text-accent" />
                  <span>{t.descriptionTitle}</span>
                </h2>
                {app.target_audience && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-subtle bg-elevated px-3 py-1.5 text-xs font-bold text-fg-secondary">
                    <Users className="h-3.5 w-3.5 text-accent" />
                    <span className="text-fg-muted">{t.targetAudience}:</span>
                    <span className="text-fg">{app.target_audience}</span>
                  </div>
                )}
              </div>
              {(app.short_description || app.tagline) && (
                <p className="mb-3 text-sm font-bold text-accent">
                  {app.short_description || app.tagline}
                </p>
              )}
              <p className="whitespace-pre-line text-sm leading-loose text-fg-secondary">
                {app.description}
              </p>
            </section>

            {/* System Requirements Block */}
            <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-fg">
                <Cpu className="h-5 w-5 text-accent" />
                <span>{t.systemRequirements}</span>
              </h2>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="rounded-2xl border border-subtle bg-elevated/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-fg-muted">
                    <Cpu className="h-4 w-4 text-accent" />
                    <span>{t.reqOs}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-extrabold text-fg">{app.req_os}</p>
                </div>

                <div className="rounded-2xl border border-subtle bg-elevated/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-fg-muted">
                    <MemoryStick className="h-4 w-4 text-accent" />
                    <span>{t.reqRam}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-extrabold text-fg">{app.req_ram}</p>
                </div>

                <div className="rounded-2xl border border-subtle bg-elevated/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-fg-muted">
                    <HardDrive className="h-4 w-4 text-accent" />
                    <span>{t.reqStorage}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-extrabold text-fg">{app.req_storage}</p>
                </div>
              </div>
            </section>

            {/* Changelog / Version History Timeline */}
            <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-fg">
                <History className="h-5 w-5 text-accent" />
                <span>{t.changelogTitle}</span>
              </h2>

              {versions.length === 0 ? (
                <div className="rounded-2xl border border-subtle bg-elevated/50 p-4 text-xs text-fg-secondary">
                  <span dir="ltr" className="font-mono font-bold text-accent">
                    v{app.version}
                  </span>{' '}
                  — {t.noChangelog}
                </div>
              ) : (
                <div className="relative space-y-5 border-s-2 border-accent/30 ps-5">
                  {versions.map((ver) => (
                    <div key={ver.id} className="relative">
                      <span className="absolute -start-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-surface bg-accent" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          dir="ltr"
                          className="rounded-lg bg-accent/15 px-2.5 py-0.5 font-mono text-xs font-extrabold text-accent"
                        >
                          v{ver.version}
                        </span>
                        <span className="text-xs text-fg-muted">
                          {new Date(ver.released_at).toLocaleDateString(
                            lang === 'ar' ? 'ar-EG' : 'en-US'
                          )}
                          {ver.file_size ? ` • ${ver.file_size}` : ''}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-fg-secondary">
                        {ver.changelog}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Ratings & Community Reviews */}
            <ReviewsSection
              appId={app.id}
              reviews={reviews}
              ratingAvg={app.rating_avg}
              ratingCount={app.rating_count}
              onReviewsChanged={loadDetails}
            />
          </div>

          {/* Right/End Sidebar Column: SHA-256 Verification + Auto-Generated QR + Report Link */}
          <aside className="space-y-5">
            <SecurityVerifyBox app={app} />

            <div className="rounded-3xl border border-subtle bg-surface p-5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-fg-muted">
                {lang === 'ar' ? 'الدعم والبلاغات' : 'Support & Integrity'}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-fg-secondary">
                {lang === 'ar'
                  ? 'هل واجهت رابط تحميل معطل أو مشكلة في تشغيل الحزمة؟ أبلغ فريق الإدارة فوراً.'
                  : 'Encountered a broken download link or package issue? Alert our moderation team directly.'}
              </p>
              <button
                type="button"
                onClick={() => setReportModalOpen(true)}
                className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 py-2.5 text-xs font-extrabold text-amber-500 hover:bg-amber-500/20 transition-colors"
              >
                <Flag className="h-4 w-4" />
                <span>{t.reportIssue}</span>
              </button>
            </div>
          </aside>
        </div>
      </main>

      <ReportIssueModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        appId={app.id}
        appTitle={app.title}
      />

      <Footer />
    </div>
  );
};
