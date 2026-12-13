export function BuihLogo({ light = false, subtitle = '', className = '' }) {
  if (!light) {
    return (
      <img
        src="/images/logo-buih.png"
        alt="BUIH Laundry"
        className={`h-14 w-auto mix-blend-multiply ${className}`}
      />
    );
  }

  return (
    <span className="inline-flex select-none items-center gap-2.5">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/10 text-white shadow-sm ring-1 ring-white/20">
        <svg
          viewBox="0 0 40 40"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="6" y="10.5" width="28" height="23" rx="7.5" />
          <path d="M6 17h28" />
          <circle cx="20" cy="26" r="6.4" />
          <path d="M15 26c1.7-1.7 3.3-1.7 5 0s3.3 1.7 5 0" />
          <circle cx="14.5" cy="14" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="19" cy="14" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="29" cy="7.5" r="3" fill="#28C4BD" stroke="none" />
          <circle cx="33.5" cy="12.5" r="1.7" fill="#28C4BD" stroke="none" />
        </svg>
      </span>
      <span className="leading-none">
        <span className="block font-display text-[24px] font-semibold leading-none tracking-tight text-white">
          BUIH
        </span>
        {subtitle && (
          <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.18em] text-aqua">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
