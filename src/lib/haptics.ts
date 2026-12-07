export type HapticPattern = 'tap' | 'soft' | 'confirm' | 'warning';

const PATTERNS: Record<HapticPattern, number | number[]> = {
  tap: 8,
  soft: 5,
  confirm: [10, 28, 12],
  warning: [14, 24, 14],
};

export function isHapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function triggerHaptic(pattern: HapticPattern = 'tap', enabled = true): void {
  if (!enabled) return;
  if (typeof window === 'undefined') return;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;
  if (!isHapticsSupported()) return;

  try {
    navigator.vibrate(PATTERNS[pattern]);
  } catch {
    // Ignore unsupported platform restrictions silently
  }
}
