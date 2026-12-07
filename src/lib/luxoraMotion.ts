import type { Variants } from 'framer-motion';

export const LUXORA_EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Reliable scroll-trigger viewport settings across desktop and tall mobile grids.
 * Using amount: 0.08 guarantees grids taller than a phone screen never stall at opacity 0.
 */
export const GRID_VIEWPORT = {
  once: true,
  amount: 0.08,
} as const;

export const SECTION_VIEWPORT = {
  once: true,
  amount: 0.14,
} as const;

export function createStaggerContainer(
  staggerChildren = 0.075,
  delayChildren = 0.04
): Variants {
  return {
    hidden: {},
    visible: {
      transition: {
        staggerChildren,
        delayChildren,
      },
    },
  };
}

export const GRID_ITEM_VARIANTS: Variants = {
  hidden: {
    opacity: 0,
    y: 22,
    scale: 0.985,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.52,
      ease: LUXORA_EASE,
    },
  },
};

export const LIST_ROW_VARIANTS: Variants = {
  hidden: {
    opacity: 0,
    y: 16,
    x: -8,
  },
  visible: {
    opacity: 1,
    y: 0,
    x: 0,
    transition: {
      duration: 0.46,
      ease: LUXORA_EASE,
    },
  },
};

export const SECTION_HEADER_VARIANTS: Variants = {
  hidden: {
    opacity: 0,
    y: 18,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.52,
      ease: LUXORA_EASE,
    },
  },
};

export const SHOWCASE_MEDIA_VARIANTS: Variants = {
  hidden: {
    opacity: 0,
    y: 24,
    scale: 0.985,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.65,
      ease: LUXORA_EASE,
    },
  },
};
