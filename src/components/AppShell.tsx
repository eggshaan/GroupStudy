"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isOnboarding = pathname?.startsWith("/onboarding");

  return (
    <div
      className={`
        min-h-screen flex flex-col
        bg-orange-50 text-slate-900
        dark:bg-slate-950 dark:text-slate-50
        bg-[radial-gradient(circle_at_top_left,_rgba(251,146,60,0.18),_transparent_55%),radial-gradient(circle_at_bottom_right,_rgba(37,99,235,0.18),_transparent_55%)]
        dark:bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.22),_transparent_55%),radial-gradient(circle_at_bottom_right,_rgba(248,250,252,0.06),_transparent_60%)]
      `}
    >
      {/* Hide navbar on onboarding routes */}
      {!isOnboarding && <Navbar />}

      <main className="flex-1">{children}</main>
    </div>
  );
}
