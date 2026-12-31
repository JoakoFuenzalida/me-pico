/** Its tip, at the bottom, is the exact point. */
export function PinIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 32 44" className={`h-11 w-8 ${className}`} aria-hidden>
      <path
        d="M16 43C24 31 31 24 31 15a15 15 0 0 0-30 0c0 9 7 16 15 28z"
        className="stroke-white"
        strokeWidth="2"
      />
      <circle cx="16" cy="15" r="5" className="fill-white" />
    </svg>
  );
}
