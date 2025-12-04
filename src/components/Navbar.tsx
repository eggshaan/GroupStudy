"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FiMoon, FiSun, FiLogOut, FiSettings, FiUser } from "react-icons/fi";

export function Navbar() {
  const [isDark, setIsDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);

  const pathname = usePathname();
  const router = useRouter();

  const isHome = pathname === "/";
  const isOnboarding = pathname?.startsWith("/onboarding");

  // ✅ Sync theme + user from localStorage
  useEffect(() => {
    const root = document.documentElement;
    const savedTheme = localStorage.getItem("theme");

    if (savedTheme === "dark") {
      root.classList.add("dark");
      setIsDark(true);
    } else {
      root.classList.remove("dark");
      setIsDark(false);
    }

    const syncUser = () => {
      const name = localStorage.getItem("userName");
      setUserName(name && name.trim() ? name : null);
    };

    syncUser();
    window.addEventListener("groupstudy-auth-changed", syncUser);
    window.addEventListener("storage", syncUser);

    return () => {
      window.removeEventListener("groupstudy-auth-changed", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  const isLoggedIn = !!userName;

  function setLightMode() {
    document.documentElement.classList.remove("dark");
    localStorage.setItem("theme", "light");
    setIsDark(false);
  }

  function setDarkMode() {
    document.documentElement.classList.add("dark");
    localStorage.setItem("theme", "dark");
    setIsDark(true);
  }

  // ✅ Logout
  function handleLogout() {
    localStorage.removeItem("userName");
    localStorage.removeItem("userLevel");
    localStorage.removeItem("collegeName");

    window.dispatchEvent(new Event("groupstudy-auth-changed"));
    setMenuOpen(false);
    router.push("/");
  }

  const displayName =
    userName && userName.length > 25
      ? userName.slice(0, 25) + "…"
      : userName;

  return (
    <header className="sticky top-0 z-20 border-b border-orange-100/70 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <nav className="w-full">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-3 sm:px-10">
          {/* LEFT: Logo */}
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-orange-500 text-sm font-bold text-white">
              GS
            </span>
            <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              GroupStudy
            </span>
          </Link>

          {/* RIGHT */}
          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            {isDark ? (
              <button
                onClick={setLightMode}
                className="rounded-md bg-white/60 p-2 text-slate-700 hover:bg-white dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                aria-label="Switch to light mode"
              >
                <FiSun size={18} />
              </button>
            ) : (
              <button
                onClick={setDarkMode}
                className="rounded-md bg-white/60 p-2 text-slate-700 hover:bg-white dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                aria-label="Switch to dark mode"
              >
                <FiMoon size={18} />
              </button>
            )}

            {/* ✅ NOT LOGGED IN */}
            {!isLoggedIn && !isOnboarding && (
              <>
                {isHome && (
                  <>
                    {/* Blue outlined login */}
                    <Link
                      href="/login"
                      className="rounded-md border border-blue-300/60 bg-blue-50/30 px-3 py-1.5 text-sm text-white shadow-sm transition hover:border-blue-400 hover:bg-blue-50/40 dark:border-blue-500/40 dark:bg-slate-900/40 dark:hover:border-blue-400 dark:hover:bg-slate-900/50"
                    >
                      Log in
                    </Link>

                    {/* Orange primary CTA */}
                    <Link
                      href="/onboarding"
                      className="rounded-md bg-orange-500 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-orange-600"
                    >
                      Get started
                    </Link>
                  </>
                )}

                {!isHome && (
                  <Link
                    href="/login"
                    className="rounded-md border border-blue-300/60 bg-blue-50/30 px-3 py-1.5 text-sm text-white shadow-sm transition hover:border-blue-400 hover:bg-blue-50/40 dark:border-blue-500/40 dark:bg-slate-900/40 dark:hover:border-blue-400 dark:hover:bg-slate-900/50"
                  >
                    Log in
                  </Link>
                )}
              </>
            )}

            {/* ✅ LOGGED IN — ALWAYS SHOW NAME */}
            {isLoggedIn && (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-sm font-medium text-orange-700 hover:bg-orange-100 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-orange-700 dark:bg-slate-700">
                    <FiUser size={14} />
                  </div>
                  <span className="max-w-[140px] truncate">{displayName}</span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-44 rounded-md border border-slate-200 bg-white shadow-lg text-xs dark:border-slate-700 dark:bg-slate-900">
                    <button
                      onClick={() => {
                        router.push("/dashboard");
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 hover:bg-orange-50 dark:hover:bg-slate-800"
                    >
                      <FiUser size={12} />
                      Dashboard
                    </button>

            

                    <div className="my-1 border-t border-slate-200 dark:border-slate-700" />

                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 px-3 py-2 text-red-500 hover:bg-red-50 dark:hover:bg-slate-800"
                    >
                      <FiLogOut size={12} />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
