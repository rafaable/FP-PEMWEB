import { useMemo } from 'react';

const MAX_SIZE = 48; // buih tidak boleh lebih besar dari ini
const DEFAULT_TONES = ['aqua', 'blue', 'navy', 'aqua', 'blue'];

// generator acak yang konsisten (seed sama = posisi sama), jadi tidak loncat saat re-render
function seededRandom(seed) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// buih kecil tambahan, disebar terutama di sisi kiri/kanan supaya tidak menutupi konten
function makeExtras(count, seed, tones) {
  const rnd = seededRandom(seed);
  return Array.from({ length: count }, (_, i) => {
    const onLeft = rnd() < 0.5;
    const edge = `${(0.5 + rnd() * 13).toFixed(1)}%`;
    return {
      size: Math.round(8 + Math.pow(rnd(), 1.6) * 24),
      top: `${(2 + rnd() * 90).toFixed(1)}%`,
      [onLeft ? 'left' : 'right']: edge,
      opacity: 0.7 + rnd() * 0.25,
      tone: tones[i % tones.length],
      delay: Number((rnd() * 6).toFixed(1)),
      duration: Number((7 + rnd() * 7).toFixed(1)),
      drift: Math.round((rnd() - 0.5) * 22),
      rise: -Math.round(14 + rnd() * 16),
      tilt: Math.round((rnd() - 0.5) * 12),
    };
  });
}

export function BubbleDecor({ items = [], className = '', extra, tones = DEFAULT_TONES, seed = 1 }) {
  const bubbles = useMemo(() => {
    const count = extra ?? Math.max(4, Math.round(items.length * 0.8));
    return [...items, ...makeExtras(count, seed * 31 + items.length, tones)];
  }, [items, extra, tones, seed]);

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-0 overflow-hidden ${className}`}>
      {bubbles.map((b, index) => {
        const size = Math.min(b.size ?? 40, MAX_SIZE);
        const fine = b.fine ?? size < 18;
        const style = {
          width: `${size}px`,
          height: `${size}px`,
          top: b.top,
          left: b.left,
          right: b.right,
          bottom: b.bottom,
          // dibuat lebih pekat & gerakannya lebih lebar supaya animasinya kelihatan
          opacity: Math.min(1, (b.opacity ?? 0.9) * 1.3 + 0.08),
          '--buih-size': `${size}px`,
          '--buih-duration': `${((b.duration ?? 10) * 0.8).toFixed(1)}s`,
          '--buih-delay': `${b.delay ?? 0}s`,
          '--buih-drift': `${(b.drift ?? 10) * 2}px`,
          '--buih-rise': `${(b.rise ?? -18) * 2}px`,
          '--buih-tilt': `${b.tilt ?? 4}deg`,
          '--buih-scale': b.scale ?? 1.08,
        };
        return (
          <span
            key={index}
            className="buih-bubble"
            data-tone={b.tone}
            data-fine={fine ? 'true' : undefined}
            style={style}
          />
        );
      })}
    </div>
  );
}

export function SparkleMark({ className = '', size = 16, style }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3v18M3 12h18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function WaveEdge({ className = '' }) {
  return (
    <svg
      viewBox="0 0 1440 96"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 -bottom-px z-[1] block h-12 w-full text-soft sm:h-16 lg:h-24 ${className}`}
    >
      <path fill="currentColor" d="M0,52 C220,96 460,8 740,46 C1000,82 1220,18 1440,60 L1440,96 L0,96 Z" />
    </svg>
  );
}
