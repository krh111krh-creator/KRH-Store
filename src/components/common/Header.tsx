import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Globe,
  Shield,
  LogIn,
  UserPlus,
  LogOut,
  Bookmark,
  ChevronDown,
  X,
  Store,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';

interface HeaderProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  showFavoritesOnly?: boolean;
  onToggleFavoritesOnly?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery = '',
  onSearchChange,
  showFavoritesOnly = false,
  onToggleFavoritesOnly,
}) => {
  const { lang, toggleLang, t } = useLanguage();
  const { user, profile, isAdmin, openAuthModal, signOut, favoriteAppIds } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isOnAdminPage = location.pathname.startsWith('/admin');
  const isStoreHome = location.pathname === '/';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStoreHome && searchQuery.trim()) {
      navigate(`/?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-subtle bg-surface/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* KRH Brand Identity */}
        <Link
          to="/"
          className="group flex items-center gap-3 focus:outline-none"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-accent/40 bg-accent/15 font-black tracking-tighter text-accent shadow-glow-sm transition-transform group-hover:scale-105">
            <span className="text-base" dir="ltr">KRH</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-tight text-fg" dir="ltr">
                KRH
              </span>
              <span className="hidden rounded-md border border-accent/30 bg-accent/10 px-1.5 py-0.5 text-[10px] font-bold text-accent sm:inline-block">
                VERIFIED HUB
              </span>
            </div>
            <span className="hidden text-[11px] font-medium text-fg-muted md:block">
              {t.brandSubtitle}
            </span>
          </div>
        </Link>

        {/* Global Search Bar */}
        {onSearchChange && (
          <form
            onSubmit={handleGlobalSearchSubmit}
            className="order-3 w-full md:order-2 md:max-w-md md:flex-1"
          >
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute start-3.5 h-4 w-4 text-fg-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-xl border border-subtle bg-elevated/80 py-2.5 ps-10 pe-9 text-sm text-fg placeholder:text-fg-muted focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/25 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute end-2.5 rounded-md p-1 text-fg-muted hover:text-fg"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </form>
        )}

        {/* Right/End Controls */}
        <div className="order-2 flex items-center gap-2 md:order-3">
          {/* Favorites Filter Toggle (Logged-in on Storefront) */}
          {user && isStoreHome && onToggleFavoritesOnly && (
            <button
              type="button"
              onClick={onToggleFavoritesOnly}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                showFavoritesOnly
                  ? 'border-accent bg-accent text-accent-fg shadow-glow-sm'
                  : 'border-subtle bg-elevated text-fg-secondary hover:border-accent/40 hover:text-fg'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.favoritesOnly}</span>
              {favoriteAppIds.size > 0 && (
                <span className="rounded-full bg-base/30 px-1.5 py-0.2 text-[10px]">
                  {favoriteAppIds.size}
                </span>
              )}
            </button>
          )}

          {/* Language Toggle AR / EN */}
          <button
            type="button"
            onClick={toggleLang}
            title={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-subtle bg-elevated px-3 py-2 text-xs font-bold text-fg hover:border-accent/50 transition-colors"
          >
            <Globe className="h-3.5 w-3.5 text-accent" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          {/* STRICT ADMIN-ONLY NAVIGATION BUTTON */}
          {isAdmin && (
            <Link
              to={isOnAdminPage ? '/' : '/admin'}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all ${
                isOnAdminPage
                  ? 'border border-subtle bg-elevated text-fg hover:border-accent/50'
                  : 'bg-accent text-accent-fg shadow-glow-sm hover:bg-accent-hover'
              }`}
            >
              {isOnAdminPage ? (
                <>
                  <Store className="h-3.5 w-3.5" />
                  <span>{t.backToStore}</span>
                </>
              ) : (
                <>
                  <Shield className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.adminDashboard}</span>
                  <span className="sm:hidden">{lang === 'ar' ? 'الإدارة' : 'Admin'}</span>
                </>
              )}
            </Link>
          )}

          {/* Authentication Controls */}
          {!user ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-subtle bg-elevated px-3 py-2 text-xs font-bold text-fg hover:border-accent/50 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5 text-accent" />
                <span>{t.signIn}</span>
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="hidden items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-extrabold text-accent-fg hover:bg-accent-hover transition-colors sm:inline-flex"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{t.signUp}</span>
              </button>
            </div>
          ) : (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-xl border border-subtle bg-elevated px-3 py-1.5 text-xs font-bold text-fg hover:border-accent/50 transition-colors"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-accent/20 font-black uppercase text-accent">
                  {(profile?.username || user.email || 'U').slice(0, 1)}
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {profile?.username || user.email?.split('@')[0]}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-fg-muted" />
              </button>

              {menuOpen && (
                <div className="absolute end-0 mt-2 w-60 rounded-2xl border border-subtle bg-surface p-2 shadow-2xl animate-fade-in">
                  <div className="border-b border-subtle px-3 py-2.5">
                    <p className="truncate text-xs font-extrabold text-fg">
                      {profile?.username || 'KRH Member'}
                    </p>
                    <p className="truncate text-[11px] text-fg-muted" dir="ltr">
                      {user.email}
                    </p>
                    {isAdmin && (
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent">
                        <Shield className="h-3 w-3" />
                        {lang === 'ar' ? 'مدير النظام' : 'Administrator'}
                      </span>
                    )}
                  </div>

                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-fg hover:bg-elevated transition-colors"
                    >
                      <Shield className="h-4 w-4 text-accent" />
                      <span>{t.adminDashboard}</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void signOut();
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{t.signOut}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
