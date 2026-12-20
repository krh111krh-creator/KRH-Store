import React from 'react';
import {
  Layers,
  Smartphone,
  Monitor,
  Package,
  Gamepad2,
  AppWindow,
  Wrench,
  ArrowUpDown,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { getCategoryLabel, getSortLabel } from '../../i18n/translations';
import type {
  AppCategoryFilter,
  FileFormatFilter,
  SortOption,
} from '../../types/database';

interface FilterBarProps {
  selectedFormat: FileFormatFilter;
  onFormatChange: (fmt: FileFormatFilter) => void;
  selectedCategory: AppCategoryFilter;
  onCategoryChange: (cat: AppCategoryFilter) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  totalResults: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  selectedFormat,
  onFormatChange,
  selectedCategory,
  onCategoryChange,
  sortBy,
  onSortChange,
  totalResults,
}) => {
  const { lang, t } = useLanguage();

  const formats: Array<{
    id: FileFormatFilter;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    activeClasses: string;
  }> = [
    {
      id: 'all',
      label: lang === 'ar' ? 'الكل' : 'ALL',
      Icon: Layers,
      activeClasses: 'border-accent bg-accent text-accent-fg shadow-glow-sm',
    },
    {
      id: 'apk',
      label: 'APK',
      Icon: Smartphone,
      activeClasses: 'border-emerald-500 bg-emerald-500 text-slate-950 shadow-sm',
    },
    {
      id: 'exe',
      label: 'EXE',
      Icon: Monitor,
      activeClasses: 'border-sky-500 bg-sky-500 text-slate-950 shadow-sm',
    },
    {
      id: 'msi',
      label: 'MSI',
      Icon: Package,
      activeClasses: 'border-amber-500 bg-amber-500 text-slate-950 shadow-sm',
    },
  ];

  const categories: Array<{
    id: AppCategoryFilter;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'all', Icon: Layers },
    { id: 'Games', Icon: Gamepad2 },
    { id: 'Apps', Icon: AppWindow },
    { id: 'Tools', Icon: Wrench },
  ];

  return (
    <section
      aria-label={lang === 'ar' ? 'تصفية وفرز الإصدارات' : 'Filter and sort releases'}
      className="mb-8 rounded-2xl border border-subtle bg-surface/90 p-4 shadow-sm backdrop-blur-md"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Format Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {formats.map(({ id, label, Icon, activeClasses }) => {
            const active = selectedFormat === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onFormatChange(id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all ${
                  active
                    ? activeClasses
                    : 'border-subtle bg-elevated text-fg-secondary hover:border-accent/40 hover:text-fg'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span dir={id === 'all' ? undefined : 'ltr'}>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map(({ id, Icon }) => {
            const active = selectedCategory === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onCategoryChange(id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                  active
                    ? 'border-accent/50 bg-accent/15 text-accent'
                    : 'border-subtle bg-elevated/70 text-fg-secondary hover:border-accent/35 hover:text-fg'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{getCategoryLabel(id, lang)}</span>
              </button>
            );
          })}
        </div>

        {/* Sort Selector + Count */}
        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <span className="text-xs font-semibold text-fg-muted">
            {totalResults}{' '}
            {lang === 'ar'
              ? totalResults === 1
                ? 'إصدار'
                : 'إصدارات'
              : totalResults === 1
                ? 'release'
                : 'releases'}
          </span>

          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute start-3 h-3.5 w-3.5 text-accent" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label={lang === 'ar' ? 'ترتيب حسب' : 'Sort by'}
              className="rounded-xl border border-subtle bg-elevated py-2 ps-9 pe-8 text-xs font-bold text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              <option value="newest">{getSortLabel('newest', lang)}</option>
              <option value="most_downloaded">{getSortLabel('most_downloaded', lang)}</option>
              <option value="highest_rated">{getSortLabel('highest_rated', lang)}</option>
            </select>
          </div>
        </div>
      </div>

      {(selectedFormat !== 'all' || selectedCategory !== 'all') && (
        <div className="mt-3 flex items-center justify-between border-t border-subtle pt-2.5 text-xs">
          <span className="text-fg-muted">
            {lang === 'ar' ? 'الفلاتر النشطة مفعّلة' : 'Active filters applied'}
          </span>
          <button
            type="button"
            onClick={() => {
              onFormatChange('all');
              onCategoryChange('all');
            }}
            className="font-bold text-accent hover:underline"
          >
            {t.resetFilters}
          </button>
        </div>
      )}
    </section>
  );
};
