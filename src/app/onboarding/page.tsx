"use client";

import { motion } from "framer-motion";
import { FaSchool, FaUniversity } from "react-icons/fa";
import { useRouter } from "next/navigation";

export default function OnboardingSelector() {
  const router = useRouter();

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-lg rounded-2xl bg-white/80 dark:bg-slate-900/70 shadow-xl backdrop-blur p-8 text-center"
      >
        {/* Title */}
        <h1 className="font-display text-3xl mb-2">
          Let&apos;s get you set up
        </h1>

        <p className="text-sm text-slate-600 dark:text-slate-300 mb-8">
          GroupStudy works for both high school and college. Choose where you
          are right now so we can match you to the right courses.
        </p>

        {/* Two big buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* High School */}
          <button
            onClick={() => router.push("/onboarding/highschool")}
            className="group flex flex-col items-center justify-center rounded-xl border border-orange-200 dark:border-slate-700 bg-orange-50 dark:bg-slate-800 p-6 hover:scale-[1.03] hover:shadow-lg transition"
          >
            <FaSchool className="text-4xl mb-3 text-orange-500" />
            <span className="mt-auto text-sm font-medium">High school</span>
          </button>

          {/* College */}
          <button
            onClick={() => router.push("/onboarding/college")}
            className="group flex flex-col items-center justify-center rounded-xl border border-orange-200 dark:border-slate-700 bg-orange-50 dark:bg-slate-800 p-6 hover:scale-[1.03] hover:shadow-lg transition"
          >
            <FaUniversity className="text-4xl mb-3 text-orange-500" />
            <span className="mt-auto text-sm font-medium">College</span>
          </button>
        </div>

        {/* Learn more */}
        <div className="mt-8 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          <p className="mb-1 font-medium text-slate-600 dark:text-slate-300">
            How this works
          </p>
          <p>
            High school accounts focus on AP and honors classes. College
            accounts use your campus to match you to the exact course codes and
            sections at your university.
          </p>
        </div>
      </motion.div>
    </main>
  );
}
