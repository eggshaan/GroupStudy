import Link from "next/link";

export default function HomePage() {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl flex-col items-center justify-center px-4 py-10 sm:py-16">
      <div className="w-full max-w-2xl text-center">
        <p className="mb-3 inline-flex rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-orange-700 dark:border-orange-500/40 dark:bg-orange-500/10 dark:text-orange-200">
          Study smarter together
        </p>

        <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight mb-4 text-slate-900 dark:text-slate-50">
          Find study groups for the{" "}
          <span className="text-orange-500 dark:text-orange-300">
            exact courses
          </span>{" "}
          you&apos;re taking.
        </h1>

        <p className="mb-8 text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Join or create study groups by course code, section, and topic. Meet
          classmates who are preparing for the same exams, projects, and
          deadlines as you.
        </p>

        <div className="flex flex-col items-stretch justify-center gap-3 mb-10 sm:flex-row sm:items-center">
          <Link
            href="/onboarding"
            className="w-full sm:w-auto text-center rounded-md bg-orange-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400 dark:bg-orange-500 dark:hover:bg-orange-600"
          >
            Get started
          </Link>

         
        </div>

        <div className="grid gap-4 text-left sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
            <p className="font-display text-sm font-semibold mb-1 text-orange-700 dark:text-orange-200">
              Course-based
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Groups are tied to specific course codes, sections, and professors
              at your school.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
            <p className="font-display text-sm font-semibold mb-1 text-orange-700 dark:text-orange-200">
              Same exams & topics
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Filter by upcoming exams, project milestones, or current lecture
              topics.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
            <p className="font-display text-sm font-semibold mb-1 text-orange-700 dark:text-orange-200">
              Flexible meetups
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Plan in-person sessions or online calls, and keep everything in
              one shared space.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
