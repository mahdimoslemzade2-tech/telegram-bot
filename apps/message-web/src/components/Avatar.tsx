'use client';
import { ReactNode } from 'react';

interface Props {
  name: string;
  color: string;
  avatar?: string;
  online?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function Avatar({ name, color, avatar, online, size = 'md' }: Props) {
  const initial = avatar || name.trim().charAt(0) || '?';
  const cls = size === 'sm' ? 'avatar-sm' : size === 'lg' ? 'avatar-lg' : '';
  return (
    <div className={`avatar ${cls}`} style={{ background: `linear-gradient(135deg, ${color} 0%, ${shade(color, -25)} 100%)` }}>
      <span>{initial}</span>
      {online && <span className="online-dot" />}
    </div>
  );
}

function shade(hex: string, percent: number): string {
  // Simple hex darken/lighten (percent negative = darker).
  const c = hex.replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (percent / 100) * 255)));
  r = f(r); g = f(g); b = f(b);
  return `rgb(${r},${g},${b})`;
}
