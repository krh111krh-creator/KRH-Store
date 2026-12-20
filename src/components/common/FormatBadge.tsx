import React from 'react';
import { Smartphone, Monitor, Package } from 'lucide-react';
import type { FileFormat } from '../../types/database';

interface FormatBadgeProps {
  format: FileFormat;
  size?: 'sm' | 'md';
  showPlatform?: boolean;
}

const FORMAT_STYLES: Record<
  FileFormat,
  {
    label: string;
    platform: string;
    classes: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  apk: {
    label: '.APK',
    platform: 'Android',
    classes: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35',
    Icon: Smartphone,
  },
  exe: {
    label: '.EXE',
    platform: 'Windows',
    classes: 'bg-sky-500/15 text-sky-500 border-sky-500/35',
    Icon: Monitor,
  },
  msi: {
    label: '.MSI',
    platform: 'Win Installer',
    classes: 'bg-amber-500/15 text-amber-500 border-amber-500/35',
    Icon: Package,
  },
};

export const FormatBadge: React.FC<FormatBadgeProps> = ({
  format,
  size = 'sm',
  showPlatform = false,
}) => {
  const cfg = FORMAT_STYLES[format] ?? FORMAT_STYLES.apk;
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border font-mono font-bold tracking-wide ${
        size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
      } ${cfg.classes}`}
    >
      <Icon className={size === 'md' ? 'h-3.5 w-3.5' : 'h-3 w-3'} />
      <span dir="ltr">{cfg.label}</span>
      {showPlatform && <span className="font-sans font-semibold opacity-85">• {cfg.platform}</span>}
    </span>
  );
};
