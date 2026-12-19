import type { AnimationSpeed } from './types';

// One timing profile for the training and expedition meters.
export const beatSeconds = (speed: AnimationSpeed) => (speed === 2 ? 0.64 : speed === 1.5 ? 0.76 : 0.9);
export const timing = { sweetStart: 0.62, sweetEnd: 0.8 };
export function judgeBeat(p: number) {
  return p >= timing.sweetStart && p <= timing.sweetEnd
    ? 'perfect'
    : p >= 0.48 && p <= 0.91
      ? 'good'
      : 'miss';
}
