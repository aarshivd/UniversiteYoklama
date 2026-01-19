// ═══════════════════════════════════════════════════════════════════════════════
// MOTION UTILITIES
// Accessibility: Respect user's reduced motion preferences
// ═══════════════════════════════════════════════════════════════════════════════

import type { Variants, Transition, TargetAndTransition } from 'framer-motion';

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface MotionVariants {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  exit: TargetAndTransition;
  transition: Transition;
}

// ─────────────────────────────────────────────────────────────────────────────
// MOTION VARIANT FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Creates motion variants that respect reduced motion preferences
 */
export function safeMotionVariants(reducedMotion: boolean): MotionVariants {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0 },
    };
  }

  return {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
    transition: { duration: 0.3, ease: 'easeOut' },
  };
}

/**
 * Creates fade-only variants (no movement)
 */
export function safeFadeVariants(reducedMotion: boolean): MotionVariants {
  return {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: reducedMotion ? 0 : 0.2 },
  };
}

/**
 * Creates scale variants that respect reduced motion
 */
export function safeScaleVariants(reducedMotion: boolean): MotionVariants {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0 },
    };
  }

  return {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.95 },
    transition: { duration: 0.2, ease: 'easeOut' },
  };
}

/**
 * Creates tooltip-specific variants with subtle scale and y-offset
 * Optimized for quick appearance with smooth easing
 */
export function safeTooltipVariants(reducedMotion: boolean): MotionVariants {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0 },
    };
  }

  return {
    initial: { opacity: 0, scale: 0.96, y: -4 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.96, y: -4 },
    transition: {
      duration: 0.15,
      ease: [0.16, 1, 0.3, 1], // Custom bezier for snappy feel
    },
  };
}

/**
 * Creates slide-in variants from different directions
 */
export function safeSlideVariants(
  reducedMotion: boolean,
  direction: 'left' | 'right' | 'up' | 'down' = 'up'
): MotionVariants {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0 },
    };
  }

  const offsets = {
    left: { x: -20, y: 0 },
    right: { x: 20, y: 0 },
    up: { x: 0, y: 20 },
    down: { x: 0, y: -20 },
  };

  const offset = offsets[direction];

  return {
    initial: { opacity: 0, ...offset },
    animate: { opacity: 1, x: 0, y: 0 },
    exit: { opacity: 0, ...offset },
    transition: { duration: 0.3, ease: 'easeOut' },
  };
}

/**
 * Creates staggered children animation variants
 */
export function safeStaggerVariants(reducedMotion: boolean): Variants {
  if (reducedMotion) {
    return {
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: { duration: 0 },
      },
    };
  }

  return {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.1,
      },
    },
  };
}

/**
 * Creates item variants for staggered animations
 */
export function safeStaggerItemVariants(reducedMotion: boolean): Variants {
  if (reducedMotion) {
    return {
      hidden: { opacity: 0 },
      visible: { opacity: 1 },
    };
  }

  return {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.2 },
    },
  };
}

/**
 * Returns a safe transition based on reduced motion preference
 */
export function safeTransition(reducedMotion: boolean, duration = 0.3): Transition {
  return {
    duration: reducedMotion ? 0 : duration,
    ease: 'easeOut',
  };
}

/**
 * Returns a spring transition based on reduced motion preference
 */
export function safeSpringTransition(reducedMotion: boolean): Transition {
  if (reducedMotion) {
    return { duration: 0 };
  }

  return {
    type: 'spring',
    stiffness: 300,
    damping: 30,
  };
}
