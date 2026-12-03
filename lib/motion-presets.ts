/**
 * Motion tokens inspired by Emil Kowalski's web animation principles:
 * - Fast, purposeful durations (150–240ms)
 * - Strong cubic ease-out curves for immediate responsiveness
 * - Critically damped springs for tactile layout/drag transitions without cartoon bounce
 * - Subtle scale feedback (0.96–0.97) for physical press and origin-aware dialogs
 */

export const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.77, 0, 0.175, 1];

export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 38,
  mass: 0.78,
};

export const SPRING_GENTLE = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 34,
  mass: 0.85,
};

export const TRANSITION_FAST = {
  duration: 0.16,
  ease: EASE_OUT,
};

export const TRANSITION_BASE = {
  duration: 0.2,
  ease: EASE_OUT,
};

export const TAP_PRESS = {
  scale: 0.97,
};
