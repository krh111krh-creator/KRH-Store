import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Profile } from '../types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  isBanned: boolean;
  loadingAuth: boolean;
  favoriteAppIds: ReadonlySet<string>;
  authModalOpen: boolean;
  authModalInitialMode: 'signin' | 'signup';
  openAuthModal: (mode?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (username: string, email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  toggleFavorite: (appId: string) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [favoriteAppIds, setFavoriteAppIds] = useState<ReadonlySet<string>>(new Set());
  const [loadingAuth, setLoadingAuth] = useState<boolean>(isSupabaseConfigured);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalInitialMode, setAuthModalInitialMode] = useState<'signin' | 'signup'>('signin');
  const loggedSessionTokens = useRef<Set<string>>(new Set());

  const fetchProfileAndFavorites = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured) {
      return;
    }

    const [profileRes, favoritesRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('favorites').select('app_id').eq('user_id', userId),
    ]);

    if (!profileRes.error && profileRes.data) {
      setProfile(profileRes.data as Profile);
    } else {
      setProfile(null);
    }

    if (!favoritesRes.error && favoritesRes.data) {
      setFavoriteAppIds(
        new Set((favoritesRes.data as Array<{ app_id: string }>).map((row) => row.app_id))
      );
    } else {
      setFavoriteAppIds(new Set());
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      await fetchProfileAndFavorites(user.id);
    }
  }, [user, fetchProfileAndFavorites]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoadingAuth(false);
      return;
    }

    let mounted = true;

    const init = async () => {
      try {
        const {
          data: { session: activeSession },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        setSession(activeSession);
        setUser(activeSession?.user ?? null);

        if (activeSession?.user) {
          await fetchProfileAndFavorites(activeSession.user.id);
        }
      } finally {
        if (mounted) {
          setLoadingAuth(false);
        }
      }
    };

    void init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        void fetchProfileAndFavorites(nextSession.user.id);

        // Record login audit trail once per distinct sign-in access token
        if (
          event === 'SIGNED_IN' &&
          nextSession.access_token &&
          !loggedSessionTokens.current.has(nextSession.access_token)
        ) {
          loggedSessionTokens.current.add(nextSession.access_token);
          const ua = typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 250) : 'Browser';
          void supabase.rpc('record_user_login', { p_user_agent: ua }).then(() => {
            void fetchProfileAndFavorites(nextSession.user.id);
          });
        }
      } else {
        setProfile(null);
        setFavoriteAppIds(new Set());
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfileAndFavorites]);

  const openAuthModal = useCallback((mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalInitialMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw error;
    }
    if (data.session?.access_token && !loggedSessionTokens.current.has(data.session.access_token)) {
      loggedSessionTokens.current.add(data.session.access_token);
      const ua = typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 250) : 'Browser';
      await supabase.rpc('record_user_login', { p_user_agent: ua });
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (username: string, email: string, password: string) => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            username: username.trim(),
          },
        },
      });
      if (error) {
        throw error;
      }

      if (data.session?.access_token && !loggedSessionTokens.current.has(data.session.access_token)) {
        loggedSessionTokens.current.add(data.session.access_token);
        const ua = typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 250) : 'Browser';
        await supabase.rpc('record_user_login', { p_user_agent: ua });
      }

      return {
        needsEmailConfirmation: !data.session,
      };
    },
    []
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setFavoriteAppIds(new Set());
  }, []);

  const toggleFavorite = useCallback(
    async (appId: string): Promise<boolean> => {
      if (!user) {
        openAuthModal('signin');
        return false;
      }
      if (profile?.is_banned) {
        throw new Error('permission denied: account restricted');
      }

      const currentlySaved = favoriteAppIds.has(appId);
      if (currentlySaved) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('app_id', appId);
        if (error) throw error;

        setFavoriteAppIds((prev) => {
          const next = new Set(prev);
          next.delete(appId);
          return next;
        });
        return false;
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert({ user_id: user.id, app_id: appId });
        if (error) throw error;

        setFavoriteAppIds((prev) => {
          const next = new Set(prev);
          next.add(appId);
          return next;
        });
        return true;
      }
    },
    [user, profile, favoriteAppIds, openAuthModal]
  );

  const isAdmin = Boolean(profile && profile.role === 'admin' && !profile.is_banned);
  const isBanned = Boolean(profile?.is_banned);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      profile,
      isAdmin,
      isBanned,
      loadingAuth,
      favoriteAppIds,
      authModalOpen,
      authModalInitialMode,
      openAuthModal,
      closeAuthModal,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      toggleFavorite,
      refreshProfile,
    }),
    [
      session,
      user,
      profile,
      isAdmin,
      isBanned,
      loadingAuth,
      favoriteAppIds,
      authModalOpen,
      authModalInitialMode,
      openAuthModal,
      closeAuthModal,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      toggleFavorite,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
