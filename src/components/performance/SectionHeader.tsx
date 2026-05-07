import type { ReactNode } from "react";

export function SectionHeader({
  code,
  label,
  description,
  right,
}: {
  code: string;
  label: string;
  description?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-white/5 pb-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
          <span className="h-1.5 w-1.5 bg-accent" />
          {code} · {label}
        </div>
        {description && <p className="mt-2 max-w-xl text-sm text-ink-300">{description}</p>}
      </div>
      {right && <div className="flex items-center gap-3">{right}</div>}
    </div>
  );
}
