import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LayoutGroup, motion } from "framer-motion";
import { Home, LayoutGrid, MessageCircle, Moon, Shield, Sun, UserRound } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function useTheme() {
  const [theme, setThemeState] = useState(() => document.documentElement.dataset.theme || "light");
  const setTheme = (mode: string) => {
    document.documentElement.dataset.theme = mode;
    localStorage.setItem("ir-theme", mode);
    setThemeState(mode);
  };
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem("ir-theme")) setTheme(e.matches ? "dark" : "light");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return { theme, toggle: () => setTheme(theme === "dark" ? "light" : "dark") };
}

export function Shell({ children, active }: { children: ReactNode; active?: string }) {
  const { user, unread, logout } = useApp();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();

  const links = user?.is_admin
    ? [{ to: "/admin", key: "admin", label: "Admin", icon: Shield }]
    : user
      ? [
          { to: "/swipe", key: "swipe", label: "Swipe", icon: LayoutGrid },
          { to: "/matches", key: "matches", label: "Chats", icon: MessageCircle, badge: unread },
          { to: "/profile", key: "profile", label: "You", icon: UserRound },
        ]
      : [{ to: "/", key: "home", label: "Home", icon: Home }];

  return (
    <div className="relative min-h-dvh bg-[var(--bg)]">
      <header className="apple-glass sticky top-0 z-40 border-b border-[var(--separator)]">
        <div className="mx-auto flex h-[52px] max-w-[1024px] items-center gap-3 px-5 sm:px-6">
          <Link
            to={user ? (user.is_admin ? "/admin" : "/swipe") : "/"}
            className="text-[17px] font-semibold tracking-[-0.022em]"
          >
            InternRoomie
          </Link>

          {user && (
            <LayoutGroup id="nav">
              <nav className="ml-3 hidden items-center gap-0.5 md:flex">
                {links.map((l) => (
                  <NavLink
                    key={l.key}
                    to={l.to}
                    className={({ isActive }) =>
                      cn(
                        "relative rounded-[980px] px-3.5 py-1.5 text-[13px] font-medium text-[var(--text-2)] transition-colors",
                        (isActive || active === l.key) && "text-[var(--text)]",
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {(isActive || active === l.key) && (
                          <motion.span
                            layoutId="nav-pill"
                            className="absolute inset-0 rounded-[980px] bg-[var(--surface-2)]"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          <l.icon size={14} strokeWidth={1.8} />
                          {l.label}
                          {"badge" in l && l.badge ? (
                            <span className="tnum rounded-full bg-[var(--accent)] px-1.5 text-[10px] font-semibold text-white">
                              {l.badge}
                            </span>
                          ) : null}
                        </span>
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>
            </LayoutGroup>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={toggle} aria-label="Toggle theme" className="!min-h-9 !px-2.5 text-[var(--text-2)]">
              {theme === "dark" ? <Sun size={16} strokeWidth={1.8} /> : <Moon size={16} strokeWidth={1.8} />}
            </Button>
            {!user ? (
              <>
                <Button variant="quiet" size="sm" onClick={() => nav("/login")}>
                  Log in
                </Button>
                <Button size="sm" onClick={() => nav("/signup")}>
                  Join free
                </Button>
              </>
            ) : (
              <Button
                variant="quiet"
                size="sm"
                onClick={async () => {
                  await logout();
                  nav("/");
                }}
              >
                Log out
              </Button>
            )}
          </div>
        </div>
      </header>

      <main>{children}</main>

      {user && !user.is_admin && (
        <nav className="apple-glass fixed inset-x-0 bottom-0 z-40 border-t border-[var(--separator)] md:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-3 gap-1 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2">
            {links.map((l) => (
              <NavLink
                key={l.key}
                to={l.to}
                className={({ isActive }) =>
                  cn(
                    "relative flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-medium text-[var(--text-3)]",
                    (isActive || active === l.key) && "text-[var(--accent)]",
                  )
                }
              >
                <l.icon size={20} strokeWidth={1.8} />
                {l.label}
                {"badge" in l && l.badge ? (
                  <span className="absolute right-[28%] top-1 h-2 w-2 rounded-full bg-[var(--accent)]" />
                ) : null}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
