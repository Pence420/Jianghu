import type { ActiveQTEState } from '../game/types';
import { judgeBeat } from '../game/skillTiming';

export function BeatMeter({
  state,
  onStrike,
  target = 0.81,
}: {
  state: ActiveQTEState;
  onStrike: () => void;
  target?: number;
}) {
  const { progress, sweetStart, sweetEnd, totalHits, hitsDone } = state;
  const radius = (t: number) => 64 - 44 * t;
  const grade = judgeBeat(progress);
  return (
    <button
      type="button"
      className="beat-meter"
      style={{ left: (target - 0.115) * 100 + '%' }}
      aria-label={state.label + ' · Space · ' + (hitsDone + 1) + ' / ' + totalHits}
      onPointerDown={(e) => {
        if (e.button === 0) onStrike();
      }}
      onClick={(e) => {
        if (!e.detail) onStrike();
      }}
    >
      <svg viewBox="0 0 140 140" fill="none" aria-hidden="true">
        <circle cx="70" cy="70" r="47" fill="#071018ad" stroke="#d6bc865b" strokeDasharray="1 4" />
        <circle
          cx="70"
          cy="70"
          r={radius((sweetStart + sweetEnd) / 2)}
          stroke={grade === 'perfect' ? '#ffefad' : '#d9994d'}
          strokeWidth={44 * (sweetEnd - sweetStart)}
        />
        {[0, 90, 180, 270].map((a) => (
          <path key={a} transform={'rotate(' + a + ' 70 70)'} d="M70 22l4 7-4 5-4-5Z" fill="#ffe8af" />
        ))}
        <circle
          cx="70"
          cy="70"
          r={radius(progress)}
          stroke={grade === 'perfect' ? '#fff' : grade === 'good' ? '#a8ffe9' : '#dbf2ef'}
          strokeWidth="2.6"
          style={{ filter: 'drop-shadow(0 0 4px #68e5f0)' }}
        />
        <text x="70" y="74" textAnchor="middle" fill="#fff5e0" fontSize="12" fontWeight="bold">
          SPACE
        </text>
        {totalHits > 1 &&
          Array.from({ length: totalHits }, (_, i) => (
            <circle
              key={i}
              cx={70 + (i - (totalHits - 1) / 2) * 14}
              cy="125"
              r="4"
              fill={i < hitsDone ? '#ffdb89' : i === hitsDone ? '#fff' : '#222'}
              stroke="#ffde9a"
            />
          ))}
      </svg>
      <strong>{state.label}</strong>
      <em>{state.lastResult}</em>
    </button>
  );
}
