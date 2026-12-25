import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  UploadCloud,
  Link2,
  ShieldCheck,
  Sparkles,
  Image as ImageIcon,
  History,
  X,
  Loader2,
  CheckCircle2,
  FileArchive,
  Copy,
  Check,
  Radio,
  Users,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { getCategoryLabel } from '../../i18n/translations';
import { FormatBadge } from '../common/FormatBadge';
import {
  buildAppSlug,
  buildUpdateApiUrl,
  computeFileSha256,
  formatByteSize,
  sanitizeHttpsUrl,
  suggestUrlSlug,
  toSafeUserErrorMessage,
  validateBinaryFile,
  validateMediaImageFile,
} from '../../lib/security';
import {
  appFormSchema,
  changelogEntrySchema,
  extractFirstZodIssue,
} from '../../lib/validation';
import { fetchPublishedApps } from '../../services/appService';
import {
  addAppVersionEntry,
  createOrUpdateApp,
  deleteAppAndStorageAssets,
  deleteAppVersionEntry,
  fetchAppVersionsAdmin,
  removeStoragePathsSafely,
  uploadAppBinaryFile,
  uploadMediaImageFile,
} from '../../services/adminService';
import type {
  AppCategory,
  AppItem,
  AppUpsertPayload,
  AppVersion,
  FileFormat,
  HostingMode,
} from '../../types/database';

interface DraftFormState {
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
  initial_changelog: string;
}

const EMPTY_DRAFT: DraftFormState = {
  title: '',
  slug: '',
  tagline: '',
  short_description: '',
  target_audience: '',
  description: '',
  category: 'Apps',
  file_format: 'apk',
  hosting_mode: 'storage',
  download_url: '',
  storage_file_path: null,
  file_size: '',
  file_size_bytes: 0,
  version: '1.0.0',
  version_code: 1,
  min_supported_version_code: 1,
  force_update: false,
  sha256: '',
  icon_url: '',
  icon_storage_path: null,
  cover_url: '',
  cover_storage_path: null,
  screenshots: [],
  screenshot_storage_paths: [],
  developer: 'KRH Studio',
  req_os: 'Android 10+ / Windows 10 (64-bit)',
  req_ram: '4 GB RAM',
  req_storage: '500 MB',
  is_featured: false,
  is_verified: true,
  initial_changelog: '',
};

export const AppsManagerTab: React.FC = () => {
  const { lang, t } = useLanguage();
  const { showToast } = useToast();

  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [copiedApiAppId, setCopiedApiAppId] = useState<string | null>(null);

  // Editor Drawer/Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<AppItem | null>(null);
  const [draft, setDraft] = useState<DraftFormState>(EMPTY_DRAFT);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [saving, setSaving] = useState(false);

  // Live Hashing & Upload Progress States
  const [hashingBinary, setHashingBinary] = useState(false);
  const [binaryUploadPct, setBinaryUploadPct] = useState<number | null>(null);
  const [iconUploadPct, setIconUploadPct] = useState<number | null>(null);
  const [coverUploadPct, setCoverUploadPct] = useState<number | null>(null);
  const [shotUploadPct, setShotUploadPct] = useState<number | null>(null);

  // Changelog Manager Modal State
  const [changelogApp, setChangelogApp] = useState<AppItem | null>(null);
  const [versionsList, setVersionsList] = useState<AppVersion[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [newVerCode, setNewVerCode] = useState('');
  const [newVerBuildNum, setNewVerBuildNum] = useState<number>(1);
  const [newVerNotes, setNewVerNotes] = useState('');
  const [newVerSize, setNewVerSize] = useState('');
  const [newVerSha, setNewVerSha] = useState('');
  const [addingVersion, setAddingVersion] = useState(false);

  // Delete confirmation
  const [deletingAppId, setDeletingAppId] = useState<string | null>(null);

  const loadApps = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPublishedApps();
      setApps(data);
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setLoading(false);
    }
  }, [lang, showToast]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        a.developer.toLowerCase().includes(q) ||
        a.file_format.toLowerCase().includes(q) ||
        a.version.toLowerCase().includes(q)
    );
  }, [apps, search]);

  const handleCopyUpdateApiUrl = async (app: AppItem) => {
    if (!app.slug) {
      showToast(
        lang === 'ar'
          ? 'هذا التطبيق لا يملك معرّف رابط (Slug) بعد. افتح التعديل لإضافته.'
          : 'This app does not have a slug yet. Edit the app to set one.',
        'error'
      );
      return;
    }
    const apiUrl = buildUpdateApiUrl(app.slug);
    try {
      await navigator.clipboard.writeText(apiUrl);
      setCopiedApiAppId(app.id);
      showToast(`${t.updateApiCopied} (${apiUrl})`, 'success');
      window.setTimeout(() => {
        setCopiedApiAppId((curr) => (curr === app.id ? null : curr));
      }, 2200);
    } catch {
      showToast(
        lang === 'ar' ? 'تعذر نسخ رابط API إلى الحافظة.' : 'Could not copy API URL to clipboard.',
        'error'
      );
    }
  };

  const openCreateModal = () => {
    setEditingApp(null);
    setDraft(EMPTY_DRAFT);
    setSlugManuallyEdited(false);
    setBinaryUploadPct(null);
    setEditorOpen(true);
  };

  const openEditModal = (app: AppItem) => {
    setEditingApp(app);
    setSlugManuallyEdited(true);
    setDraft({
      title: app.title,
      slug: app.slug || suggestUrlSlug(app.title) || buildAppSlug(app.title),
      tagline: app.tagline ?? '',
      short_description: app.short_description || app.tagline || '',
      target_audience: app.target_audience ?? '',
      description: app.description,
      category: app.category,
      file_format: app.file_format,
      hosting_mode: app.hosting_mode,
      download_url: app.download_url,
      storage_file_path: app.storage_file_path,
      file_size: app.file_size,
      file_size_bytes: app.file_size_bytes,
      version: app.version,
      version_code: Number(app.version_code ?? 1),
      min_supported_version_code: Number(app.min_supported_version_code ?? 1),
      force_update: Boolean(app.force_update),
      sha256: app.sha256,
      icon_url: app.icon_url,
      icon_storage_path: app.icon_storage_path,
      cover_url: app.cover_url || app.icon_url,
      cover_storage_path: app.cover_storage_path,
      screenshots: [...(app.screenshots ?? [])],
      screenshot_storage_paths: [...(app.screenshot_storage_paths ?? [])],
      developer: app.developer,
      req_os: app.req_os,
      req_ram: app.req_ram,
      req_storage: app.req_storage,
      is_featured: app.is_featured,
      is_verified: app.is_verified,
      initial_changelog: '',
    });
    setBinaryUploadPct(null);
    setEditorOpen(true);
  };

  /**
   * Direct Upload to `krh-files` bucket:
   * 1. Strict client-side extension & MIME validation (.apk, .exe, .msi)
   * 2. Automatic Web Crypto SHA-256 calculation & formatted size extraction
   * 3. Live XMLHttpRequest upload progress to Supabase Storage
   */
  const handleDirectBinarySelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = validateBinaryFile(file);
    if (!check.valid) {
      showToast(lang === 'ar' ? check.reasonAr : check.reasonEn, 'error');
      return;
    }

    setHashingBinary(true);
    try {
      const sha = await computeFileSha256(file);
      const formattedSize = formatByteSize(file.size);

      setDraft((prev) => ({
        ...prev,
        file_format: check.format,
        sha256: sha,
        file_size: formattedSize,
        file_size_bytes: file.size,
      }));
      setHashingBinary(false);

      setBinaryUploadPct(1);
      const oldPath = draft.storage_file_path;
      const uploaded = await uploadAppBinaryFile(file, (pct) => {
        setBinaryUploadPct(pct);
      });

      // Clean up replaced draft file if it wasn't the saved app's original file
      if (oldPath && oldPath !== editingApp?.storage_file_path) {
        void removeStoragePathsSafely('krh-files', [oldPath]);
      }

      setDraft((prev) => ({
        ...prev,
        hosting_mode: 'storage',
        download_url: uploaded.publicUrl,
        storage_file_path: uploaded.storagePath,
      }));

      showToast(
        lang === 'ar'
          ? 'تم فحص الملف ببصمة SHA-256 ورفعه إلى التخزين الآمن بنجاح!'
          : 'SHA-256 computed and binary uploaded to krh-files successfully!',
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setHashingBinary(false);
      window.setTimeout(() => setBinaryUploadPct(null), 1500);
    }
  };

  /**
   * Local File SHA-256 Helper for External HTTPS Mode (>50MB files hosted on GitHub Releases / R2)
   * Computes SHA-256 & exact file size locally in browser without uploading the huge binary.
   */
  const handleLocalHashHelper = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = validateBinaryFile(file);
    if (!check.valid) {
      showToast(lang === 'ar' ? check.reasonAr : check.reasonEn, 'error');
      return;
    }

    setHashingBinary(true);
    try {
      const sha = await computeFileSha256(file);
      const formattedSize = formatByteSize(file.size);
      setDraft((prev) => ({
        ...prev,
        file_format: check.format,
        sha256: sha,
        file_size: formattedSize,
        file_size_bytes: file.size,
      }));
      showToast(
        lang === 'ar'
          ? 'تم استخراج بصمة SHA-256 وحجم الملف محلياً بنجاح!'
          : 'Computed SHA-256 checksum & file size locally!',
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setHashingBinary(false);
    }
  };

  const handleMediaUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'icon' | 'cover' | 'screenshots'
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    for (const f of files) {
      const check = validateMediaImageFile(f, 8);
      if (!check.valid) {
        showToast(lang === 'ar' ? check.reasonAr : check.reasonEn, 'error');
        return;
      }
    }

    try {
      if (kind === 'icon') {
        setIconUploadPct(5);
        const res = await uploadMediaImageFile(files[0], 'icons', setIconUploadPct);
        setDraft((prev) => ({
          ...prev,
          icon_url: res.publicUrl,
          icon_storage_path: res.storagePath,
        }));
      } else if (kind === 'cover') {
        setCoverUploadPct(5);
        const res = await uploadMediaImageFile(files[0], 'covers', setCoverUploadPct);
        setDraft((prev) => ({
          ...prev,
          cover_url: res.publicUrl,
          cover_storage_path: res.storagePath,
        }));
      } else {
        const remainingSlots = 6 - draft.screenshots.length;
        if (remainingSlots <= 0) {
          showToast(
            lang === 'ar' ? 'الحد الأقصى 6 لقطات شاشة.' : 'Maximum 6 screenshots allowed.',
            'error'
          );
          return;
        }
        const slice = files.slice(0, remainingSlots);
        setShotUploadPct(5);
        const newUrls: string[] = [];
        const newPaths: string[] = [];

        for (let i = 0; i < slice.length; i++) {
          const res = await uploadMediaImageFile(slice[i], 'screenshots', (pct) => {
            const overall = Math.round(((i + pct / 100) / slice.length) * 100);
            setShotUploadPct(overall);
          });
          newUrls.push(res.publicUrl);
          newPaths.push(res.storagePath);
        }

        setDraft((prev) => ({
          ...prev,
          screenshots: [...prev.screenshots, ...newUrls].slice(0, 6),
          screenshot_storage_paths: [...prev.screenshot_storage_paths, ...newPaths].slice(0, 6),
        }));
      }

      showToast(
        lang === 'ar' ? 'تم رفع الصورة إلى krh-media بنجاح!' : 'Media uploaded to krh-media!',
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      window.setTimeout(() => {
        setIconUploadPct(null);
        setCoverUploadPct(null);
        setShotUploadPct(null);
      }, 1000);
    }
  };

  const handleRemoveScreenshot = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      screenshots: prev.screenshots.filter((_, i) => i !== idx),
      screenshot_storage_paths: prev.screenshot_storage_paths.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();

    const resolvedCoverUrl = draft.cover_url.trim() || draft.icon_url.trim();
    const resolvedShortDesc = draft.short_description.trim();
    const resolvedTagline = draft.tagline.trim() || resolvedShortDesc.slice(0, 220);
    const resolvedSlug =
      draft.slug.trim().toLowerCase() || suggestUrlSlug(draft.title) || buildAppSlug(draft.title);

    const parsed = appFormSchema.safeParse({
      title: draft.title,
      slug: resolvedSlug,
      tagline: resolvedTagline,
      short_description: resolvedShortDesc,
      target_audience: draft.target_audience,
      description: draft.description,
      category: draft.category,
      file_format: draft.file_format,
      hosting_mode: draft.hosting_mode,
      download_url: draft.download_url,
      file_size: draft.file_size,
      file_size_bytes: Number(draft.file_size_bytes || 0),
      version: draft.version,
      version_code: Number(draft.version_code || 1),
      min_supported_version_code: Number(draft.min_supported_version_code || 1),
      force_update: Boolean(draft.force_update),
      sha256: draft.sha256.toLowerCase(),
      icon_url: draft.icon_url,
      cover_url: resolvedCoverUrl,
      screenshots: draft.screenshots,
      developer: draft.developer,
      req_os: draft.req_os,
      req_ram: draft.req_ram,
      req_storage: draft.req_storage,
      is_featured: draft.is_featured,
      is_verified: draft.is_verified,
    });

    if (!parsed.success) {
      showToast(extractFirstZodIssue(parsed.error), 'error');
      return;
    }

    const payload: AppUpsertPayload = {
      ...parsed.data,
      storage_file_path:
        parsed.data.hosting_mode === 'storage' ? draft.storage_file_path : null,
      icon_storage_path: draft.icon_storage_path,
      cover_storage_path: draft.cover_storage_path,
      screenshot_storage_paths: draft.screenshot_storage_paths,
    };

    setSaving(true);
    try {
      // If editing and binary/icon/cover storage paths changed, clean up replaced old files
      if (editingApp) {
        if (
          editingApp.storage_file_path &&
          editingApp.storage_file_path !== payload.storage_file_path
        ) {
          void removeStoragePathsSafely('krh-files', [editingApp.storage_file_path]);
        }
        const oldMediaToClean: string[] = [];
        if (
          editingApp.icon_storage_path &&
          editingApp.icon_storage_path !== payload.icon_storage_path
        ) {
          oldMediaToClean.push(editingApp.icon_storage_path);
        }
        if (
          editingApp.cover_storage_path &&
          editingApp.cover_storage_path !== payload.cover_storage_path
        ) {
          oldMediaToClean.push(editingApp.cover_storage_path);
        }
        for (const oldShotPath of editingApp.screenshot_storage_paths ?? []) {
          if (!payload.screenshot_storage_paths.includes(oldShotPath)) {
            oldMediaToClean.push(oldShotPath);
          }
        }
        if (oldMediaToClean.length > 0) {
          void removeStoragePathsSafely('krh-media', oldMediaToClean);
        }
      }

      await createOrUpdateApp(
        payload,
        editingApp?.id,
        editingApp ? undefined : draft.initial_changelog
      );

      await loadApps();
      setEditorOpen(false);
      showToast(
        lang === 'ar'
          ? editingApp
            ? 'تم حفظ تعديلات الإصدار بنجاح!'
            : 'تم نشر الإصدار الجديد بنجاح!'
          : editingApp
            ? 'Release updated successfully!'
            : 'New release published successfully!',
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteApp = async (app: AppItem) => {
    setDeletingAppId(app.id);
    try {
      await deleteAppAndStorageAssets(app);
      setApps((prev) => prev.filter((item) => item.id !== app.id));
      showToast(
        lang === 'ar'
          ? 'تم حذف الإصدار وإزالة ملفاته من Supabase Storage.'
          : 'Release and associated Storage binaries/media deleted.',
        'info'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setDeletingAppId(null);
    }
  };

  const openChangelogManager = async (app: AppItem) => {
    setChangelogApp(app);
    setNewVerCode(app.version);
    setNewVerBuildNum(Number(app.version_code ?? 1));
    setNewVerSize(app.file_size);
    setNewVerSha(app.sha256);
    setNewVerNotes('');
    setLoadingVersions(true);
    try {
      const list = await fetchAppVersionsAdmin(app.id);
      setVersionsList(list);
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleAddVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changelogApp) return;

    const parsed = changelogEntrySchema.safeParse({
      version: newVerCode,
      version_code: Number(newVerBuildNum || 1),
      changelog: newVerNotes,
      file_size: newVerSize,
      sha256: newVerSha,
    });

    if (!parsed.success) {
      showToast(extractFirstZodIssue(parsed.error), 'error');
      return;
    }

    setAddingVersion(true);
    try {
      const entry = await addAppVersionEntry({
        appId: changelogApp.id,
        version: parsed.data.version,
        versionCode: parsed.data.version_code,
        changelog: parsed.data.changelog,
        fileSize: parsed.data.file_size,
        sha256: parsed.data.sha256,
      });
      setVersionsList((prev) => [entry, ...prev]);
      setNewVerNotes('');
      showToast(
        lang === 'ar' ? 'تمت إضافة سجل الإصدار!' : 'Changelog version added!',
        'success'
      );
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    } finally {
      setAddingVersion(false);
    }
  };

  const handleDeleteVersion = async (versionId: string) => {
    try {
      await deleteAppVersionEntry(versionId);
      setVersionsList((prev) => prev.filter((v) => v.id !== versionId));
    } catch (err) {
      showToast(toSafeUserErrorMessage(err, lang), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-3xl border border-subtle bg-surface p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-black text-fg">
            {lang === 'ar' ? 'إدارة التطبيقات والألعاب والأدوات' : 'Apps & Games Release Manager'}
          </h2>
          <p className="text-xs text-fg-muted">
            {lang === 'ar'
              ? 'رفع مباشر إلى Supabase Storage أو روابط HTTPS خارجية مع حساب SHA-256 تلقائياً'
              : 'Dual hosting (Supabase Storage or External HTTPS) with automatic Web Crypto SHA-256 hashing'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-fg-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'ar' ? 'بحث في الإصدارات...' : 'Search releases...'}
              className="w-56 rounded-xl border border-subtle bg-elevated py-2 ps-9 pe-3 text-xs text-fg focus:border-accent focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-extrabold text-accent-fg shadow-glow-sm hover:bg-accent-hover transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>{lang === 'ar' ? 'إضافة إصدار جديد' : 'Add New Release'}</span>
          </button>
        </div>
      </div>

      {/* Catalog Table */}
      {loading ? (
        <div className="flex items-center justify-center rounded-3xl border border-subtle bg-surface py-20">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="rounded-3xl border border-subtle bg-surface py-16 text-center">
          <FileArchive className="mx-auto mb-3 h-10 w-10 text-accent" />
          <p className="text-sm font-extrabold text-fg">
            {lang === 'ar' ? 'لا توجد إصدارات لعرضها' : 'No releases found'}
          </p>
          <p className="mt-1 text-xs text-fg-muted">
            {lang === 'ar'
              ? 'اضغط "إضافة إصدار جديد" لرفع أول تطبيق أو لعبة.'
              : 'Click "Add New Release" to publish your first APK, EXE, or MSI.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-subtle bg-surface shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-subtle bg-elevated/70 text-[11px] font-extrabold uppercase text-fg-muted">
                  <th className="px-4 py-3.5 text-start">
                    {lang === 'ar' ? 'التطبيق / اللعبة' : 'Release'}
                  </th>
                  <th className="px-3 py-3.5 text-start">
                    {lang === 'ar' ? 'الصيغة / الاستضافة' : 'Format / Hosting'}
                  </th>
                  <th className="px-3 py-3.5 text-start">
                    {lang === 'ar' ? 'الإصدار / الحجم' : 'Version / Size'}
                  </th>
                  <th className="px-3 py-3.5 text-start">
                    {lang === 'ar' ? 'التحميلات' : 'Downloads'}
                  </th>
                  <th className="px-4 py-3.5 text-end">
                    {lang === 'ar' ? 'إدارة' : 'Manage'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {filteredApps.map((app) => {
                  const safeIcon = sanitizeHttpsUrl(app.icon_url);
                  return (
                    <tr key={app.id} className="hover:bg-elevated/35">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {safeIcon && (
                            <img
                              src={safeIcon}
                              alt={app.title}
                              className="h-10 w-10 rounded-xl border border-subtle bg-elevated object-cover"
                            />
                          )}
                          <div>
                            <div className="flex items-center gap-1.5 font-extrabold text-fg">
                              <span>{app.title}</span>
                              {app.is_featured && (
                                <Sparkles className="h-3.5 w-3.5 text-accent" />
                              )}
                              {app.force_update && (
                                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-500">
                                  {lang === 'ar' ? 'تحديث إجباري' : 'Force OTA'}
                                </span>
                              )}
                            </div>
                            <span className="block text-[11px] text-fg-muted">
                              {getCategoryLabel(app.category, lang)} • {app.developer}
                              {app.slug ? (
                                <span dir="ltr" className="ms-1.5 font-mono text-accent/90">
                                  /{app.slug}
                                </span>
                              ) : null}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <FormatBadge format={app.file_format} />
                          <span className="rounded-md border border-subtle bg-elevated px-2 py-0.5 text-[10px] font-bold text-fg-secondary">
                            {app.hosting_mode === 'storage' ? 'Storage' : 'HTTPS CDN'}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 font-mono text-fg-secondary" dir="ltr">
                        v{app.version} <span className="text-fg-muted">(#{app.version_code})</span> • {app.file_size}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 font-mono font-bold text-fg">
                        {app.downloads.toLocaleString()}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleCopyUpdateApiUrl(app)}
                            title={
                              app.slug
                                ? buildUpdateApiUrl(app.slug)
                                : t.copyUpdateApi
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-accent/35 bg-accent/10 px-2.5 py-1.5 font-bold text-accent hover:bg-accent hover:text-accent-fg transition-colors"
                          >
                            {copiedApiAppId === app.id ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span className="hidden lg:inline">{t.copyUpdateApi}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void openChangelogManager(app)}
                            title={lang === 'ar' ? 'إدارة سجل التحديثات' : 'Manage Changelog'}
                            className="inline-flex items-center gap-1 rounded-xl border border-subtle bg-elevated px-2.5 py-1.5 font-bold text-fg-secondary hover:border-accent/40 hover:text-fg"
                          >
                            <History className="h-3.5 w-3.5 text-accent" />
                            <span className="hidden sm:inline">
                              {lang === 'ar' ? 'السجل' : 'Changelog'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(app)}
                            className="inline-flex items-center gap-1 rounded-xl border border-subtle bg-elevated px-2.5 py-1.5 font-bold text-fg hover:border-accent/40"
                          >
                            <Edit3 className="h-3.5 w-3.5 text-accent" />
                            <span>{lang === 'ar' ? 'تعديل' : 'Edit'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={deletingAppId === app.id}
                            onClick={() => {
                              const ok = window.confirm(
                                lang === 'ar'
                                  ? `هل أنت متأكد من حذف "${app.title}" نهائياً مع كافة ملفاته المرفوعة من Storage؟`
                                  : `Permanently delete "${app.title}" and remove its uploaded binary & media from Supabase Storage?`
                              );
                              if (ok) void handleDeleteApp(app);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 font-bold text-rose-400 hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            {deletingAppId === app.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT APP MODAL */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-4 py-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-4xl rounded-3xl border border-subtle bg-surface p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="absolute end-5 top-5 rounded-xl p-2 text-fg-muted hover:bg-elevated hover:text-fg"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-xl font-black text-fg">
              {editingApp
                ? lang === 'ar'
                  ? `تعديل: ${editingApp.title}`
                  : `Edit Release: ${editingApp.title}`
                : lang === 'ar'
                  ? 'نشر تطبيق أو لعبة جديدة'
                  : 'Publish New App / Game Release'}
            </h3>

            <form onSubmit={(e) => void handleSaveApp(e)} className="mt-6 space-y-6">
              {/* 1. Basic Metadata */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-fg-secondary">
                    {lang === 'ar' ? 'اسم التطبيق / اللعبة *' : 'Title *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={draft.title}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        title: nextTitle,
                        slug:
                          !editingApp && !slugManuallyEdited
                            ? suggestUrlSlug(nextTitle)
                            : prev.slug,
                      }));
                    }}
                    className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-sm text-fg focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-fg-secondary">
                    {t.appSlug} *
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    maxLength={100}
                    placeholder="my-awesome-game"
                    value={draft.slug}
                    onChange={(e) => {
                      setSlugManuallyEdited(true);
                      const cleaned = e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]+/g, '-');
                      setDraft({ ...draft, slug: cleaned });
                    }}
                    className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 font-mono text-sm text-fg focus:border-accent focus:outline-none"
                  />
                  {draft.slug && (
                    <p dir="ltr" className="mt-1 truncate font-mono text-[10px] text-accent">
                      {buildUpdateApiUrl(draft.slug)}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-fg-secondary">
                    {lang === 'ar' ? 'المطور / الناشر *' : 'Developer / Publisher *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={draft.developer}
                    onChange={(e) => setDraft({ ...draft, developer: e.target.value })}
                    className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-sm text-fg focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-fg-secondary">
                    <Users className="h-3.5 w-3.5 text-accent" />
                    <span>{t.targetAudience}</span>
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    placeholder={
                      lang === 'ar'
                        ? 'مثال: الطلاب، اللاعبون +12، مستخدمو ويندوز المحترفون'
                        : 'e.g. Students, Gamers 12+, Windows Power Users'
                    }
                    value={draft.target_audience}
                    onChange={(e) => setDraft({ ...draft, target_audience: e.target.value })}
                    className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-sm text-fg focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-fg-secondary">
                    {lang === 'ar' ? 'القسم *' : 'Category *'}
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value as AppCategory })
                    }
                    className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-sm font-bold text-fg focus:border-accent focus:outline-none"
                  >
                    <option value="Games">{getCategoryLabel('Games', lang)}</option>
                    <option value="Apps">{getCategoryLabel('Apps', lang)}</option>
                    <option value="Tools">{getCategoryLabel('Tools', lang)}</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-fg-secondary">
                      {lang === 'ar' ? 'صيغة الحزمة *' : 'Format *'}
                    </label>
                    <select
                      value={draft.file_format}
                      onChange={(e) =>
                        setDraft({ ...draft, file_format: e.target.value as FileFormat })
                      }
                      className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2.5 font-mono text-sm font-bold uppercase text-fg focus:border-accent focus:outline-none"
                    >
                      <option value="apk">.APK (Android)</option>
                      <option value="exe">.EXE (Windows)</option>
                      <option value="msi">.MSI (Installer)</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-fg-secondary">
                      {lang === 'ar' ? 'رقم الإصدار *' : 'Version *'}
                    </label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      placeholder="1.0.0"
                      value={draft.version}
                      onChange={(e) => setDraft({ ...draft, version: e.target.value })}
                      className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2.5 font-mono text-sm text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* 1b. OTA Auto-Update Configuration */}
              <div className="rounded-2xl border border-subtle bg-elevated/45 p-4 space-y-4">
                <div className="flex items-center gap-2 text-xs font-black text-fg">
                  <Radio className="h-4 w-4 text-accent" />
                  <span>{t.otaUpdateSection}</span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-fg-secondary">
                      {t.versionCode} *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      required
                      dir="ltr"
                      value={draft.version_code}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          version_code: Math.max(1, parseInt(e.target.value || '1', 10) || 1),
                        })
                      }
                      className="w-full rounded-xl border border-subtle bg-surface px-3 py-2 font-mono text-sm font-bold text-fg focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-fg-secondary">
                      {t.minSupportedVersionCode} *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      required
                      dir="ltr"
                      value={draft.min_supported_version_code}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          min_supported_version_code: Math.max(
                            1,
                            parseInt(e.target.value || '1', 10) || 1
                          ),
                        })
                      }
                      className="w-full rounded-xl border border-subtle bg-surface px-3 py-2 font-mono text-sm font-bold text-fg focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div className="flex items-end pb-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs font-extrabold text-amber-500">
                      <input
                        type="checkbox"
                        checked={draft.force_update}
                        onChange={(e) =>
                          setDraft({ ...draft, force_update: e.target.checked })
                        }
                        className="h-4 w-4 rounded accent-amber-500"
                      />
                      <span>{t.forceUpdate}</span>
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-fg-secondary">
                  {t.shortDescription}
                </label>
                <input
                  type="text"
                  maxLength={300}
                  placeholder={
                    lang === 'ar'
                      ? 'ملخص قصير من جملة أو جملتين يظهر في بطاقات المتجر...'
                      : 'Concise 1-2 sentence summary displayed on store cards...'
                  }
                  value={draft.short_description}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      short_description: e.target.value,
                      tagline: e.target.value.slice(0, 220),
                    })
                  }
                  className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-sm text-fg focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-fg-secondary">
                  {lang === 'ar' ? 'الوصف الكامل والتفاصيل *' : 'Full Description *'}
                </label>
                <textarea
                  rows={4}
                  required
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="w-full rounded-xl border border-subtle bg-elevated p-3.5 text-sm text-fg focus:border-accent focus:outline-none"
                />
              </div>

              {/* 2. Dual File Hosting Mode + Automatic Web Crypto SHA-256 Hashing */}
              <div className="rounded-2xl border border-accent/35 bg-elevated/50 p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-black text-fg">
                    <ShieldCheck className="h-5 w-5 text-accent" />
                    {lang === 'ar'
                      ? 'استضافة الحزمة والفحص الأمني SHA-256'
                      : 'Package Hosting & Automatic SHA-256 Hashing'}
                  </span>

                  <div className="inline-flex rounded-xl border border-subtle bg-surface p-1">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, hosting_mode: 'storage' })}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                        draft.hosting_mode === 'storage'
                          ? 'bg-accent text-accent-fg'
                          : 'text-fg-secondary hover:text-fg'
                      }`}
                    >
                      <UploadCloud className="h-3.5 w-3.5" />
                      <span>
                        {lang === 'ar' ? 'رفع مباشر (krh-files)' : 'Direct Storage Upload'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, hosting_mode: 'external' })}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                        draft.hosting_mode === 'external'
                          ? 'bg-accent text-accent-fg'
                          : 'text-fg-secondary hover:text-fg'
                      }`}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>
                        {lang === 'ar' ? 'رابط خارجي مباشر (HTTPS)' : 'External HTTPS (>50MB)'}
                      </span>
                    </button>
                  </div>
                </div>

                {draft.hosting_mode === 'storage' ? (
                  <div className="space-y-3">
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-accent/40 bg-surface/80 px-4 py-6 text-center hover:border-accent transition-colors">
                      <UploadCloud className="mb-2 h-8 w-8 text-accent" />
                      <span className="text-xs font-extrabold text-fg">
                        {lang === 'ar'
                          ? 'اختر ملف (.apk أو .exe أو .msi) للرفع المباشر وحساب بصمة SHA-256 تلقائياً'
                          : 'Select .apk, .exe, or .msi file to auto-compute SHA-256 & upload to krh-files'}
                      </span>
                      <input
                        type="file"
                        accept=".apk,.exe,.msi"
                        onChange={(e) => void handleDirectBinarySelect(e)}
                        className="hidden"
                      />
                    </label>

                    {hashingBinary && (
                      <div className="flex items-center gap-2 text-xs font-bold text-accent">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>
                          {lang === 'ar'
                            ? 'جاري حساب البصمة الرقمية SHA-256 عبر Web Crypto API...'
                            : 'Computing cryptographic SHA-256 checksum via Web Crypto API...'}
                        </span>
                      </div>
                    )}

                    {binaryUploadPct !== null && (
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-bold text-accent">
                          <span>
                            {lang === 'ar' ? 'تقدم الرفع إلى krh-files' : 'Uploading to krh-files'}
                          </span>
                          <span dir="ltr">{binaryUploadPct}%</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface">
                          <div
                            className="h-full bg-accent transition-all duration-200"
                            style={{ width: `${binaryUploadPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {draft.download_url && (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span className="truncate font-mono" dir="ltr">
                          {draft.download_url}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-fg-secondary">
                        {lang === 'ar'
                          ? 'رابط التحميل الخارجي المباشر (يجب أن يبدأ بـ https://) *'
                          : 'External Direct HTTPS Download URL (GitHub Releases / R2) *'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        required
                        placeholder="https://github.com/org/repo/releases/download/v1.0/game-setup.exe"
                        value={draft.download_url}
                        onChange={(e) => setDraft({ ...draft, download_url: e.target.value })}
                        className="w-full rounded-xl border border-subtle bg-surface px-3.5 py-2.5 font-mono text-xs text-fg focus:border-accent focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-subtle bg-surface p-3">
                      <span className="text-xs text-fg-secondary">
                        {lang === 'ar'
                          ? 'أداة مساعدة: اختر الملف من جهازك لاستخراج SHA-256 والحجم تلقائياً دون رفعه:'
                          : 'Helper: Pick local file to auto-extract SHA-256 & size without uploading:'}
                      </span>
                      <label className="cursor-pointer rounded-lg bg-accent/15 px-3 py-1.5 text-xs font-extrabold text-accent hover:bg-accent hover:text-accent-fg transition-colors">
                        <span>
                          {hashingBinary
                            ? lang === 'ar'
                              ? 'جاري الفحص...'
                              : 'Hashing...'
                            : lang === 'ar'
                              ? 'فحص ملف محلي'
                              : 'Hash Local File'}
                        </span>
                        <input
                          type="file"
                          accept=".apk,.exe,.msi"
                          onChange={(e) => void handleLocalHashHelper(e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {/* SHA-256 & File Size Fields */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-fg-secondary">
                      SHA-256 Checksum (64 Hex) *
                    </label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      maxLength={64}
                      placeholder="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
                      value={draft.sha256}
                      onChange={(e) => setDraft({ ...draft, sha256: e.target.value.trim() })}
                      className="w-full rounded-xl border border-subtle bg-surface px-3 py-2 font-mono text-xs text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-fg-secondary">
                      {lang === 'ar' ? 'حجم الملف المنسق *' : 'Formatted File Size *'}
                    </label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      placeholder="48.50 MB"
                      value={draft.file_size}
                      onChange={(e) => setDraft({ ...draft, file_size: e.target.value })}
                      className="w-full rounded-xl border border-subtle bg-surface px-3 py-2 font-mono text-xs text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Media Uploads (`krh-media` bucket) */}
              <div className="rounded-2xl border border-subtle bg-elevated/40 p-5 space-y-4">
                <h4 className="flex items-center gap-2 text-sm font-black text-fg">
                  <ImageIcon className="h-4 w-4 text-accent" />
                  <span>
                    {lang === 'ar'
                      ? 'الوسائط والصور (سلة krh-media — PNG/JPG/WEBP)'
                      : 'Media Assets (krh-media bucket — PNG/JPG/WEBP)'}
                  </span>
                </h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* App Icon */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-fg-secondary">
                        {lang === 'ar' ? 'أيقونة التطبيق *' : 'App Icon *'}
                      </label>
                      <label className="cursor-pointer rounded-lg bg-accent/15 px-2.5 py-1 text-[11px] font-extrabold text-accent hover:bg-accent hover:text-accent-fg">
                        <span>
                          {iconUploadPct !== null
                            ? `${iconUploadPct}%`
                            : lang === 'ar'
                              ? 'رفع صورة'
                              : 'Upload Icon'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => void handleMediaUpload(e, 'icon')}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="url"
                      required
                      dir="ltr"
                      placeholder="https://..."
                      value={draft.icon_url}
                      onChange={(e) => setDraft({ ...draft, icon_url: e.target.value })}
                      className="w-full rounded-xl border border-subtle bg-surface px-3 py-2 font-mono text-xs text-fg focus:border-accent focus:outline-none"
                    />
                  </div>

                  {/* Cover Banner */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-fg-secondary">
                        {lang === 'ar'
                          ? 'صورة الغلاف العريضة (اختياري — تستخدم الأيقونة إن تُركت فارغة)'
                          : 'Wide Cover Banner (Optional — defaults to Icon if empty)'}
                      </label>
                      <label className="cursor-pointer rounded-lg bg-accent/15 px-2.5 py-1 text-[11px] font-extrabold text-accent hover:bg-accent hover:text-accent-fg">
                        <span>
                          {coverUploadPct !== null
                            ? `${coverUploadPct}%`
                            : lang === 'ar'
                              ? 'رفع غلاف'
                              : 'Upload Cover'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => void handleMediaUpload(e, 'cover')}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="https://..."
                      value={draft.cover_url}
                      onChange={(e) => setDraft({ ...draft, cover_url: e.target.value })}
                      className="w-full rounded-xl border border-subtle bg-surface px-3 py-2 font-mono text-xs text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                {/* Up to 6 Screenshots (Completely Optional) */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-fg-secondary">
                      {lang === 'ar'
                        ? `لقطات الشاشة والمعرض — اختياري (${draft.screenshots.length} / 6)`
                        : `Gallery / Square Screenshots — Optional (${draft.screenshots.length} / 6)`}
                    </span>
                    {draft.screenshots.length < 6 && (
                      <label className="cursor-pointer rounded-lg bg-accent/15 px-3 py-1 text-[11px] font-extrabold text-accent hover:bg-accent hover:text-accent-fg">
                        <span>
                          {shotUploadPct !== null
                            ? `${shotUploadPct}%`
                            : lang === 'ar'
                              ? '+ رفع لقطات شاشة'
                              : '+ Upload Screenshots'}
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => void handleMediaUpload(e, 'screenshots')}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {draft.screenshots.length > 0 && (
                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                      {draft.screenshots.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative aspect-video overflow-hidden rounded-xl border border-subtle bg-surface"
                        >
                          <img src={url} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemoveScreenshot(idx)}
                            className="absolute end-1 top-1 rounded-md bg-black/75 p-1 text-rose-400 hover:bg-rose-500 hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 4. System Requirements & Flags */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-fg-secondary">
                    {lang === 'ar' ? 'متطلب نظام التشغيل' : 'OS Requirement'}
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.req_os}
                    onChange={(e) => setDraft({ ...draft, req_os: e.target.value })}
                    className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2 text-xs text-fg focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-fg-secondary">
                    {lang === 'ar' ? 'الذاكرة العشوائية (RAM)' : 'RAM Requirement'}
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.req_ram}
                    onChange={(e) => setDraft({ ...draft, req_ram: e.target.value })}
                    className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2 text-xs text-fg focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-fg-secondary">
                    {lang === 'ar' ? 'المساحة التخزينية' : 'Storage Space'}
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.req_storage}
                    onChange={(e) => setDraft({ ...draft, req_storage: e.target.value })}
                    className="w-full rounded-xl border border-subtle bg-elevated px-3 py-2 text-xs text-fg focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              {!editingApp && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-fg-secondary">
                    {lang === 'ar'
                      ? 'ملاحظات الإصدار الأولي (Changelog - اختياري)'
                      : 'Initial Release Changelog Notes (Optional)'}
                  </label>
                  <textarea
                    rows={2}
                    value={draft.initial_changelog}
                    onChange={(e) =>
                      setDraft({ ...draft, initial_changelog: e.target.value })
                    }
                    placeholder={
                      lang === 'ar'
                        ? 'مثال: الإصدار الرسمي الأول مع تحسينات الأداء...'
                        : 'e.g. Initial verified release with full offline support...'
                    }
                    className="w-full rounded-xl border border-subtle bg-elevated p-3 text-xs text-fg focus:border-accent focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-fg">
                  <input
                    type="checkbox"
                    checked={draft.is_featured}
                    onChange={(e) =>
                      setDraft({ ...draft, is_featured: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-emerald-500"
                  />
                  <span>
                    {lang === 'ar'
                      ? 'تمييز هذا الإصدار في الواجهة الرئيسية (Featured)'
                      : 'Mark as Featured Spotlight Release'}
                  </span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-fg">
                  <input
                    type="checkbox"
                    checked={draft.is_verified}
                    onChange={(e) =>
                      setDraft({ ...draft, is_verified: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-emerald-500"
                  />
                  <span>
                    {lang === 'ar'
                      ? 'إظهار شارة التحقق الأمني (Verified Safe)'
                      : 'Display Verified Safe Badge'}
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-subtle pt-4">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-xl border border-subtle bg-elevated px-5 py-2.5 text-xs font-bold text-fg-secondary hover:text-fg"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving || hashingBinary || binaryUploadPct !== null}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-xs font-extrabold text-accent-fg shadow-glow-sm hover:bg-accent-hover disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {editingApp
                      ? lang === 'ar'
                        ? 'حفظ التغييرات'
                        : 'Save Changes'
                      : lang === 'ar'
                        ? 'نشر الإصدار الآن'
                        : 'Publish Release'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGELOG / VERSION HISTORY MODAL */}
      {changelogApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-subtle bg-surface p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setChangelogApp(null)}
              className="absolute end-4 top-4 rounded-xl p-2 text-fg-muted hover:bg-elevated hover:text-fg"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="flex items-center gap-2 text-lg font-black text-fg">
              <History className="h-5 w-5 text-accent" />
              <span>
                {lang === 'ar'
                  ? `سجل التحديثات: ${changelogApp.title}`
                  : `Version History: ${changelogApp.title}`}
              </span>
            </h3>

            <form
              onSubmit={(e) => void handleAddVersion(e)}
              className="mt-4 space-y-3 rounded-2xl border border-subtle bg-elevated/60 p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-fg-secondary">
                    {lang === 'ar' ? 'رقم الإصدار *' : 'Version *'}
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={newVerCode}
                    onChange={(e) => setNewVerCode(e.target.value)}
                    className="w-full rounded-xl border border-subtle bg-surface px-3 py-2 font-mono text-xs text-fg"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-fg-secondary">
                    {lang === 'ar' ? 'رقم البناء (Code)' : 'Version Code'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    dir="ltr"
                    value={newVerBuildNum}
                    onChange={(e) =>
                      setNewVerBuildNum(Math.max(1, parseInt(e.target.value || '1', 10) || 1))
                    }
                    className="w-full rounded-xl border border-subtle bg-surface px-3 py-2 font-mono text-xs text-fg"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-fg-secondary">
                    {lang === 'ar' ? 'حجم الحزمة (اختياري)' : 'Package Size (Optional)'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newVerSize}
                    onChange={(e) => setNewVerSize(e.target.value)}
                    className="w-full rounded-xl border border-subtle bg-surface px-3 py-2 font-mono text-xs text-fg"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-fg-secondary">
                  {lang === 'ar' ? 'تفاصيل التحديث *' : 'Changelog Notes *'}
                </label>
                <textarea
                  rows={3}
                  required
                  value={newVerNotes}
                  onChange={(e) => setNewVerNotes(e.target.value)}
                  className="w-full rounded-xl border border-subtle bg-surface p-3 text-xs text-fg"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={addingVersion}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-extrabold text-accent-fg hover:bg-accent-hover"
                >
                  {addingVersion && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{lang === 'ar' ? '+ إضافة للسجل' : '+ Add Entry'}</span>
                </button>
              </div>
            </form>

            <div className="mt-5 space-y-3">
              {loadingVersions ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-accent" />
                </div>
              ) : versionsList.length === 0 ? (
                <p className="py-6 text-center text-xs text-fg-muted">
                  {lang === 'ar' ? 'لا توجد إدخالات سجل بعد.' : 'No changelog entries yet.'}
                </p>
              ) : (
                versionsList.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-subtle bg-elevated/40 p-3.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span dir="ltr" className="font-mono text-xs font-extrabold text-accent">
                          v{v.version}
                        </span>
                        <span className="text-[11px] text-fg-muted">
                          {new Date(v.released_at).toLocaleDateString(
                            lang === 'ar' ? 'ar-EG' : 'en-US'
                          )}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-xs text-fg-secondary">
                        {v.changelog}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteVersion(v.id)}
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
