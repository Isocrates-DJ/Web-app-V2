import Link from "next/link";

export function Logo({ href = "/", size = "default" }: { href?: string; size?: "default" | "lg" }) {
  const markHeight = size === "lg" ? "h-9" : "h-7";

  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-3"
      aria-label="Eleviq — Smart Systems. Real Impact."
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-mark.png"
        alt=""
        className={`${markHeight} w-auto transition group-hover:brightness-110`}
      />
      <div className="flex flex-col justify-center gap-[3px] leading-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo-wordmark.png"
          alt="ELEVIQ"
          className={`w-auto object-contain transition group-hover:brightness-110 ${
            size === "lg" ? "h-7" : "h-5"
          }`}
        />
        <span
          className={`font-medium tracking-[0.18em] text-ink-300 transition group-hover:text-ink-100 ${
            size === "lg" ? "text-[0.6rem]" : "text-[0.5rem]"
          }`}
        >
          ELEVATE. LEAD. VISION. QUALITY.
        </span>
      </div>
    </Link>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-mark.png"
      alt=""
      aria-hidden="true"
      className={className}
    />
  );
}
