'use client';
export function TypingIndicator() {
  return (
    <span className="inline-flex items-center text-xs opacity-60">
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </span>
  );
}
