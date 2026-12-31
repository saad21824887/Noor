import { AppIconId } from '../types/noor';

export function BrandIcon({ icon, className = 'w-6 h-6' }: { icon: AppIconId; className?: string }) {
  if (icon === 'arch') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
        <path d="M5 21V11a7 7 0 0 1 14 0v10" strokeLinecap="round" />
        <path d="M9 21v-6a3 3 0 0 1 6 0v6" strokeLinecap="round" />
        <path d="M3 21h18" strokeLinecap="round" />
      </svg>
    );
  }
  if (icon === 'star') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className} aria-hidden="true">
        <rect x="6" y="6" width="12" height="12" rx="1" />
        <rect x="6" y="6" width="12" height="12" rx="1" transform="rotate(45 12 12)" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      </svg>
    );
  }
  if (icon === 'minimal') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      </svg>
    );
  }
  // default: crescent
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8.5 8.5 0 1 0 10 10Z" strokeLinejoin="round" />
      <path d="M16.5 6.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
