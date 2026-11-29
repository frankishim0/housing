import Link from 'next/link';

/**
 * Nova Domus mark: a doorway arch (domus = home) with a four-point spark (nova = new star) inside.
 * `onDark` swaps the palette for use on the deep-green hero and footer.
 */
export function LogoMark({ size = 40, onDark = false, className }: { size?: number; onDark?: boolean; className?: string }) {
  const tile = onDark ? '#F2B544' : '#0C2E26';
  const arch = onDark ? '#0C2E26' : '#F4F6F3';
  const spark = onDark ? '#0C2E26' : '#F2B544';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Nova Domus" className={className}>
      <rect width="64" height="64" rx="16" fill={tile} />
      <path d="M18 50V30a14 14 0 0 1 28 0v20" fill="none" stroke={arch} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 27c.9 5.3 1.9 6.9 7 8-5.1 1.1-6.1 2.7-7 8-.9-5.3-1.9-6.9-7-8 5.1-1.1 6.1-2.7 7-8Z" fill={spark} />
    </svg>
  );
}

export function Logo({ onDark = false, tagline = false, href = '/' }: { onDark?: boolean; tagline?: boolean; href?: string }) {
  return (
    <Link href={href} aria-label="Nova Domus home" className="inline-flex shrink-0 items-center gap-2.5">
      <LogoMark size={42} onDark={onDark} />
      <span className="leading-tight">
        <span className={`font-display block whitespace-nowrap text-xl font-bold tracking-tight ${onDark ? 'text-white' : 'text-ink'}`}>Nova Domus</span>
        {tagline && <span className={`block text-xs ${onDark ? 'text-white/60' : 'text-slate-500'}`}>Global real-estate marketplace</span>}
      </span>
    </Link>
  );
}
