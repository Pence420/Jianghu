import { ClairRadialArc, InkBrushBackdrop, DiamondApCrest } from './ClairFrame';
import type { ReactionPromptState } from '../game/types';

type Command = { label: string; hint: string; key: string; run: () => void };

export function DuelWheel({ commands, ap }: { commands: Command[]; ap?: number }) {
  return (
    <div className="duel-wheel">
      <div className="duel-core">
        <ClairRadialArc activeGlow />
        {ap !== undefined ? (
          <DiamondApCrest ap={ap} />
        ) : (
          <div className="grid size-10 rotate-45 place-items-center border-2 border-[#e5ca87] bg-[#112127] shadow-lg">
            <span className="-rotate-45 text-2xl text-[#e5ca87]">武</span>
          </div>
        )}
      </div>
      {commands.map(({ label, hint, key, run }, i) => (
        <button className="duel-command" key={key} onClick={run}>
          <InkBrushBackdrop
            direction={i === 0 ? 'left' : 'right'}
            active
            accentHex={i === 1 || i === 2 ? '#82bec9' : '#e5ca87'}
          />
          <span className="relative grid size-10 shrink-0 place-items-center rounded-full border border-[#e5ca87] bg-[#0a1015] font-mono text-base text-[#f6dfaa]">
            {key}
          </span>
          <span className="relative min-w-0">
            <strong className="block font-display text-[23px] leading-none">{label}</strong>
            <span className="block truncate text-xs text-[#dfd6bc]">{hint}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function DefenseControls({
  state,
  blind = false,
  respond,
}: {
  state: ReactionPromptState;
  blind?: boolean;
  respond: (kind: 'parry' | 'dodge') => void;
}) {
  return (
    <div data-dodge={state.isUnparryable} className="defense-controls pointer-events-auto text-center">
      <div className="font-display text-xl font-bold text-[#ffe4b0]">
        {blind ? state.attackerName : state.attackName + ' · ' + state.hitIndex + '/' + state.totalHits}
      </div>
      <div className="text-xs text-[#e4d6ba]">
        {state.feedback ||
          (state.isUnparryable
            ? 'Dodge only'
            : blind
              ? 'Watch the weapon'
              : state.hitIndex === 1
                ? state.telegraph
                : state.attackerName)}
      </div>
      <div className="mt-2 flex gap-2">
        {(['parry', 'dodge'] as const).map((kind) => (
          <button
            key={kind}
            disabled={kind === 'parry' && state.isUnparryable}
            onPointerDown={(e) => {
              if (e.button === 0) respond(kind);
            }}
            onClick={(e) => {
              if (e.detail === 0) respond(kind);
            }}
            className="min-h-12 flex-1 border border-[#cbb06a]/70 bg-[#201b15] font-bold text-[#ffe4b0] disabled:opacity-35 active:bg-[#5b472c]"
          >
            {kind === 'parry' ? 'Parry · E' : 'Dodge · Space'}
          </button>
        ))}
      </div>
    </div>
  );
}
