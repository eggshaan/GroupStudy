// src/app/onboarding/college/page.tsx
"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { FaGoogle, FaUniversity } from "react-icons/fa";
import { useState, useMemo, FormEvent } from "react";

const ENGINEERING_COLLEGES = [
  "University of Illinois Urbana-Champaign",
  "Massachusetts Institute of Technology",
  "Stanford University",
  "Georgia Institute of Technology",
  "Carnegie Mellon University",
  "University of Michigan",
  "Purdue University",
  "University of California, Berkeley",
  "California Institute of Technology",
  "University of Texas at Austin",
  "Virginia Tech",
];

export default function CollegeOnboarding() {
  const router = useRouter();

  const [collegeInput, setCollegeInput] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(true);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const filteredColleges = useMemo(() => {
    const query = collegeInput.toLowerCase().trim();
    if (!query) return ENGINEERING_COLLEGES;
    return ENGINEERING_COLLEGES.filter((name) =>
      name.toLowerCase().includes(query)
    );
  }, [collegeInput]);

  const isContinueDisabled =
    !collegeInput.trim() ||
    !firstName.trim() ||
    !lastName.trim() ||
    !username.trim() ||
    !password.trim() ||
    loading ||
    !!usernameError;

  async function checkUsernameAvailability(name: string) {
    setUsernameError(null);

    const trimmed = name.trim();
    if (!trimmed) {
      setUsernameError(null);
      return;
    }

    try {
      const res = await fetch(
        `/api/auth/check-username?username=${encodeURIComponent(trimmed)}`
      );
      if (!res.ok) {
        // If check fails, we don't block, just don't trust it too much
        return;
      }
      const data = await res.json();
      if (!data.available) {
        setUsernameError("That username is already taken.");
      }
    } catch (err) {
      console.error("Error checking username:", err);
      // Don't block on network errors
    }
  }

  async function handleContinue(e: FormEvent) {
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
          level: "college",
          schoolName: collegeInput.trim(),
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

      // Save info for dashboard / navbar
      if (user?.username) {
        localStorage.setItem("userName", user.username);
      }
      if (user?.firstName || firstName.trim()) {
        localStorage.setItem(
          "firstName",
          user?.firstName || firstName.trim()
        );
      }
      localStorage.setItem("userLevel", "college");
      if (user?.schoolName || collegeInput.trim()) {
        localStorage.setItem(
          "collegeName",
          user?.schoolName || collegeInput.trim()
        );
      }

      // Let navbar and others react
      window.dispatchEvent(new Event("groupstudy-auth-changed"));

      router.push("/dashboard");
    } catch (err) {
      console.error("Error in signup:", err);
      setError("Network error while creating your account.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md rounded-2xl bg-white/80 dark:bg-slate-900/70 shadow-xl backdrop-blur p-8"
      >
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="font-display text-2xl mb-2">Set up your account</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            We’ll use your college to match you to the right courses.
          </p>
        </div>

        <form onSubmit={handleContinue} className="space-y-4">
          {/* College search */}
          <div className="text-left">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-1">
              <FaUniversity className="text-orange-500" />
              College
            </label>

            <input
              type="text"
              placeholder="Start typing your college..."
              value={collegeInput}
              onChange={(e) => {
                setCollegeInput(e.target.value);
                setIsDropdownOpen(true);
              }}
              onFocus={() => setIsDropdownOpen(true)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />

            {isDropdownOpen && (
              <div className="mt-2 h-40 overflow-y-auto rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
                {filteredColleges.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setCollegeInput(name);
                      setIsDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-orange-50 dark:hover:bg-slate-800 transition"
                  >
                    {name}
                  </button>
                ))}

                {filteredColleges.length === 0 && (
                  <div className="px-3 py-2 text-xs text-slate-400">
                    No matches yet. Try another name.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Name fields */}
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

          {/* Username / Password */}
          <div className="space-y-3">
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

            <input
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />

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
          </div>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          or
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        </div>

        {/* Google Sign In (placeholder) */}
        <button
          className="flex w-full items-center justify-center gap-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <FaGoogle />
          Continue with Google
        </button>

        {/* Learn More */}
        <div className="mt-6 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          <p className="font-medium mb-1 text-slate-600 dark:text-slate-300">
            Why we ask for your college
          </p>
          <p>
            GroupStudy uses your college to surface the right course list and
            match you with students in the same section, not just the same
            subject.
          </p>
        </div>
      </motion.div>
    </main>
  );
}
