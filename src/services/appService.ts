import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { sanitizeHttpsUrl } from '../lib/security';
import type {
  AppItem,
  AppVersion,
  BugReportReason,
  ReviewItem,
} from '../types/database';

function normalizeAppRow(raw: AppItem): AppItem {
  return {
    ...raw,
    slug: (raw.slug ?? '').trim(),
    tagline: raw.tagline ?? '',
    short_description: raw.short_description ?? '',
    target_audience: raw.target_audience ?? '',
    version_code: Number(raw.version_code ?? 1),
    min_supported_version_code: Number(raw.min_supported_version_code ?? 1),
    force_update: Boolean(raw.force_update),
    downloads: Number(raw.downloads ?? 0),
    file_size_bytes: Number(raw.file_size_bytes ?? 0),
    rating_avg: Number(raw.rating_avg ?? 0),
    rating_count: Number(raw.rating_count ?? 0),
    screenshots: Array.isArray(raw.screenshots)
      ? raw.screenshots.filter((url) => sanitizeHttpsUrl(url) !== null)
      : [],
    screenshot_storage_paths: Array.isArray(raw.screenshot_storage_paths)
      ? raw.screenshot_storage_paths
      : [],
  };
}

export async function fetchPublishedApps(): Promise<AppItem[]> {
  if (!isSupabaseConfigured) {
    return [];
  }

  const { data, error } = await supabase
    .from('apps')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return ((data ?? []) as AppItem[]).map(normalizeAppRow);
}

export async function fetchAppDetailsById(appId: string): Promise<{
  app: AppItem | null;
  versions: AppVersion[];
  reviews: ReviewItem[];
}> {
  if (!isSupabaseConfigured) {
    return { app: null, versions: [], reviews: [] };
  }

  const [appRes, versionsRes, reviewsRes] = await Promise.all([
    supabase.from('apps').select('*').eq('id', appId).maybeSingle(),
    supabase
      .from('app_versions')
      .select('*')
      .eq('app_id', appId)
      .order('version_code', { ascending: false })
      .order('released_at', { ascending: false }),
    supabase
      .from('reviews')
      .select('*')
      .eq('app_id', appId)
      .order('created_at', { ascending: false }),
  ]);

  if (appRes.error) {
    throw appRes.error;
  }

  return {
    app: appRes.data ? normalizeAppRow(appRes.data as AppItem) : null,
    versions: (versionsRes.data ?? []) as AppVersion[],
    reviews: (reviewsRes.data ?? []) as ReviewItem[],
  };
}

/**
 * Triggers safe atomic download increment RPC and opens verified HTTPS binary link.
 */
export async function triggerVerifiedDownload(app: AppItem): Promise<number> {
  const safeUrl = sanitizeHttpsUrl(app.download_url);
  if (!safeUrl) {
    throw new Error('Download URL failed strict HTTPS security verification.');
  }

  let updatedCount = app.downloads + 1;

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc('increment_download', {
      p_app_id: app.id,
    });
    if (!error && typeof data === 'number') {
      updatedCount = data;
    } else if (!error && typeof data === 'string' && !Number.isNaN(Number(data))) {
      updatedCount = Number(data);
    }
  }

  // Trigger download safely without opener leakage
  const anchor = document.createElement('a');
  anchor.href = safeUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  return updatedCount;
}

export async function upsertUserReview(params: {
  appId: string;
  userId: string;
  rating: number;
  comment: string;
  existingReviewId?: string;
}): Promise<void> {
  const trimmedComment = params.comment.trim();
  if (params.existingReviewId) {
    const { error } = await supabase
      .from('reviews')
      .update({
        rating: params.rating,
        comment: trimmedComment,
      })
      .eq('id', params.existingReviewId)
      .eq('user_id', params.userId);

    if (error) throw error;
  } else {
    const { error } = await supabase.from('reviews').insert({
      app_id: params.appId,
      user_id: params.userId,
      rating: params.rating,
      comment: trimmedComment,
    });

    if (error) throw error;
  }
}

export async function deleteOwnReview(reviewId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', reviewId)
    .eq('user_id', userId);

  if (error) throw error;
}

/**
 * Submits a bug/broken-link report using minimal return mode (no SELECT policy required for reporters).
 */
export async function submitBugReport(params: {
  appId: string;
  userId: string;
  reporterEmail: string;
  reason: BugReportReason;
  details: string;
}): Promise<void> {
  const { error } = await supabase.from('bug_reports').insert({
    app_id: params.appId,
    user_id: params.userId,
    reporter_email: params.reporterEmail,
    reason: params.reason,
    details: params.details.trim(),
    status: 'open',
  });

  if (error) throw error;
}
