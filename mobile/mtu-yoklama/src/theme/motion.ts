export const motion = {
  duration: {
    fast: 150,
    base: 240,
    slow: 380,
    blob: 18000,
  },
  spring: {
    soft: { stiffness: 200, damping: 22, mass: 1 },
    snap: { stiffness: 300, damping: 20, mass: 1 },
    bounce: { stiffness: 180, damping: 14, mass: 1 },
  },
  easing: {
    standard: [0.4, 0, 0.2, 1] as const,
    decelerate: [0, 0, 0.2, 1] as const,
    accelerate: [0.4, 0, 1, 1] as const,
  },
  press: {
    scale: 0.96,
    opacity: 0.85,
  },
} as const;

export type Motion = typeof motion;

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function withOpacity(color: string, opacity: number): string {
  const clamped = Math.max(0, Math.min(1, opacity));
  if (color.startsWith('rgba(') || color.startsWith('rgb(')) {
    const m = color.match(/rgba?\(([^)]+)\)/);
    if (!m || !m[1]) return color;
    const parts = m[1].split(',').map((p) => p.trim());
    const r = parts[0] ?? '0';
    const g = parts[1] ?? '0';
    const b = parts[2] ?? '0';
    return `rgba(${r}, ${g}, ${b}, ${clamped})`;
  }
  const m = color.match(HEX_RE);
  if (!m || !m[1]) return color;
  let hex = m[1];
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}
