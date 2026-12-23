import { useMemo } from 'react';

interface ConfettiBurstProps {
  triggerKey: number;
}

const COLORS = ['#4A1942', '#A8466F', '#D4789B', '#F2B8CC', '#2E8B6A', '#E6B450'];

export function ConfettiBurst({ triggerKey }: ConfettiBurstProps) {
  const pieces = useMemo(() => {
    if (!triggerKey) return [];
    return Array.from({ length: 42 }, (_, idx) => ({
      id: `${triggerKey}-${idx}`,
      left: `${(idx * 2.4 + (idx % 5) * 1.1) % 100}%`,
      delay: `${(idx % 9) * 0.07}s`,
      color: COLORS[idx % COLORS.length],
    }));
  }, [triggerKey]);

  if (!triggerKey || pieces.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-[80] no-print">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left,
            backgroundColor: p.color,
            animationDelay: p.delay,
          }}
        />
      ))}
    </div>
  );
}
