import { BookOpen, Pause, Save, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import type { AppSettings } from '../game/types';
import './travel.css';

type ToolProps = {
  settings: AppSettings;
  update: (patch: Partial<AppSettings>) => void;
  inspect: () => void;
} & (
  | { exit: () => void; pause?: never; points: number }
  | { pause: () => void; exit?: never; points?: never }
);

export function TravelTools({ settings, update, inspect, pause, exit, points }: ToolProps) {
  return (
    <div className="travel-tools pointer-events-auto">
      <button
        onClick={inspect}
        title={pause ? 'Inspect Martial Arts, Resonances & Relics' : 'Profile & Meridians'}
      >
        <BookOpen />
        <span>{pause ? 'Scrolls' : 'Profile & Meridians'}</span>
        {!!points && <b>+{points}</b>}
      </button>
      <div role="group" aria-label="Battle speed">
        {([1, 1.5, 2] as const).map((speed) => (
          <button
            key={speed}
            aria-pressed={settings.animationSpeed === speed}
            onClick={() => update({ animationSpeed: speed, fastMode: speed > 1 })}
          >
            {speed}x
          </button>
        ))}
      </div>
      {pause && (
        <button
          onClick={() => update({ showDebug: !settings.showDebug })}
          aria-pressed={settings.showDebug}
          title="Performance Overlay"
        >
          <SlidersHorizontal />
        </button>
      )}
      <button
        aria-label="Toggle Mute"
        title={settings.muted ? 'Unmute' : 'Mute'}
        onClick={() => update({ muted: !settings.muted })}
      >
        {settings.muted ? <VolumeX /> : <Volume2 />}
      </button>
      {pause ? (
        <button onClick={pause} aria-label="Pause Menu" title="Pause (Esc)">
          <Pause />
        </button>
      ) : (
        <button onClick={exit} title="Save & Exit">
          <Save />
          <span>Save &amp; Exit</span>
        </button>
      )}
    </div>
  );
}
