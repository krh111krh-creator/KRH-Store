import { z } from 'zod';
import { isStrictHttpsUrl } from './security';

const strictHttpsSchema = z
  .string()
  .trim()
  .refine((val) => isStrictHttpsUrl(val), {
    message: 'Must be a valid secure https:// URL',
  });

const optionalStrictHttpsSchema = z
  .string()
  .trim()
  .refine((val) => val === '' || isStrictHttpsUrl(val), {
    message: 'Social link must start with https:// or be empty',
  });

export const signInSchema = z.object({
  email: z.string().trim().email('Invalid email format').max(160),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const signUpSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(2, 'Username must be at least 2 characters')
      .max(40, 'Username cannot exceed 40 characters')
      .regex(/^[\p{L}\p{N}_.\- ]+$/u, 'Username contains invalid characters'),
    email: z.string().trim().email('Invalid email format').max(160),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password is too long'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const reviewFormSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(3, 'Review comment must be at least 3 characters')
    .max(1000, 'Review comment cannot exceed 1000 characters'),
});

export const bugReportFormSchema = z.object({
  reason: z.enum(['broken_link', 'corrupted_file', 'wrong_version', 'security_concern', 'other']),
  details: z
    .string()
    .trim()
    .min(8, 'Please describe the issue in at least 8 characters')
    .max(1500, 'Report details cannot exceed 1500 characters'),
});

export const appFormSchema = z.object({
  title: z.string().trim().min(2, 'Title is required (2–120 chars)').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Slug is required (min 2 chars)')
    .max(100, 'Slug cannot exceed 100 chars')
    .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  tagline: z.string().trim().max(220),
  short_description: z.string().trim().max(300, 'Short description cannot exceed 300 chars'),
  target_audience: z.string().trim().max(160, 'Target audience cannot exceed 160 chars'),
  description: z.string().trim().min(10, 'Full description must be at least 10 characters').max(8000),
  category: z.enum(['Games', 'Apps', 'Tools']),
  file_format: z.enum(['apk', 'exe', 'msi']),
  hosting_mode: z.enum(['storage', 'external']),
  download_url: strictHttpsSchema,
  file_size: z.string().trim().min(1, 'File size is required').max(40),
  file_size_bytes: z.number().nonnegative(),
  version: z.string().trim().min(1, 'Version number is required').max(40),
  version_code: z.number().int().min(1, 'Version code must be an integer >= 1'),
  min_supported_version_code: z
    .number()
    .int()
    .min(1, 'Minimum supported version code must be >= 1'),
  force_update: z.boolean(),
  sha256: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{64}$/, 'SHA-256 checksum must be a valid 64-character hexadecimal hash'),
  icon_url: strictHttpsSchema,
  cover_url: strictHttpsSchema,
  screenshots: z.array(strictHttpsSchema).max(6, 'Maximum 6 screenshots allowed'),
  developer: z.string().trim().min(2, 'Developer/Publisher is required').max(100),
  req_os: z.string().trim().min(2, 'OS requirement is required').max(120),
  req_ram: z.string().trim().min(2, 'RAM requirement is required').max(80),
  req_storage: z.string().trim().min(2, 'Storage requirement is required').max(80),
  is_featured: z.boolean(),
  is_verified: z.boolean(),
});

export const changelogEntrySchema = z.object({
  version: z.string().trim().min(1, 'Version is required').max(40),
  version_code: z.number().int().min(1, 'Version code must be >= 1').optional(),
  changelog: z.string().trim().min(4, 'Changelog notes are required').max(2500),
  file_size: z.string().trim().max(40).optional(),
  sha256: z
    .string()
    .trim()
    .refine((val) => val === '' || /^[a-fA-F0-9]{64}$/.test(val), {
      message: 'Optional SHA-256 must be 64 hex characters',
    })
    .optional(),
});

export const siteSettingsFormSchema = z.object({
  active_layout: z.enum(['grid', 'bento', 'compact', 'showcase']),
  active_theme: z.enum([
    'cyber-emerald',
    'royal-violet',
    'crimson-forge',
    'ocean-frost',
    'midnight-gold',
    'clean-slate',
  ]),
  site_tagline_ar: z.string().trim().min(3).max(240),
  site_tagline_en: z.string().trim().min(3).max(240),
  announcement_text_ar: z.string().trim().max(300),
  announcement_text_en: z.string().trim().max(300),
  announcement_enabled: z.boolean(),
  maintenance_mode: z.boolean(),
  maintenance_message_ar: z.string().trim().min(3).max(400),
  maintenance_message_en: z.string().trim().min(3).max(400),
  social_youtube: optionalStrictHttpsSchema,
  social_discord: optionalStrictHttpsSchema,
  social_telegram: optionalStrictHttpsSchema,
  social_x: optionalStrictHttpsSchema,
  social_github: optionalStrictHttpsSchema,
});

export function extractFirstZodIssue(error: z.ZodError): string {
  const first = error.issues[0];
  return first ? first.message : 'Invalid form input';
}
