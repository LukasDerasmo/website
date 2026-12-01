/** Globe with a terminal badge, redrawn from the lukasderasmo.com logo. */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none">
      <defs>
        <clipPath id="ld-globe">
          <circle cx="10" cy="10" r="8.3" />
        </clipPath>
      </defs>
      <g stroke="currentColor" strokeWidth="1.5">
        <circle cx="10" cy="10" r="8.6" />
        <g clipPath="url(#ld-globe)">
          <ellipse cx="10" cy="10" rx="3.9" ry="8.6" />
          <path d="M10 1.4v17.2M1 10h18M1 5.4h18M1 14.6h18" />
        </g>
      </g>
      {/* white knockout keeps the badge separate from the globe lines */}
      <rect x="11.2" y="12.2" width="12.6" height="9.6" rx="1.8" fill="var(--logo-bg, #fff)" />
      <rect x="12.2" y="13.2" width="10.6" height="7.6" rx="1.1" fill="currentColor" />
      <path d="M14.3 15.1l1.9 1.6-1.9 1.6M17.4 18.5h3.2" stroke="var(--logo-bg, #fff)" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
