import type { ActiveQTEState } from '../game/types';

export function BeatMeter({ state, onStrike }: { state: ActiveQTEState; onStrike: () => void }) {
  return (
    <button
      type="button"
      className="beat-meter"
      onPointerDown={(e) => {
        if (e.button === 0) onStrike();
      }}
      onClick={(e) => {
        if (!e.detail) onStrike();
      }}
    >
      <span>
        <strong>{state.label}</strong>
        <em>{state.lastResult}</em>
        <small>
          Beat {state.hitsDone + 1} / {state.totalHits}
        </small>
      </span>
      <div>
        <i
          style={{
            left: state.sweetStart * 100 + '%',
            width: (state.sweetEnd - state.sweetStart) * 100 + '%',
          }}
        />
        <b style={{ left: state.progress * 100 + '%' }} />
      </div>
      <kbd>Space</kbd> Strike
    </button>
  );
}
