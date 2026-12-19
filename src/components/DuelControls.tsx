import { ClairRadialArc, InkBrushBackdrop, DiamondApCrest } from './ClairFrame';
import type { ReactionPromptState } from '../game/types';

type Command = { label: string; hint: string; key: string; run: () => void };

export function DuelWheel({ commands, ap }: { commands: Command[]; ap?: number }) {
  return (
    <div className="duel-wheel">
      <div className="duel-core">
        <ClairRadialArc activeGlow />
        <span className="absolute right-12 top-2 whitespace-nowrap font-display text-2xl font-bold text-white drop-shadow-lg">
          Lin Feng
        </span>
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
            <strong className="block font-display text-[27px] leading-none">{label}</strong>
            <span className="block truncate text-[11px] text-[#dfd6bc]">{hint}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function DefenseControls({
  state,
  respond,
}: {
  state: ReactionPromptState;
  respond: (kind: 'parry' | 'dodge') => void;
}) {
  return (
    <div className="defense-controls pointer-events-auto text-center">
      <div className="font-display text-xl font-bold text-[#ffe4b0]">
        {state.attackName} · {state.hitIndex}/{state.totalHits}
      </div>
      <div className="text-xs text-[#e4d6ba]">
        {state.feedback ||
          (state.isUnparryable ? 'Dodge only' : state.isDelayed ? 'Delayed strike' : state.attackerName)}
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
