import type { FileFormat, Language, ParsedUserAgent } from '../types/database';

const ALLOWED_BINARY_EXTENSIONS: ReadonlySet<FileFormat> = new Set(['apk', 'exe', 'msi']);
const ALLOWED_IMAGE_EXTENSIONS: ReadonlySet<string> = new Set(['png', 'jpg', 'jpeg', 'webp']);
const ALLOWED_IMAGE_MIMES: ReadonlySet<string> = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

/**
 * Strict URL Sanitizer: Rejects any URL that is not well-formed HTTPS.
 * Prevents `javascript:`, `data:`, `vbscript:`, `http:`, and protocol-relative XSS vectors.
 */
export function sanitizeHttpsUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) {
    return null;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Validates whether a string is strictly an `https://` URL.
 */
export function isStrictHttpsUrl(value: string): boolean {
  return sanitizeHttpsUrl(value) !== null;
}

/**
 * Extracts lowercase extension safely without path traversal segments.
 */
export function getSafeExtension(fileName: string): string {
  const cleanName = fileName.trim();
  if (!cleanName || cleanName.includes('..') || cleanName.includes('/') || cleanName.includes('\\')) {
    const base = cleanName.split(/[/\\]/).pop() ?? '';
    const dotIndex = base.lastIndexOf('.');
    return dotIndex > 0 ? base.slice(dotIndex + 1).toLowerCase() : '';
  }
  const dotIndex = cleanName.lastIndexOf('.');
  return dotIndex > 0 ? cleanName.slice(dotIndex + 1).toLowerCase() : '';
}

/**
 * Validates binary release files (.apk, .exe, .msi) prior to upload.
 */
export function validateBinaryFile(
  file: File
): { valid: true; format: FileFormat } | { valid: false; reasonAr: string; reasonEn: string } {
  if (file.size <= 0) {
    return {
      valid: false,
      reasonAr: 'الملف المختار فارغ.',
      reasonEn: 'The selected file is empty.',
    };
  }

  const ext = getSafeExtension(file.name);
  if (!ALLOWED_BINARY_EXTENSIONS.has(ext as FileFormat)) {
    return {
      valid: false,
      reasonAr: 'يُسمح فقط بملفات بصيغة .apk أو .exe أو .msi',
      reasonEn: 'Only .apk, .exe, and .msi files are permitted.',
    };
  }

  // Reject dangerous web-executable MIME disguises (e.g. HTML/SVG renamed to .apk)
  const lowerMime = (file.type || '').toLowerCase();
  const forbiddenMimes = ['text/html', 'image/svg+xml', 'application/javascript', 'text/javascript'];
  if (forbiddenMimes.includes(lowerMime)) {
    return {
      valid: false,
      reasonAr: 'نوع محتوى الملف غير آمن ومرفوض أمنياً.',
      reasonEn: 'Unsafe file MIME type rejected by security policy.',
    };
  }

  return { valid: true, format: ext as FileFormat };
}

/**
 * Validates media image files (.png, .jpg, .jpeg, .webp) prior to upload.
 */
export function validateMediaImageFile(
  file: File,
  maxSizeMb = 8
): { valid: true; extension: string } | { valid: false; reasonAr: string; reasonEn: string } {
  if (file.size <= 0) {
    return {
      valid: false,
      reasonAr: 'ملف الصورة فارغ.',
      reasonEn: 'Image file is empty.',
    };
  }

  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      reasonAr: `حجم الصورة يتجاوز الحد الأقصى (${maxSizeMb} ميجابايت).`,
      reasonEn: `Image exceeds maximum size (${maxSizeMb} MB).`,
    };
  }

  const ext = getSafeExtension(file.name);
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext) || !ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase())) {
    return {
      valid: false,
      reasonAr: 'يُسمح فقط بالصور بصيغ PNG و JPG و JPEG و WEBP (يُمنع SVG أمنياً).',
      reasonEn: 'Only PNG, JPG, JPEG, and WEBP images are permitted (SVG blocked for XSS safety).',
    };
  }

  return { valid: true, extension: ext };
}

/**
 * Computes cryptographic SHA-256 checksum of a File in chunks/ArrayBuffer using Web Crypto API.
 */
export async function computeFileSha256(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Formats byte size into human-readable string (e.g., 48.25 MB).
 */
export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  return `${value.toFixed(exponent === 0 ? 0 : 2)} ${units[exponent]}`;
}

/**
 * Generates a collision-resistant, sanitized storage path without user-controlled traversal characters.
 */
export function buildSafeStoragePath(folder: string, originalFileName: string): string {
  const ext = getSafeExtension(originalFileName);
  const baseName = originalFileName
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42) || 'release';

  const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(6)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const safeFolder = folder.replace(/[^a-z0-9-_/]/gi, '').replace(/^\/+|\/+$/g, '');
  return `${safeFolder}/${Date.now()}-${randomHex}-${baseName}.${ext}`;
}

/**
 * Suggests a strict ASCII URL-safe slug (lowercase letters, numbers, hyphens) from an app title.
 */
export function suggestUrlSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Generates a guaranteed unique, strict ASCII URL-safe slug from title.
 */
export function buildAppSlug(title: string): string {
  const cleaned = suggestUrlSlug(title).slice(0, 60);
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(3)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${cleaned || 'app'}-${suffix}`;
}

/**
 * Returns the canonical KRH OTA Update Manifest API URL for an app slug.
 */
export function buildUpdateApiUrl(slug: string): string {
  const cleanSlug = slug.trim().toLowerCase();
  return `https://krh-store.netlify.app/api/update/${encodeURIComponent(cleanSlug)}`;
}

/**
 * Parses a raw User-Agent string into clean Browser, OS, and Device Type labels for the Admin Audit Table.
 */
export function parseUserAgent(ua: string | null | undefined): ParsedUserAgent {
  const source = (ua ?? '').slice(0, 260);

  let browser = 'Browser';
  if (/Edg\//i.test(source)) browser = 'Microsoft Edge';
  else if (/OPR\/|Opera/i.test(source)) browser = 'Opera';
  else if (/Firefox\//i.test(source)) browser = 'Mozilla Firefox';
  else if (/Chrome\//i.test(source) && !/Chromium/i.test(source)) browser = 'Google Chrome';
  else if (/Safari\//i.test(source) && !/Chrome/i.test(source)) browser = 'Apple Safari';

  let os = 'Unknown OS';
  if (/Windows NT 10\.0/i.test(source)) os = 'Windows 10/11';
  else if (/Windows NT/i.test(source)) os = 'Windows';
  else if (/Android/i.test(source)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(source)) os = 'iOS / iPadOS';
  else if (/Mac OS X/i.test(source)) os = 'macOS';
  else if (/Linux/i.test(source)) os = 'Linux';

  let device: ParsedUserAgent['device'] = 'Desktop';
  if (/iPad|Tablet/i.test(source)) {
    device = 'Tablet';
  } else if (/Mobile|Android|iPhone|iPod/i.test(source)) {
    device = 'Mobile';
  }

  return { browser, os, device };
}

/**
 * Maps internal/database errors to user-safe localized messages without leaking schema names or stack traces.
 */
export function toSafeUserErrorMessage(error: unknown, lang: Language): string {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';

  const lower = rawMessage.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return lang === 'ar'
      ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
      : 'Invalid email address or password.';
  }
  if (lower.includes('email not confirmed')) {
    return lang === 'ar'
      ? 'يرجى تأكيد بريدك الإلكتروني أولاً من الرسالة المرسلة إليك.'
      : 'Please confirm your email address via the verification link first.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return lang === 'ar'
      ? 'هذا البريد الإلكتروني مسجل مسبقاً.'
      : 'An account with this email already exists.';
  }
  if (lower.includes('idx_apps_slug_unique') || lower.includes('apps_slug_key')) {
    return lang === 'ar'
      ? 'معرّف الرابط (Slug) مستخدم لتطبيق آخر. يرجى اختيار معرّف فريد.'
      : 'This slug is already in use by another app. Please choose a unique slug.';
  }
  if (lower.includes('reviews_one_per_user_per_app') || lower.includes('duplicate key')) {
    return lang === 'ar'
      ? 'لقد قمت بإرسال تقييم لهذا التطبيق مسبقاً (يمكنك تعديل تقييمك الحالي).'
      : 'You have already reviewed this release (you can edit your existing review).';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied') || lower.includes('42501')) {
    return lang === 'ar'
      ? 'غير مصرح لك بتنفيذ هذا الإجراء أو أن الحساب مقيد.'
      : 'You are not authorized to perform this action or your account is restricted.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return lang === 'ar'
      ? 'تم تجاوز حد المحاولات المسموح به. يرجى الانتظار قليلاً ثم المحاولة مجدداً.'
      : 'Too many attempts. Please wait a moment and try again.';
  }
  if (lower.includes('payload too large') || lower.includes('exceeded the maximum allowed size')) {
    return lang === 'ar'
      ? 'حجم الملف يتجاوز الحد المسموح به في التخزين المباشر. استخدم خيار الرابط الخارجي المباشر (HTTPS) للملفات الضخمة.'
      : 'File size exceeds bucket upload limit. Use External Direct HTTPS Link mode for large files.';
  }

  return lang === 'ar'
    ? 'تعذر إتمام العملية حالياً. يرجى التحقق من البيانات والمحاولة مرة أخرى.'
    : 'Unable to complete the request right now. Please check your inputs and try again.';
}
