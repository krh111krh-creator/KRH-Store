import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquarePlus, Trash2, Lock, Ban, Loader2, Shield } from 'lucide-react';
import type { ReviewItem } from '../../types/database';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { StarRating } from '../common/StarRating';
import { extractFirstZodIssue, reviewFormSchema } from '../../lib/validation';
import { deleteOwnReview, upsertUserReview } from '../../services/appService';
import { deleteReviewAsAdmin } from '../../services/adminService';
import { toSafeUserErrorMessage } from '../../lib/security';

interface ReviewsSectionProps {
  appId: string;
  reviews: ReviewItem[];
  ratingAvg: number;
  ratingCount: number;
  onReviewsChanged: () => Promise<void>;
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  appId,
  reviews,
  ratingAvg,
  ratingCount,
  onReviewsChanged,
}) => {
  const { lang, t } = useLanguage();
  const { user, isAdmin, isBanned, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const myExistingReview = useMemo(
    () => (user ? reviews.find((r) => r.user_id === user.id) ?? null : null),
    [reviews, user]
  );

  const [rating, setRating] = useState<number>(myExistingReview?.rating ?? 5);
  const [comment, setComment] = useState<string>(myExistingReview?.comment ?? '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (myExistingReview) {
      setRating(myExistingReview.rating);
      setComment(myExistingReview.comment);
    } else {
      setRating(5);
      setComment('');
    }
  }, [myExistingReview]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }

    const parsed = reviewFormSchema.safeParse({ rating, comment });
    if (!parsed.success) {
      showToast(extractFirstZodIssue(parsed.error), 'error');
      return;
    }

    setSubmitting(true);
    try {
      await upsertUserReview({
        appId,
        userId: user.id,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        existingReviewId: myExistingReview?.id,
      });
      await onReviewsChanged();
      showToast(
        lang === 'ar'
          ? myExistingReview
            ? 'تم تحديث تقييمك بنجاح!'
            : 'تم نشر تقييمك بنجاح!'
          : myExistingReview
            ? 'Your review has been updated!'
            : 'Your review has been published!',
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOwn = async () => {
    if (!user || !myExistingReview) return;
    setSubmitting(true);
    try {
      await deleteOwnReview(myExistingReview.id, user.id);
      await onReviewsChanged();
      showToast(
        lang === 'ar' ? 'تم حذف تقييمك.' : 'Your review was deleted.',
        'info'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminDelete = async (reviewId: string) => {
    try {
      await deleteReviewAsAdmin(reviewId);
      await onReviewsChanged();
      showToast(
        lang === 'ar' ? 'تم حذف التقييم بواسطة الإدارة.' : 'Review removed by moderator.',
        'info'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    }
  };

  return (
    <section className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-subtle pb-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-fg">
            <MessageSquarePlus className="h-5 w-5 text-accent" />
            <span>{t.reviewsTitle}</span>
          </h2>
          <p className="mt-1 text-xs text-fg-muted">
            {ratingCount}{' '}
            {lang === 'ar' ? 'مراجعة مسجلة من المستخدمين' : 'verified community reviews'}
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-subtle bg-elevated px-4 py-2.5">
          <span className="text-2xl font-black text-fg">{Number(ratingAvg).toFixed(1)}</span>
          <div>
            <StarRating value={ratingAvg} size="md" />
            <span className="block text-[11px] text-fg-muted">5.0 Max</span>
          </div>
        </div>
      </div>

      {/* Review Form / Auth Prompt */}
      <div className="mt-6">
        {!user ? (
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-subtle bg-elevated/60 p-4 sm:flex-row">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-fg-secondary">
              <Lock className="h-4 w-4 shrink-0 text-accent" />
              <span>{t.signInToReview}</span>
            </div>
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="rounded-xl bg-accent px-4 py-2 text-xs font-extrabold text-accent-fg hover:bg-accent-hover transition-colors"
            >
              {t.signIn}
            </button>
          </div>
        ) : isBanned ? (
          <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs font-bold text-rose-400">
            <Ban className="h-4 w-4 shrink-0" />
            <span>{t.bannedNotice}</span>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleReviewSubmit(e)}
            className="rounded-2xl border border-subtle bg-elevated/55 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-extrabold text-fg">
                {myExistingReview ? t.updateReview : t.writeReview}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-fg-muted">{t.yourRating}:</span>
                <StarRating value={rating} onChange={setRating} size="lg" />
              </div>
            </div>

            <textarea
              rows={3}
              required
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.yourComment}
              className="mt-3.5 w-full rounded-xl border border-subtle bg-surface p-3 text-sm text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-fg-muted">
                {comment.trim().length} / 1000
              </span>
              <div className="flex items-center gap-2">
                {myExistingReview && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDeleteOwn()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/20 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.deleteReview}</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-fg hover:bg-accent-hover disabled:opacity-60 transition-colors"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{myExistingReview ? t.updateReview : t.submitReview}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Reviews List */}
      <div className="mt-6 space-y-3.5">
        {reviews.length === 0 ? (
          <p className="py-6 text-center text-xs text-fg-muted">
            {lang === 'ar'
              ? 'لا توجد تقييمات بعد — كن أول من يشارك تجربته!'
              : 'No reviews yet — be the first to review this release!'}
          </p>
        ) : (
          reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl border border-subtle bg-elevated/35 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-xs font-black uppercase text-accent">
                    {rev.author_name.slice(0, 1)}
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-fg">{rev.author_name}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <StarRating value={rev.rating} />
                      <span className="text-[11px] text-fg-muted">
                        {new Date(rev.created_at).toLocaleDateString(
                          lang === 'ar' ? 'ar-EG' : 'en-US'
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {isAdmin && rev.user_id !== user?.id && (
                  <button
                    type="button"
                    onClick={() => void handleAdminDelete(rev.id)}
                    title={lang === 'ar' ? 'حذف كمشرف' : 'Delete as Admin'}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-400 hover:bg-rose-500/20 transition-colors"
                  >
                    <Shield className="h-3 w-3" />
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>

              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-fg-secondary">
                {rev.comment}
              </p>
            </article>
          ))
        )}
      </div>
    </section>
  );
};
