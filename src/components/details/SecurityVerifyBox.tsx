import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, Copy, Check, QrCode, Smartphone, Terminal } from 'lucide-react';
import type { AppItem } from '../../types/database';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { sanitizeHttpsUrl } from '../../lib/security';

interface SecurityVerifyBoxProps {
  app: AppItem;
}

export const SecurityVerifyBox: React.FC<SecurityVerifyBoxProps> = ({ app }) => {
  const { lang, t } = useLanguage();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const safeDownloadUrl = sanitizeHttpsUrl(app.download_url);
  const isApk = app.file_format === 'apk';

  const handleCopyChecksum = async () => {
    try {
      await navigator.clipboard.writeText(app.sha256);
      setCopied(true);
      showToast(
        lang === 'ar' ? 'تم نسخ بصمة SHA-256 إلى الحافظة' : 'SHA-256 checksum copied to clipboard',
        'success'
      );
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      showToast(
        lang === 'ar' ? 'تعذر الوصول إلى الحافظة' : 'Could not access clipboard',
        'error'
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* SHA-256 Checksum Verification Card */}
      <section className="rounded-3xl border border-emerald-500/30 bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-fg">{t.sha256Title}</h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500">
                ✓ {t.verifiedSafe}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-fg-secondary">
          {t.sha256Desc}
        </p>

        <div className="mt-3.5 rounded-2xl border border-subtle bg-elevated p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-fg-muted" dir="ltr">
              <Terminal className="h-3 w-3 text-accent" />
              SHA-256 HEX DIGEST
            </span>
            <button
              type="button"
              onClick={() => void handleCopyChecksum()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent/15 px-2.5 py-1 text-[11px] font-extrabold text-accent hover:bg-accent hover:text-accent-fg transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t.copied : t.copyHash}</span>
            </button>
          </div>
          <code
            dir="ltr"
            className="mt-2 block break-all font-mono text-xs font-medium leading-relaxed text-fg select-all"
          >
            {app.sha256}
          </code>
        </div>
      </section>

      {/* Auto-Generated QR Code Card (Highlighted for Android .APK) */}
      {safeDownloadUrl && (
        <section
          className={`rounded-3xl border p-5 shadow-sm transition-all ${
            isApk
              ? 'border-emerald-500/45 bg-gradient-to-br from-emerald-500/10 via-surface to-surface shadow-glow-sm'
              : 'border-subtle bg-surface'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  isApk ? 'bg-emerald-500 text-slate-950' : 'bg-accent/15 text-accent'
                }`}
              >
                {isApk ? <Smartphone className="h-5 w-5" /> : <QrCode className="h-5 w-5" />}
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-fg">{t.qrTitle}</h3>
                {isApk && (
                  <span className="text-[11px] font-bold text-emerald-500">
                    Android Direct APK Scan
                  </span>
                )}
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-fg-secondary">
            {isApk ? t.qrApkHighlight : t.qrDesktopDesc}
          </p>

          <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-subtle bg-white p-4 shadow-inner">
            <QRCodeSVG
              value={safeDownloadUrl}
              size={156}
              level="M"
              bgColor="#ffffff"
              fgColor="#0f172a"
              includeMargin={false}
            />
            <span
              dir="ltr"
              className="mt-2.5 font-mono text-[11px] font-bold text-slate-600"
            >
              {app.title} • .{app.file_format.toUpperCase()}
            </span>
          </div>
        </section>
      )}
    </div>
  );
};
