import type { AnimationSpeed, EnemyAttackPattern } from './types';

// Seconds between contacts. The pause belongs to the technique, so the same
// drill can be learned in training before facing it on the road.
const cadence: Record<string, number[]> = {
  pilgrim_steps: [1.06, 0.6],
  mirror_palm: [0.61, 1.08, 0.57],
  ma_shadow: [0.61, 1.06],
  ma_bell: [0.61, 0.74, 1.18],
  ma_suture: [0.63, 0.94],
  ma_silence: [0.75, 0.58, 1.04, 1.21],
  ma_rain: [0.62, 1.01, 0.59],
  ma_tears: [1.17, 0.6],
  reef_gills: [0.55, 0.98],
  veil_echo: [0.63, 1.08],
  diver_claws: [0.56, 0.85, 0.61],
  wen_lesson: [0.58, 1.12],
  wen_echo: [0.78, 1.09],
  choir_roll: [0.91, 0.59, 1.12],
  choir_echo: [0.58, 1.04],
  choir_tongues: [0.55, 0.75, 0.94],
  salt_rush: [0.59, 1.06],
  ash_seals: [0.96, 0.58],
  ink_name: [0.61, 1.17],
  spear_sweep_combo: [0.82, 0.58],
  assassin_venom_flurry: [0.57, 0.86],
  saint_ten_thousand_swords: [0.61, 0.61, 0.75, 1.06],
  empress_blossom_storm: [0.76, 0.56, 0.9],
  tide_bells: [0.64, 0.94],
  tide_fleet: [0.68, 0.98, 0.62],
  silk_pin: [0.58, 0.94],
  yan_ink: [0.6, 1.04],
  yan_sentence: [0.57, 1.08, 0.56],
  shen_roll: [0.63, 0.63, 1.05],
};

export const getAnimSpeedScale = (speed: AnimationSpeed) => (speed === 2 ? 0.68 : speed === 1.5 ? 0.82 : 1);

export function defenseTiming(pattern: EnemyAttackPattern, speed: AnimationSpeed, bonus: number) {
  const scale = getAnimSpeedScale(speed);
  const duration = Math.max(0.82, pattern.windupDuration) * scale;
  const intervals = Array.from(
    { length: pattern.hits - 1 },
    (_, i) => (cadence[pattern.id]?.[i] ?? Math.max(0.66, pattern.hitInterval)) * scale,
  );
  const parrySeconds = Math.min(0.235, 0.135 + bonus) * scale;
  const dodgeSeconds = Math.min(0.35, 0.26 + bonus * 0.6) * scale;
  return { duration, intervals, parrySeconds, dodgeSeconds };
}

// A feint holds its shape even at fast playback. The weapon still makes
// contact at t = 1 and only the final release has a glint.
export function windupPose(t: number, feint: boolean) {
  if (!feint) return 0.68 * t + 0.32 * t ** 4;
  if (t < 0.36) return (0.46 * t) / 0.36;
  if (t < 0.61) return 0.46 - (0.19 * (t - 0.36)) / 0.25;
  return 0.27 + 0.73 * ((t - 0.61) / 0.39) ** 2;
}

// A blind bout uses only attacks the player can actually respond to. Two
// phases may share a name, so never put the same technique back to back.
export function drawBout(pool: EnemyAttackPattern[], rng = Math.random) {
  const picks: number[] = [];
  if (!pool.length) return picks;
  for (let i = 0; i < 3; i++) {
    const previous = pool[picks[i - 1]];
    const options = pool.map((_, j) => j).filter((j) => pool[j].id !== previous?.id);
    picks.push(options.length ? options[Math.floor(rng() * options.length)] : 0);
  }
  return picks;
}
