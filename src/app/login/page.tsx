// src/app/(auth)/login/page.tsx
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FcGoogle } from "react-icons/fc";

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // ❌ Stay on login page, just show error
        const msg =
          data.error === "User not found"
            ? "We couldn't find an account with that username or email."
            : data.error || "Something went wrong logging in.";
        setError(msg);
        setLoading(false);
        return;
      }

      const user = data.user;

      // ✅ Save basic "session" in localStorage
      if (user?.username) {
        localStorage.setItem("userName", user.username);
      }
      if (user?.level) {
        localStorage.setItem("userLevel", user.level);
      }
      if (user?.schoolName) {
        localStorage.setItem("collegeName", user.schoolName);
      }
      if (user?.firstName) {
        localStorage.setItem("firstName", user.firstName);
      }

      // ✅ Let Navbar & others know auth changed
      window.dispatchEvent(new Event("groupstudy-auth-changed"));

      // Browsers/password managers associate this navigation with a successful login.
      router.push("/dashboard");
    } catch (err) {
      console.error(err);
      setError("Network error logging in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white/80 px-5 py-6 shadow-xl backdrop-blur dark:bg-slate-900/70 sm:px-7 sm:py-8">
        <div className="mb-5 text-center">
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-orange-700 dark:border-orange-500/40 dark:bg-orange-500/10 dark:text-orange-200">
            Welcome back
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 mb-1">
            Log in to GroupStudy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Join your high school or college study groups in just a few clicks.
          </p>
        </div>

        {/* Google login (placeholder) */}
        <button
          type="button"
          className="mb-4 flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <FcGoogle size={18} />
          <span>Continue with Google</span>
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span className="text-[11px] uppercase tracking-wide text-slate-400">
            or
          </span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        {/* Username/password form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Email or username
            </label>
            <input
              type="text"
              name="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@school.edu"
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Password
            </label>
            <input
              type="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!identifier.trim() || !password.trim() || loading}
            className="mt-1 inline-flex w-full items-center justify-center rounded-md bg-orange-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400 disabled:cursor-not-allowed disabled:bg-orange-300"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <div className="mt-5 flex flex-col items-center gap-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          <p>
            Don&apos;t have an account yet?{" "}
            <Link
              href="/onboarding"
              className="font-medium text-orange-600 underline-offset-2 hover:underline dark:text-orange-300"
            >
              Get started
            </Link>
          </p>
          <Link
            href="/"
            className="underline underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
