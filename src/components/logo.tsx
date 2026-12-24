// same drawing as public/briefready-mark.svg
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="4 2 56 61" className={className} aria-hidden focusable="false">
      <path
        d="M10 5H35A12.5 12.5 0 0 1 35 30H10A3 3 0 0 1 7 27V8A3 3 0 0 1 10 5Z"
        fill="var(--color-violet)"
      />
      <g fill="#fff">
        <circle className="logo-dot" cx="17.5" cy="17.5" r="2.9" />
        <circle className="logo-dot" cx="26.5" cy="17.5" r="2.9" />
        <circle className="logo-dot" cx="35.5" cy="17.5" r="2.9" />
      </g>
      <path d="M10 33H43A13.5 13.5 0 0 1 43 60H7V36A3 3 0 0 1 10 33Z" fill="var(--color-ink)" />
      <path
        className="logo-tick"
        d="M18 44.6 27 53 42.5 38.1"
        pathLength={1}
        fill="none"
        stroke="var(--color-sun)"
        strokeWidth="5.5"
      />
    </svg>
  );
}
