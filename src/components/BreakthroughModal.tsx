import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { BREAKTHROUGH_CHOICES as choices, CULTIVATION_RANKS } from '../game/data';
import { applyBreakthroughChoice } from '../game/rogueliteEngine';
import { paths, pathRank } from '../game/paths';
import type { BreakthroughChoice, PlayerState, MartialArtId } from '../game/types';
import { ScrollArt } from './ScrollArt';
import { Sparkles } from 'lucide-react';

interface BreakthroughModalProps {
  player: PlayerState;
  onChoose: (choice: BreakthroughChoice) => void;
}

const prints: Record<BreakthroughChoice['id'], MartialArtId> = {
  bt_expand_dantian: 'crescent_sword_qi',
  bt_sharpen_intent: 'solstice_thunder_arc',
  bt_still_mirror: 'flowing_water',
  bt_crimson_temper: 'crimson_lotus',
};

function gains(p: PlayerState, choice: BreakthroughChoice) {
  const next = applyBreakthroughChoice(p, choice);
  const changes = [
    ['Max AP', next.maxAp - p.maxAp],
    ['Max Qi', next.maxQi - p.maxQi],
    ['Max HP', next.maxHp - p.maxHp],
    ['ATK', next.atk - p.atk],
    ['Crit', next.critChance - p.critChance, '%'],
    ['Opening Intent', next.startSwordIntent - p.startSwordIntent],
    ['DEF', next.def - p.def],
    ['Parry window', Math.round((next.parryWindowBonus - p.parryWindowBonus) * 100), '%'],
    ['Resonance', Math.round((next.resonanceBonusPct - p.resonanceBonusPct) * 100), '%'],
    ['SPD', next.spd - p.spd],
  ] as const;
  return changes
    .filter(([, v]) => v > 0)
    .map(([name, v, unit]) => (
      <span key={name}>
        +{v}
        {unit} {name}
      </span>
    ));
}

export function BreakthroughModal({ player, onChoose }: BreakthroughModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, select] = useState(0);
  const [sealed, seal] = useState(false);
  const choice = choices[index];
  const path = paths[choice.id];
  const rankIndex = Math.max(
    1,
    CULTIVATION_RANKS.findIndex((r) => r.id === player.cultivationRank) - player.pendingBreakthroughs + 1,
  );
  const rank = CULTIVATION_RANKS[rankIndex];
  const restored = applyBreakthroughChoice(player, choice).hp - player.hp;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const done = useRef(onChoose);
  done.current = onChoose;
  useEffect(() => {
    if (!sealed) return;
    const t = window.setTimeout(() => done.current(choice), 550);
    return () => window.clearTimeout(t);
  }, [sealed, choice]);
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => e.preventDefault()}
      className="ascend"
      aria-labelledby="new-rank"
      style={{ '--blessing': path.color } as CSSProperties}
      data-sealed={sealed}
      onKeyDown={(e) => {
        if (sealed || e.altKey || e.metaKey || e.ctrlKey) return;
        let n = Number(e.key) - 1;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
          n = (index + choices.length + (e.key === 'ArrowRight' ? 1 : -1)) % choices.length;
        if (e.key === 'Enter') {
          e.preventDefault();
          if (!e.repeat) seal(true);
          return;
        }
        if (Number.isInteger(n) && choices[n]) {
          e.preventDefault();
          select(n);
          dialog.current?.querySelectorAll<HTMLButtonElement>('.edict')[n].focus();
        }
      }}
    >
      <div className="ascend-sky" aria-hidden="true">
        {sealed && <div className="awaken-seal">{path.seal}</div>}
        {Array.from({ length: 54 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 73) % 100) + '%',
              animationDelay: -i * 0.37 + 's',
              animationDuration: 5 + (i % 7) + 's',
            }}
          />
        ))}
      </div>
      <div className="ascend-body">
        <header>
          <div className="ascend-kicker">Cultivation Breakthrough</div>
          <h2 id="new-rank">
            {rank.name}
            <small>{rank.chineseTitle}</small>
          </h2>
          <div className="realm-line">
            {CULTIVATION_RANKS[rankIndex - 1].name} <span>→</span> Realm {rankIndex + 1} /{' '}
            {CULTIVATION_RANKS.length}
            <b>
              <Sparkles size={15} /> +1 Meridian Point
            </b>
          </div>
        </header>
        <div className="edict-row">
          {choices.map((c, i) => {
            const mark = paths[c.id],
              level = pathRank(player, c.id) + 1;
            return (
              <button
                type="button"
                key={c.id}
                aria-pressed={i === index}
                disabled={sealed}
                className="edict"
                onFocus={() => select(i)}
                onClick={() => select(i)}
                style={{ '--ink': mark.color, '--delay': i * 80 + 'ms' } as CSSProperties}
              >
                <ScrollArt id={prints[c.id]} />
                {i === index && (
                  <span className="chosen-path" aria-hidden="true">
                    Selected
                  </span>
                )}
                <kbd>{i + 1}</kbd>
                <em>{mark.seal}</em>
                <div className="edict-copy">
                  <small>
                    {c.subtitle} · {['I', 'II', 'III', 'IV', 'V'][level - 1] ?? level}
                  </small>
                  <strong>{mark.name}</strong>
                  <p>{mark.effect(level)}</p>
                  <div className="edict-gains">{gains(player, c)}</div>
                </div>
              </button>
            );
          })}
        </div>
        <footer>
          <p aria-live="polite">
            {sealed ? path.name + ' awakened' : choice.name}{' '}
            {restored > 0 && <b> · Recover {restored} HP</b>}
          </p>
          <button disabled={sealed} onClick={() => seal(true)}>
            {sealed ? 'Path sealed' : (pathRank(player, choice.id) ? 'Deepen ' : 'Embrace ') + path.name}{' '}
            <kbd>↵</kbd>
          </button>
          <div>Choose with 1–4 or ← →　·　Deepen a path or start a new one this run.</div>
        </footer>
      </div>
    </dialog>
  );
}
