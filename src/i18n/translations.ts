import type {
  AppCategory,
  BugReportReason,
  Language,
  SortOption,
  StoreLayout,
  ThemeId,
} from '../types/database';

export const THEME_CATALOG: ReadonlyArray<{
  id: ThemeId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  bgPreview: string;
  surfacePreview: string;
  accentPreview: string;
  isLight?: boolean;
}> = [
  {
    id: 'cyber-emerald',
    nameAr: 'سايبر إيميرالد',
    nameEn: 'Cyber Emerald',
    descAr: 'داكن أوبسيديان عميق مع توهج الزمرد النيوني',
    descEn: 'Deep obsidian dark with neon emerald accents',
    bgPreview: '#070b0e',
    surfacePreview: '#0d1318',
    accentPreview: '#10b981',
  },
  {
    id: 'royal-violet',
    nameAr: 'رويال فايوليت',
    nameEn: 'Royal Violet',
    descAr: 'كحلي ليلي داكن مع لمسات البنفسج الكهربائي',
    descEn: 'Midnight indigo dark with electric violet accents',
    bgPreview: '#0a0914',
    surfacePreview: '#110f21',
    accentPreview: '#8b5cf6',
  },
  {
    id: 'crimson-forge',
    nameAr: 'كريمسون فورج',
    nameEn: 'Crimson Forge',
    descAr: 'كربوني داكن بطابع الرياضات الإلكترونية القرمزي',
    descEn: 'Carbon dark with esports crimson-red accents',
    bgPreview: '#0c0a0b',
    surfacePreview: '#141113',
    accentPreview: '#f43f5e',
  },
  {
    id: 'ocean-frost',
    nameAr: 'أوشن فروست',
    nameEn: 'Ocean Frost',
    descAr: 'أزرق بحري عميق مع توهج السيان الجليدي',
    descEn: 'Deep navy dark with ice-cyan accents',
    bgPreview: '#060d17',
    surfacePreview: '#0b1626',
    accentPreview: '#06b6d4',
  },
  {
    id: 'midnight-gold',
    nameAr: 'ميدنايت جولد',
    nameEn: 'Midnight Gold',
    descAr: 'فحمي مطفي فاخر مع لمسات الذهب المعدني',
    descEn: 'Matte charcoal dark with luxury metallic gold accents',
    bgPreview: '#0d0c0a',
    surfacePreview: '#161411',
    accentPreview: '#f59e0b',
  },
  {
    id: 'clean-slate',
    nameAr: 'كلين سليت (نهاري)',
    nameEn: 'Clean Slate (Light)',
    descAr: 'وضع نهاري احترافي عالي التباين مع أزرق الكوبالت',
    descEn: 'Crisp high-contrast light professional theme with cobalt blue',
    bgPreview: '#f5f8fc',
    surfacePreview: '#ffffff',
    accentPreview: '#2563eb',
    isLight: true,
  },
];

export const LAYOUT_CATALOG: ReadonlyArray<{
  id: StoreLayout;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    id: 'grid',
    nameAr: 'شبكة المتجر (Grid)',
    nameEn: 'Modern Store Grid',
    descAr: 'بطاقات متجاوبة من 3 أعمدة مع صور الغلاف والشارات والتقييم والتحميل السريع',
    descEn: 'Responsive 3-column store cards with covers, platform badges, ratings & quick download',
  },
  {
    id: 'bento',
    nameAr: 'شبكة بينتو الذكية (Bento)',
    nameEn: 'Asymmetric Bento Grid',
    descAr: 'عرض غير متماثل يبرز الإصدار المميز في بطاقة كبرى بجانب بطاقات منظمة',
    descEn: 'Spotlight hero tile for newest/featured release paired with structured secondary tiles',
  },
  {
    id: 'compact',
    nameAr: 'الجدول التقني المكثف (Compact)',
    nameEn: 'Technical Compact Table',
    descAr: 'قائمة تقنية عالية الكثافة تعرض الإصدار والصيغة والحجم وبصمة SHA-256 والتحميل المباشر',
    descEn: 'High-density technical list displaying version, format, size, SHA-256 preview & direct download',
  },
  {
    id: 'showcase',
    nameAr: 'واجهة الألعاب السينمائية (Showcase)',
    nameEn: 'Gaming Hero Showcase',
    descAr: 'بانر بطولي بعرض كامل للإصدارات المميزة يتبعه قوائم أفقية مصنفة للألعاب والتطبيقات والأدوات',
    descEn: 'Full-width hero spotlight banner followed by categorized horizontal carousels',
  },
];

export function getCategoryLabel(category: AppCategory | 'all', lang: Language): string {
  if (category === 'all') return lang === 'ar' ? 'جميع الأقسام' : 'All Categories';
  const map: Record<AppCategory, { ar: string; en: string }> = {
    Games: { ar: 'الألعاب', en: 'Games' },
    Apps: { ar: 'التطبيقات', en: 'Apps' },
    Tools: { ar: 'الأدوات', en: 'Tools' },
  };
  return map[category][lang];
}

export function getSortLabel(sort: SortOption, lang: Language): string {
  const map: Record<SortOption, { ar: string; en: string }> = {
    newest: { ar: 'الأحدث إصداراً', en: 'Newest Releases' },
    most_downloaded: { ar: 'الأكثر تحميلاً', en: 'Most Downloaded' },
    highest_rated: { ar: 'الأعلى تقييماً', en: 'Highest Rated' },
  };
  return map[sort][lang];
}

export function getBugReasonLabel(reason: BugReportReason, lang: Language): string {
  const map: Record<BugReportReason, { ar: string; en: string }> = {
    broken_link: { ar: 'رابط التحميل لا يعمل / معطل', en: 'Broken or Dead Download Link' },
    corrupted_file: { ar: 'الملف تالف أو لا يعمل بعد التحميل', en: 'Corrupted File / Installer Error' },
    wrong_version: { ar: 'إصدار قديم أو بيانات غير مطابقة', en: 'Outdated Version / Mismatched Info' },
    security_concern: { ar: 'ملاحظة أمنية أو عدم تطابق SHA-256', en: 'Security Concern / SHA-256 Mismatch' },
    other: { ar: 'مشكلة أخرى', en: 'Other Issue' },
  };
  return map[reason][lang];
}

export const translations = {
  ar: {
    brandSubtitle: 'منصة توزيع التطبيقات والألعاب',
    searchPlaceholder: 'ابحث عن تطبيق، لعبة، أداة، أو مطور...',
    signIn: 'تسجيل الدخول',
    signUp: 'إنشاء حساب',
    signOut: 'تسجيل الخروج',
    adminDashboard: 'لوحة تحكم الإدارة',
    backToStore: 'العودة إلى المتجر',
    favoritesOnly: 'المفضلة',
    allFormats: 'كل الصيغ',
    verifiedSafe: 'موثق ومفحوص أمنياً',
    downloadNow: 'تحميل مباشر',
    details: 'التفاصيل',
    featuredBadge: 'إصدار مميز',
    downloadsCount: 'تحميل',
    reviewsCount: 'تقييم',
    noAppsFoundTitle: 'لا توجد إصدارات مطابقة للبحث',
    noAppsFoundDesc: 'جرّب تغيير معايير التصفية أو مسح كلمات البحث لعرض كافة التطبيقات والألعاب.',
    emptyCatalogTitle: 'لم يتم نشر أي إصدارات بعد',
    emptyCatalogDesc: 'يمكن لمدير المنصة إضافة التطبيقات والألعاب من لوحة تحكم الإدارة.',
    resetFilters: 'إعادة ضبط الفلاتر',
    version: 'الإصدار',
    fileSize: 'حجم الملف',
    releaseDate: 'تاريخ النشر',
    developer: 'المطور / الناشر',
    targetAudience: 'الفئة المستهدفة',
    copyUpdateApi: 'نسخ رابط API التحديث',
    updateApiCopied: 'تم نسخ رابط التحديث التلقائي (OTA)!',
    otaUpdateSection: 'إعدادات التحديث التلقائي عبر الهواء (OTA Auto-Update)',
    appSlug: 'معرّف الرابط (Slug)',
    versionCode: 'رقم البناء (Version Code)',
    minSupportedVersionCode: 'أدنى رقم بناء مدعوم (Min Supported)',
    forceUpdate: 'تحديث إجباري (Force Update)',
    shortDescription: 'الوصف المختصر لبطاقات المتجر',
    format: 'صيغة الحزمة',
    systemRequirements: 'متطلبات التشغيل',
    reqOs: 'نظام التشغيل',
    reqRam: 'الذاكرة العشوائية (RAM)',
    reqStorage: 'المساحة التخزينية',
    sha256Title: 'التحقق الأمني وبصمة الملف (SHA-256)',
    sha256Desc: 'تم حساب البصمة الرقمية المشفرة لهذا الملف للتأكد من سلامته وعدم التلاعب به.',
    copyHash: 'نسخ البصمة',
    copied: 'تم النسخ!',
    qrTitle: 'التحميل الفوري للجوال عبر رمز QR',
    qrApkHighlight: 'مُحسّن لأجهزة أندرويد (.APK) — امسح الرمز بكاميرا هاتفك للتحميل المباشر',
    qrDesktopDesc: 'امسح الرمز لمشاركة أو فتح رابط التحميل المباشر على جهاز آخر',
    screenshotsTitle: 'لقطات الشاشة والمعاينة',
    descriptionTitle: 'نبذة وتفاصيل الإصدار',
    changelogTitle: 'سجل التحديثات والإصدارات',
    noChangelog: 'هذا هو الإصدار الأولي المنشور على المنصة.',
    shareLink: 'مشاركة الرابط',
    linkCopied: 'تم نسخ رابط الصفحة بنجاح!',
    favorite: 'إضافة للمفضلة',
    favorited: 'في المفضلة',
    reportIssue: 'الإبلاغ عن مشكلة / رابط معطل',
    reviewsTitle: 'التقييمات والمراجعات',
    writeReview: 'أضف تقييمك لهذا الإصدار',
    updateReview: 'تحديث تقييمك الحالي',
    yourRating: 'تقييمك بالنجوم',
    yourComment: 'رأيك وتجربتك مع الإصدار...',
    submitReview: 'نشر التقييم',
    deleteReview: 'حذف تقييمي',
    signInToReview: 'سجّل الدخول لإضافة تقييمك أو حفظ الإصدار في مفضلتك.',
    bannedNotice: 'تم تقييد حسابك من المشاركة في التقييمات أو البلاغات.',
    maintenanceTitle: 'المنصة في وضع الصيانة والتحديث',
    maintenanceAdminBypass: 'وضع الصيانة مفعّل حالياً للزوار — أنت تتصفح بصلاحية المدير.',
    footerSecurityNote: 'جميع الحزم المنشورة تخضع للتحقق الرقمي ببصمة SHA-256 وسياسات حماية صارمة.',
    footerRights: 'جميع الحقوق محفوظة لمنصة KRH.',
  },
  en: {
    brandSubtitle: 'Apps & Games Distribution Platform',
    searchPlaceholder: 'Search apps, games, tools, or publishers...',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    signOut: 'Sign Out',
    adminDashboard: 'Admin Dashboard',
    backToStore: 'Back to Store',
    favoritesOnly: 'Saved',
    allFormats: 'All Formats',
    verifiedSafe: 'Verified Safe',
    downloadNow: 'Direct Download',
    details: 'Details',
    featuredBadge: 'Featured Release',
    downloadsCount: 'Downloads',
    reviewsCount: 'Reviews',
    noAppsFoundTitle: 'No matching releases found',
    noAppsFoundDesc: 'Try adjusting your format/category filters or clearing your search query.',
    emptyCatalogTitle: 'No releases published yet',
    emptyCatalogDesc: 'Administrators can publish apps, games, and tools from the Admin Control Panel.',
    resetFilters: 'Reset Filters',
    version: 'Version',
    fileSize: 'File Size',
    releaseDate: 'Release Date',
    developer: 'Publisher / Developer',
    targetAudience: 'Target Audience',
    copyUpdateApi: 'Copy Update API URL',
    updateApiCopied: 'OTA Update API URL copied!',
    otaUpdateSection: 'Over-The-Air (OTA) Auto-Update Manifest Settings',
    appSlug: 'URL Slug (Unique ID)',
    versionCode: 'Version Code (Integer)',
    minSupportedVersionCode: 'Min Supported Version Code',
    forceUpdate: 'Force Update (Mandatory)',
    shortDescription: 'Short Description (Store Cards)',
    format: 'Package Format',
    systemRequirements: 'System Requirements',
    reqOs: 'Operating System',
    reqRam: 'Memory (RAM)',
    reqStorage: 'Disk Space',
    sha256Title: 'Cryptographic Security Checksum (SHA-256)',
    sha256Desc: 'Verify file integrity after downloading to ensure an authentic, untampered package.',
    copyHash: 'Copy SHA-256',
    copied: 'Copied!',
    qrTitle: 'Instant Mobile QR Download',
    qrApkHighlight: 'Optimized for Android (.APK) — Scan with your phone camera to download directly',
    qrDesktopDesc: 'Scan this QR code to open or transfer the direct HTTPS download link',
    screenshotsTitle: 'Screenshots & Media Gallery',
    descriptionTitle: 'About This Release',
    changelogTitle: 'Changelog & Version History',
    noChangelog: 'Initial verified release published on KRH.',
    shareLink: 'Share Link',
    linkCopied: 'Page URL copied to clipboard!',
    favorite: 'Save to Favorites',
    favorited: 'Saved',
    reportIssue: 'Report Issue / Broken Link',
    reviewsTitle: 'Ratings & Community Reviews',
    writeReview: 'Write a Review',
    updateReview: 'Update Your Review',
    yourRating: 'Your Star Rating',
    yourComment: 'Share your experience with this release...',
    submitReview: 'Publish Review',
    deleteReview: 'Delete My Review',
    signInToReview: 'Sign in to post a review, bookmark favorites, or report broken links.',
    bannedNotice: 'Your account is currently restricted from posting reviews or reports.',
    maintenanceTitle: 'Scheduled Platform Maintenance',
    maintenanceAdminBypass: 'Maintenance Mode is ACTIVE for public visitors — Admin bypass enabled.',
    footerSecurityNote: 'Every distributed binary is verified via SHA-256 checksums and strict storage RLS.',
    footerRights: 'All rights reserved. KRH Distribution Platform.',
  },
} as const;
