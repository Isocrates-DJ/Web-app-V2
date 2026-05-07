"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface Tab {
  href: string;
  code: string;
  label: string;
}

export const PERFORMANCE_TABS: Tab[] = [
  { href: "/dashboard/performance", code: "01", label: "Overview" },
  { href: "/dashboard/performance/website", code: "02", label: "Website" },
  { href: "/dashboard/performance/social", code: "03", label: "Social" },
  { href: "/dashboard/performance/brand", code: "04", label: "Brand" },
  { href: "/dashboard/performance/reputation", code: "05", label: "Reputation" },
  { href: "/dashboard/performance/alerts", code: "06", label: "Alerts" },
  { href: "/dashboard/performance/connections", code: "07", label: "Connections" },
];

export function PerformanceTabs() {
  const pathname = usePathname();

  return (
    <div className="border-b border-white/5">
      <nav className="-mb-px flex gap-px overflow-x-auto bg-white/5">
        {PERFORMANCE_TABS.map((tab) => {
          const active =
            pathname === tab.href ||
            (tab.href !== "/dashboard/performance" && pathname.startsWith(tab.href));
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex shrink-0 items-center gap-2 px-5 py-3 text-[0.7rem] font-medium uppercase tracking-[0.22em] transition ${
                active
                  ? "bg-ink-950 text-ink-50"
                  : "bg-ink-950/80 text-ink-400 hover:text-ink-100"
              }`}
            >
              <span className={`tabular-nums ${active ? "text-accent" : "text-ink-500"}`}>
                {tab.code}
              </span>
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
