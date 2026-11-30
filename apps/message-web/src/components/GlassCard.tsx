'use client';
import { ReactNode } from 'react';

export function GlassCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`glass rounded-2xl p-5 animate-fade-in ${className}`}>{children}</div>
  );
}
