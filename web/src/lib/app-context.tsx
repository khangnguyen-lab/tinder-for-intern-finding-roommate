import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, Socket } from "@/lib/api";
import type { Match, Profile, User } from "@/lib/types";

type AppState = {
  user: User | null;
  profile: Profile | null;
  matches: Match[];
  unread: number;
  booted: boolean;
  setUser: (u: User | null) => void;
  setProfile: (p: Profile | null) => void;
  refreshMe: () => Promise<User | null>;
  refreshMatches: () => Promise<Match[]>;
  afterAuth: (u: User) => Promise<void>;
  logout: () => Promise<void>;
  homeFor: (u: User | null) => string;
};

const Ctx = createContext<AppState | null>(null);

export function homeFor(u: User | null) {
  if (!u) return "/";
  if (u.is_admin) return "/admin";
  if (!u.has_profile) return "/onboarding";
  if (!u.is_verified) return "/pending";
  return "/swipe";
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [unread, setUnread] = useState(0);
  const [booted, setBooted] = useState(false);

  const refreshMatches = useCallback(async () => {
    const list = await api.matches();
    setMatches(list);
    setUnread(list.reduce((n, m) => n + (m.unread_count || 0), 0));
    return list;
  }, []);

  const afterAuth = useCallback(
    async (u: User) => {
      setUser(u);
      Socket.connect();
      if (u.has_profile) {
        try {
          setProfile(await api.getProfile());
        } catch {
          setProfile(null);
        }
      }
      if (u.is_verified && !u.is_admin) {
        try {
          await refreshMatches();
        } catch {
          /* ok */
        }
      }
    },
    [refreshMatches],
  );

  const refreshMe = useCallback(async () => {
    try {
      const u = await api.me();
      await afterAuth(u);
      return u;
    } catch {
      setUser(null);
      return null;
    }
  }, [afterAuth]);

  const logout = useCallback(async () => {
    await api.logout();
    Socket.disconnect();
    setUser(null);
    setProfile(null);
    setMatches([]);
    setUnread(0);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const u = await api.me();
        await afterAuth(u);
      } catch {
        setUser(null);
      } finally {
        setBooted(true);
      }
    })();
  }, [afterAuth]);

  useEffect(() => {
    const onMatch = () => {
      refreshMatches().catch(() => {});
    };
    const onMessage = (evt: unknown) => {
      const msg = (evt as { message: { match_id: string; content: string; created_at: string } }).message;
      setMatches((prev) =>
        prev.map((m) =>
          m.id === msg.match_id
            ? {
                ...m,
                last_message: msg.content,
                last_message_at: msg.created_at,
                unread_count: m.unread_count + 1,
              }
            : m,
        ),
      );
      setUnread((n) => n + 1);
    };
    Socket.on("new_match", onMatch);
    Socket.on("new_message", onMessage);
    return () => {
      Socket.off("new_match", onMatch);
      Socket.off("new_message", onMessage);
    };
  }, [refreshMatches]);

  const value = useMemo(
    () => ({
      user,
      profile,
      matches,
      unread,
      booted,
      setUser,
      setProfile,
      refreshMe,
      refreshMatches,
      afterAuth,
      logout,
      homeFor,
    }),
    [user, profile, matches, unread, booted, refreshMe, refreshMatches, afterAuth, logout],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp outside provider");
  return ctx;
}
