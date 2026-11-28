// Small inline icons so the kiosk needs no icon font or network fetch.
type P = { className?: string };
const base = "fill-none stroke-current";

export const MicIcon = ({ className = "w-12 h-12" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} strokeLinecap="round" aria-hidden>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
  </svg>
);

export const StopIcon = ({ className = "w-10 h-10" }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
  </svg>
);

export const PersonIcon = ({ className = "w-8 h-8", child = false }: P & { child?: boolean }) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} strokeLinecap="round" aria-hidden>
    {child ? (
      <>
        <circle cx="12" cy="9" r="2.5" />
        <path d="M8 21v-3a4 4 0 0 1 8 0v3" />
      </>
    ) : (
      <>
        <circle cx="12" cy="6" r="3" />
        <path d="M6 21v-5a6 6 0 0 1 12 0v5" />
      </>
    )}
  </svg>
);

export const TrainIcon = ({ className = "w-8 h-8" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} strokeLinecap="round" aria-hidden>
    <rect x="5" y="3" width="14" height="14" rx="3" />
    <path d="M5 11h14M9 17l-3 4M15 17l3 4" />
    <circle cx="9" cy="14" r="0.8" fill="currentColor" />
    <circle cx="15" cy="14" r="0.8" fill="currentColor" />
  </svg>
);

export const PinIcon = ({ className = "w-8 h-8" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} aria-hidden>
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
);

export const CalendarIcon = ({ className = "w-8 h-8" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} strokeLinecap="round" aria-hidden>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </svg>
);

export const RupeeIcon = ({ className = "w-8 h-8" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} strokeLinecap="round" aria-hidden>
    <path d="M7 4h10M7 9h10M7 4c6 0 6 10 0 10l8 6" />
  </svg>
);

export const CheckIcon = ({ className = "w-8 h-8" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={3} strokeLinecap="round" aria-hidden>
    <path d="M5 13l4 4L19 7" />
  </svg>
);

export const EditIcon = ({ className = "w-8 h-8" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} strokeLinecap="round" aria-hidden>
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
  </svg>
);

export const KeyboardIcon = ({ className = "w-6 h-6" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} strokeLinecap="round" aria-hidden>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
  </svg>
);

export const QrIcon = ({ className = "w-8 h-8" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} aria-hidden>
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
    <path d="M14 14h3v3h-3zM18 18h3v3" />
  </svg>
);

export const CashIcon = ({ className = "w-8 h-8" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} aria-hidden>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const PrintIcon = ({ className = "w-8 h-8" }: P) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={2} strokeLinejoin="round" aria-hidden>
    <path d="M7 9V3h10v6M7 17H4v-7h16v7h-3" />
    <rect x="7" y="14" width="10" height="7" />
  </svg>
);
