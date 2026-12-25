export type Language = 'ar' | 'en';

export type StoreLayout = 'grid' | 'bento' | 'compact' | 'showcase';

export type ThemeId =
  | 'cyber-emerald'
  | 'royal-violet'
  | 'crimson-forge'
  | 'ocean-frost'
  | 'midnight-gold'
  | 'clean-slate';

export type FileFormat = 'apk' | 'exe' | 'msi';
export type FileFormatFilter = 'all' | FileFormat;

export type AppCategory = 'Games' | 'Apps' | 'Tools';
export type AppCategoryFilter = 'all' | AppCategory;

export type SortOption = 'newest' | 'most_downloaded' | 'highest_rated';

export type HostingMode = 'storage' | 'external';

export type UserRole = 'user' | 'admin';

export type BugReportReason =
  | 'broken_link'
  | 'corrupted_file'
  | 'wrong_version'
  | 'security_concern'
  | 'other';

export type BugReportStatus = 'open' | 'resolved';

export interface Profile {
  id: string;
  email: string;
  username: string;
  avatar_url: string | null;
  role: UserRole;
  is_banned: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppItem {
  id: string;
  title: string;
  slug: string;
  tagline: string;
  short_description: string;
  target_audience: string;
  description: string;
  category: AppCategory;
  file_format: FileFormat;
  hosting_mode: HostingMode;
  download_url: string;
  storage_file_path: string | null;
  file_size: string;
  file_size_bytes: number;
  version: string;
  version_code: number;
  min_supported_version_code: number;
  force_update: boolean;
  sha256: string;
  icon_url: string;
  icon_storage_path: string | null;
  cover_url: string;
  cover_storage_path: string | null;
  screenshots: string[];
  screenshot_storage_paths: string[];
  developer: string;
  req_os: string;
  req_ram: string;
  req_storage: string;
  is_featured: boolean;
  is_verified: boolean;
  downloads: number;
  rating_avg: number;
  rating_count: number;
  release_date: string;
  created_at: string;
  updated_at: string;
}

export interface AppVersion {
  id: string;
  app_id: string;
  version: string;
  version_code: number;
  changelog: string;
  file_size: string | null;
  sha256: string | null;
  released_at: string;
  created_at: string;
}

export interface ReviewItem {
  id: string;
  app_id: string;
  user_id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
  updated_at: string;
}

export interface FavoriteItem {
  id: string;
  user_id: string;
  app_id: string;
  created_at: string;
}

export interface LoginLogItem {
  id: string;
  user_id: string;
  user_email: string;
  user_agent: string;
  created_at: string;
}

export interface BugReportItem {
  id: string;
  app_id: string;
  user_id: string;
  reporter_email: string;
  reason: BugReportReason;
  details: string;
  status: BugReportStatus;
  created_at: string;
  resolved_at: string | null;
  app_title?: string;
}

export interface SiteSettings {
  id: number;
  active_layout: StoreLayout;
  active_theme: ThemeId;
  site_tagline_ar: string;
  site_tagline_en: string;
  announcement_text_ar: string;
  announcement_text_en: string;
  announcement_enabled: boolean;
  maintenance_mode: boolean;
  maintenance_message_ar: string;
  maintenance_message_en: string;
  social_youtube: string;
  social_discord: string;
  social_telegram: string;
  social_x: string;
  social_github: string;
  updated_at: string;
}

export interface AppUpsertPayload {
  title: string;
  slug: string;
  tagline: string;
  short_description: string;
  target_audience: string;
  description: string;
  category: AppCategory;
  file_format: FileFormat;
  hosting_mode: HostingMode;
  download_url: string;
  storage_file_path: string | null;
  file_size: string;
  file_size_bytes: number;
  version: string;
  version_code: number;
  min_supported_version_code: number;
  force_update: boolean;
  sha256: string;
  icon_url: string;
  icon_storage_path: string | null;
  cover_url: string;
  cover_storage_path: string | null;
  screenshots: string[];
  screenshot_storage_paths: string[];
  developer: string;
  req_os: string;
  req_ram: string;
  req_storage: string;
  is_featured: boolean;
  is_verified: boolean;
}

export interface ParsedUserAgent {
  browser: string;
  os: string;
  device: 'Mobile' | 'Tablet' | 'Desktop';
}

export interface AdminOverviewStats {
  totalUsers: number;
  totalLogins: number;
  publishedApps: number;
  totalDownloads: number;
  unresolvedReports: number;
}
