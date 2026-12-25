import { supabase, supabaseAnonKey, supabaseUrl } from '../lib/supabase';
import {
  buildAppSlug,
  buildSafeStoragePath,
  validateBinaryFile,
  validateMediaImageFile,
} from '../lib/security';
import type {
  AdminOverviewStats,
  AppItem,
  AppUpsertPayload,
  AppVersion,
  BugReportItem,
  BugReportStatus,
  LoginLogItem,
  Profile,
  ReviewItem,
  SiteSettings,
} from '../types/database';

/**
 * Uploads a file to Supabase Storage with real-time XMLHttpRequest byte progress callbacks,
 * authenticated strictly with the current Admin user's JWT session token and anon key.
 */
async function uploadToBucketWithProgress(params: {
  bucket: 'krh-files' | 'krh-media';
  storagePath: string;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<{ publicUrl: string; storagePath: string }> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error('Authentication required for upload.');
  }

  const encodedPath = params.storagePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  const endpoint = `${supabaseUrl}/storage/v1/object/${params.bucket}/${encodedPath}`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`);
    xhr.setRequestHeader('apikey', supabaseAnonKey);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('cache-control', '3600');
    xhr.setRequestHeader('Content-Type', params.file.type || 'application/octet-stream');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && params.onProgress) {
        const pct = Math.min(100, Math.max(0, Math.round((event.loaded / event.total) * 100)));
        params.onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        params.onProgress?.(100);
        resolve();
      } else {
        let errMsg = `Storage upload failed (HTTP ${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string };
          if (parsed.message || parsed.error) {
            errMsg = parsed.message ?? parsed.error ?? errMsg;
          }
        } catch {
          // Keep default status message
        }
        reject(new Error(errMsg));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading file to Supabase Storage.'));
    };

    xhr.send(params.file);
  });

  const { data } = supabase.storage.from(params.bucket).getPublicUrl(params.storagePath);
  return {
    publicUrl: data.publicUrl,
    storagePath: params.storagePath,
  };
}

export async function uploadAppBinaryFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ publicUrl: string; storagePath: string }> {
  const check = validateBinaryFile(file);
  if (!check.valid) {
    throw new Error(check.reasonEn);
  }

  const storagePath = buildSafeStoragePath(`releases/${check.format}`, file.name);
  return uploadToBucketWithProgress({
    bucket: 'krh-files',
    storagePath,
    file,
    onProgress,
  });
}

export async function uploadMediaImageFile(
  file: File,
  subfolder: 'icons' | 'covers' | 'screenshots',
  onProgress?: (percent: number) => void
): Promise<{ publicUrl: string; storagePath: string }> {
  const check = validateMediaImageFile(file, 8);
  if (!check.valid) {
    throw new Error(check.reasonEn);
  }

  const storagePath = buildSafeStoragePath(subfolder, file.name);
  return uploadToBucketWithProgress({
    bucket: 'krh-media',
    storagePath,
    file,
    onProgress,
  });
}

function extractBucketPathFromPublicUrl(
  publicUrl: string | null | undefined,
  bucket: 'krh-files' | 'krh-media'
): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = publicUrl.slice(idx + marker.length).split('?')[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export async function removeStoragePathsSafely(
  bucket: 'krh-files' | 'krh-media',
  paths: Array<string | null | undefined>
): Promise<void> {
  const uniqueClean = Array.from(
    new Set(
      paths
        .map((p) => (p ?? '').trim())
        .filter((p) => p.length > 0 && !p.includes('..'))
    )
  );
  if (uniqueClean.length === 0) return;

  await supabase.storage.from(bucket).remove(uniqueClean);
}

export async function createOrUpdateApp(
  payload: AppUpsertPayload,
  existingId?: string,
  initialChangelog?: string
): Promise<AppItem> {
  if (existingId) {
    const { data, error } = await supabase
      .from('apps')
      .update(payload)
      .eq('id', existingId)
      .select('*')
      .single();

    if (error) throw error;
    return data as AppItem;
  } else {
    const slug = payload.slug || buildAppSlug(payload.title);
    const { data, error } = await supabase
      .from('apps')
      .insert({
        ...payload,
        slug,
      })
      .select('*')
      .single();

    if (error) throw error;
    const created = data as AppItem;

    const cleanLog = (initialChangelog ?? '').trim();
    if (cleanLog.length >= 3) {
      await supabase.from('app_versions').insert({
        app_id: created.id,
        version: created.version,
        version_code: created.version_code ?? 1,
        changelog: cleanLog,
        file_size: created.file_size,
        sha256: created.sha256,
      });
    }

    return created;
  }
}

/**
 * Deletes an app AND removes its associated binary (krh-files) and media images (krh-media) from Supabase Storage.
 */
export async function deleteAppAndStorageAssets(app: AppItem): Promise<void> {
  const binaryPath =
    app.storage_file_path || extractBucketPathFromPublicUrl(app.download_url, 'krh-files');

  const mediaPaths: Array<string | null> = [
    app.icon_storage_path || extractBucketPathFromPublicUrl(app.icon_url, 'krh-media'),
    app.cover_storage_path || extractBucketPathFromPublicUrl(app.cover_url, 'krh-media'),
    ...(app.screenshot_storage_paths?.length
      ? app.screenshot_storage_paths
      : (app.screenshots ?? []).map((url) => extractBucketPathFromPublicUrl(url, 'krh-media'))),
  ];

  await Promise.allSettled([
    removeStoragePathsSafely('krh-files', [binaryPath]),
    removeStoragePathsSafely('krh-media', mediaPaths),
  ]);

  const { error } = await supabase.from('apps').delete().eq('id', app.id);
  if (error) throw error;
}

export async function fetchAppVersionsAdmin(appId: string): Promise<AppVersion[]> {
  const { data, error } = await supabase
    .from('app_versions')
    .select('*')
    .eq('app_id', appId)
    .order('version_code', { ascending: false })
    .order('released_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as AppVersion[];
}

export async function addAppVersionEntry(params: {
  appId: string;
  version: string;
  versionCode?: number;
  changelog: string;
  fileSize?: string;
  sha256?: string;
}): Promise<AppVersion> {
  const { data, error } = await supabase
    .from('app_versions')
    .insert({
      app_id: params.appId,
      version: params.version.trim(),
      version_code: params.versionCode ?? 1,
      changelog: params.changelog.trim(),
      file_size: params.fileSize?.trim() || null,
      sha256: params.sha256?.trim() || null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as AppVersion;
}

export async function deleteAppVersionEntry(versionId: string): Promise<void> {
  const { error } = await supabase.from('app_versions').delete().eq('id', versionId);
  if (error) throw error;
}

export async function fetchAdminAnalyticsBundle(): Promise<{
  stats: AdminOverviewStats;
  apps: AppItem[];
  recentUsers: Profile[];
  recentLogins: LoginLogItem[];
}> {
  const [usersCountRes, loginsCountRes, openReportsCountRes, appsRes, recentUsersRes, recentLoginsRes] =
    await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('login_logs').select('id', { count: 'exact', head: true }),
      supabase
        .from('bug_reports')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'open'),
      supabase.from('apps').select('*').order('downloads', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(6),
      supabase.from('login_logs').select('*').order('created_at', { ascending: false }).limit(8),
    ]);

  const apps = ((appsRes.data ?? []) as AppItem[]).map((item) => ({
    ...item,
    downloads: Number(item.downloads ?? 0),
    rating_avg: Number(item.rating_avg ?? 0),
  }));

  const totalDownloads = apps.reduce((sum, app) => sum + Number(app.downloads ?? 0), 0);

  return {
    stats: {
      totalUsers: usersCountRes.count ?? 0,
      totalLogins: loginsCountRes.count ?? 0,
      publishedApps: apps.length,
      totalDownloads,
      unresolvedReports: openReportsCountRes.count ?? 0,
    },
    apps,
    recentUsers: (recentUsersRes.data ?? []) as Profile[],
    recentLogins: (recentLoginsRes.data ?? []) as LoginLogItem[],
  };
}

export async function fetchAllUsersAndLoginLogs(): Promise<{
  users: Profile[];
  logs: LoginLogItem[];
}> {
  const [usersRes, logsRes] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('login_logs').select('*').order('created_at', { ascending: false }).limit(250),
  ]);

  if (usersRes.error) throw usersRes.error;
  if (logsRes.error) throw logsRes.error;

  return {
    users: (usersRes.data ?? []) as Profile[],
    logs: (logsRes.data ?? []) as LoginLogItem[],
  };
}

export async function setUserBanStatus(userId: string, isBanned: boolean): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ is_banned: isBanned })
    .eq('id', userId);

  if (error) throw error;
}

export async function publishSiteSettings(
  payload: Omit<SiteSettings, 'id' | 'updated_at'>
): Promise<SiteSettings> {
  const { data, error } = await supabase
    .from('site_settings')
    .upsert(
      {
        id: 1,
        ...payload,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data as SiteSettings;
}

export async function fetchModerationInbox(): Promise<{
  reports: BugReportItem[];
  reviews: Array<ReviewItem & { app_title?: string }>;
}> {
  const [reportsRes, reviewsRes, appsRes] = await Promise.all([
    supabase.from('bug_reports').select('*').order('created_at', { ascending: false }),
    supabase.from('reviews').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('apps').select('id, title'),
  ]);

  if (reportsRes.error) throw reportsRes.error;
  if (reviewsRes.error) throw reviewsRes.error;

  const appTitleMap = new Map<string, string>();
  for (const row of (appsRes.data ?? []) as Array<{ id: string; title: string }>) {
    appTitleMap.set(row.id, row.title);
  }

  const reports = ((reportsRes.data ?? []) as BugReportItem[]).map((r) => ({
    ...r,
    app_title: appTitleMap.get(r.app_id) ?? 'Unknown App',
  }));

  const reviews = ((reviewsRes.data ?? []) as ReviewItem[]).map((rev) => ({
    ...rev,
    app_title: appTitleMap.get(rev.app_id) ?? 'Unknown App',
  }));

  return { reports, reviews };
}

export async function updateBugReportStatus(
  reportId: string,
  status: BugReportStatus
): Promise<void> {
  const { error } = await supabase
    .from('bug_reports')
    .update({ status })
    .eq('id', reportId);

  if (error) throw error;
}

export async function deleteBugReportAdmin(reportId: string): Promise<void> {
  const { error } = await supabase.from('bug_reports').delete().eq('id', reportId);
  if (error) throw error;
}

export async function deleteReviewAsAdmin(reviewId: string): Promise<void> {
  const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
  if (error) throw error;
}
