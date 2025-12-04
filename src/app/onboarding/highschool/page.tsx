// src/app/onboarding/highschool/page.tsx
"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { FaSchool } from "react-icons/fa";
import { FaGoogle } from "react-icons/fa";
import { FormEvent, useState } from "react";

export default function HighSchoolOnboarding() {
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function checkUsernameAvailability(name: string) {
    setUsernameError(null);

    const trimmed = name.trim();
    if (!trimmed) return;

    try {
      const res = await fetch(
        `/api/auth/check-username?username=${encodeURIComponent(trimmed)}`
      );
      if (!res.ok) return;

      const data = await res.json();
      if (!data.available) {
        setUsernameError("That username is already taken.");
      }
    } catch (err) {
      console.error("Error checking username:", err);
      // don't block on network error
    }
  }

  const isContinueDisabled =
    !firstName.trim() ||
    !lastName.trim() ||
    !username.trim() ||
    !password.trim() ||
    !!usernameError ||
    loading;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (isContinueDisabled) return;

    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          username: username.trim(),
          password,
          level: "highschool",
          schoolName: null, // HS groups are not college-specific
        }),
      });

      if (res.status === 409) {
        setUsernameError("That username is already taken.");
        setLoading(false);
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Something went wrong creating your account.");
        setLoading(false);
        return;
      }

      const data = await res.json();
      const user = data.user;

      if (user?.username) {
        localStorage.setItem("userName", user.username);
      }
      if (user?.firstName || firstName.trim()) {
        localStorage.setItem(
          "firstName",
          user?.firstName || firstName.trim()
        );
      }
      localStorage.setItem("userLevel", "highschool");
      // Make sure no stale college sticks around
      localStorage.removeItem("collegeName");

      // Let navbar / dashboard react
      window.dispatchEvent(new Event("groupstudy-auth-changed"));

      router.push("/dashboard");
    } catch (err) {
      console.error("Error in HS signup:", err);
      setError("Network error while creating your account.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-md rounded-2xl bg-white/80 dark:bg-slate-900/70 shadow-xl backdrop-blur p-8"
      >
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center rounded-full bg-orange-50 px-3 py-1 mb-2 dark:bg-orange-500/10">
            <FaSchool className="mr-2 text-orange-500" />
            <span className="text-[11px] font-medium uppercase tracking-wide text-orange-700 dark:text-orange-200">
              High school
            </span>
          </div>
          <h1 className="font-display text-2xl mb-2">
            Create your high school account
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            We&apos;ll use your classes to match you with the right study groups.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {/* Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            <input
              type="text"
              placeholder="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>

          {/* Username */}
          <div>
            <input
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setUsernameError(null);
              }}
              onBlur={() => checkUsernameAvailability(username)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            {usernameError && (
              <p className="mt-1 text-xs text-red-500">{usernameError}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <input
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>

          {error && (
            <p className="text-xs text-red-500">{error}</p>
          )}

          <button
            type="submit"
            disabled={isContinueDisabled}
            className={`w-full rounded-md py-2.5 text-sm font-medium text-white transition ${
              isContinueDisabled
                ? "bg-orange-300 cursor-not-allowed"
                : "bg-orange-500 hover:bg-orange-600"
            }`}
          >
            {loading ? "Creating your account..." : "Continue"}
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          or
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        </div>

        {/* Google (placeholder) */}
        <button
          type="button"
          className="flex w-full items-center justify-center gap-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <FaGoogle />
          Continue with Google
        </button>

        {/* Learn more */}
        <div className="mt-6 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          <p className="mb-1 font-medium text-slate-600 dark:text-slate-300">
            How GroupStudy helps
          </p>
          <p>
            Create or join groups for AP and honors classes, share notes, and
            get ready for quizzes and exams together. You can always skip for
            now and explore later.
          </p>
        </div>
      </motion.div>
    </main>
  );
}
