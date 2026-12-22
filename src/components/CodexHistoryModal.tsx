import { endings, type EndingId } from '../game/lastHeaven';
import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  BookOpen,
  History,
  Skull,
  Trophy,
  X,
  Swords,
  ScrollText,
  Gem,
  Shield,
  Flame,
  Sparkles,
} from 'lucide-react';
import {
  ALL_MARTIAL_ARTS,
  CULTIVATION_RANKS,
  ENEMY_TEMPLATES,
  EQUIPMENT,
  EQUIPMENT_IDS,
  RELIC_IDS,
  RELICS,
  RESONANCE_DEFINITIONS,
  STATUS_EFFECT_META,
} from '../game/data';
import type { MetaProgressState, RunHistoryEntry } from '../game/types';
import { FighterPortrait } from './FighterPortrait';
import './codex.css';

interface CodexHistoryModalProps {
  meta: MetaProgressState;
  onClose: () => void;
}

const shelves = [
  [
    'enemies',
    'Foes',
    Swords,
    Object.keys(ENEMY_TEMPLATES).length,
    'Face a foe in an expedition to record their fighting style and weaknesses.',
  ],
  [
    'martialArts',
    'Martial Arts',
    ScrollText,
    Object.keys(ALL_MARTIAL_ARTS).length,
    'Learn a technique from a scroll to preserve its teachings here.',
  ],
  ['relics', 'Relics', Gem, RELIC_IDS.length, 'Collect a relic on the road to reveal its powers.'],
  [
    'equipment',
    'Gear',
    Shield,
    EQUIPMENT_IDS.length,
    'Find equipment during an expedition to study its properties.',
  ],
  [
    'resonances',
    'Resonances',
    Sparkles,
    RESONANCE_DEFINITIONS.length,
    'Combine elemental effects in battle to discover a resonance.',
  ],
  [
    'statuses',
    'Statuses',
    Flame,
    Object.keys(STATUS_EFFECT_META).length,
    'Encounter a status effect in battle to learn how it works.',
  ],
  [
    'endings',
    'Endings',
    Trophy,
    Object.keys(endings).length,
    'Defeat Cheonma to write the last page of your expedition.',
  ],
  [
    'history',
    'Run History',
    History,
    0,
    'Finish an expedition in victory or defeat to record your journey here.',
  ],
] as const;

function Chronicle({ run }: { run: RunHistoryEntry }) {
  const victory = run.outcome === 'victory';
  const decisions = [
    run.ferry && (run.ferry === 'freed' ? 'Ferry freed' : 'Envoy seized'),
    run.bell && (run.bell === 'broken' ? 'Bell shattered' : 'Bell entrusted'),
    run.ending &&
      endings[run.ending] &&
      'Ending ' + endings[run.ending].number + ' · ' + endings[run.ending].title,
    run.thread && (run.thread === 'cut' ? 'Thread severed' : 'Min carried home'),
    run.register && (run.register === 'public' ? 'Names published' : 'Names erased'),
  ].filter(Boolean);
  return (
    <article>
      {victory ? <Trophy color="#e9c485" /> : <Skull color="#e68a74" />}
      <div>
        <h3>
          {victory ? 'Victory' : 'Defeat'} · Seed #{run.seed}
        </h3>
        <small>
          A{run.ascension} · {new Date(run.timestamp).toLocaleDateString()} ·{' '}
          {CULTIVATION_RANKS.find((r) => r.id === run.cultivationRank)?.name ?? 'Third-Rate'} ·{' '}
          {run.weaponId ? (EQUIPMENT[run.weaponId]?.name ?? run.weaponId) : 'Bare Hands'}
        </small>
        {decisions.length > 0 && <p>{decisions.join(' · ')}</p>}
        <p>
          Battles won {run.encountersCleared}　 Foes {run.enemiesDefeated}　 Best chain {run.bestParryChain}
          　 Relics {run.relicCount}　 Arts {run.martialArtCount}
        </p>
      </div>
    </article>
  );
}

export const CodexHistoryModal: React.FC<CodexHistoryModalProps> = ({ meta, onClose }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(0);
  const [key, label, Icon, total, hint] = shelves[selected];
  const log = meta.codex;
  const count = (id: typeof key) => (id === 'history' ? meta.history.length : log[id].length);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector<HTMLButtonElement>('nav button')?.focus();
    return () => el.close();
  }, []);
  function cycle(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const next = (selected + (e.key === 'ArrowDown' ? 1 : -1) + shelves.length) % shelves.length;
    setSelected(next);
    dialog.current?.querySelectorAll<HTMLButtonElement>('nav button')[next].focus();
  }

  return (
    <dialog
      ref={dialog}
      className="ink-archive"
      aria-labelledby="archive-heading"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
    >
      <div className="archive-book">
        <header>
          <h2 id="archive-heading">
            <BookOpen size={24} /> Codex &amp; History
          </h2>
          <span>
            {meta.totalRuns} runs　·　{meta.victories} victories　·　Ascension {meta.ascensionUnlocked}
          </span>
          <button onClick={onClose} aria-label="Close">
            <X />
          </button>
        </header>
        <div className="archive-pages">
          <nav aria-label="Archive sections" onKeyDown={cycle}>
            {shelves.map(([id, name, Mark, limit], i) => (
              <button key={id} aria-pressed={i === selected} onClick={() => setSelected(i)}>
                <Mark size={17} />
                {name}
                <small>
                  {count(id)}
                  {limit > 0 && '/' + limit}
                </small>
              </button>
            ))}
          </nav>
          <section key={key} aria-label={label} tabIndex={0}>
            {!count(key) ? (
              <div className="archive-empty">
                <Icon size={48} strokeWidth={1.1} />
                <h3>{label}</h3>
                <p>{hint}</p>
              </div>
            ) : (
              <>
                <div className="archive-heading">
                  {label}
                  <small>
                    {count(key)}
                    {total > 0 && ' of ' + total + ' discovered'}
                  </small>
                </div>
                {key === 'endings' &&
                  (Object.keys(endings) as EndingId[]).map((id) => {
                    const unlocked = log.endings.includes(id);
                    const tale = endings[id];
                    return (
                      <article key={id}>
                        <span className="ending-stamp" data-locked={!unlocked} aria-hidden="true">
                          {unlocked ? tale.seal : tale.number}
                        </span>
                        <div>
                          <small>Ending {tale.number}</small>
                          <h3>{unlocked ? tale.title : 'Sealed'}</h3>
                          {unlocked && (
                            <>
                              <em>{tale.line}</em>
                              <p>{tale.text}</p>
                            </>
                          )}
                        </div>
                      </article>
                    );
                  })}
                {key === 'history' && meta.history.map((run) => <Chronicle key={run.id} run={run} />)}
                {key === 'enemies' &&
                  log.enemies.map((id) => {
                    const foe = ENEMY_TEMPLATES[id];
                    return (
                      foe && (
                        <article key={id}>
                          <FighterPortrait id={id} />
                          <div>
                            <h3>{foe.name}</h3>
                            <small>
                              {foe.tier} · {foe.title}
                            </small>
                            <p>{foe.description}</p>
                            <p className="archive-stats">
                              HP {foe.maxHp}　 Posture {foe.maxPosture}　{' '}
                              <em>Weak to {foe.weaknesses.join(', ') || 'none'}</em>
                            </p>
                          </div>
                        </article>
                      )
                    );
                  })}
                {key === 'martialArts' &&
                  log.martialArts.map((id) => {
                    const art = ALL_MARTIAL_ARTS[id];
                    return (
                      art && (
                        <article key={id}>
                          <div>
                            <h3>
                              {art.name}　{art.chineseTitle}
                            </h3>
                            <small>
                              {art.apCost} AP · {art.damageType} · {art.hits} hit{art.hits > 1 ? 's' : ''}
                            </small>
                            <p>{art.description}</p>
                          </div>
                        </article>
                      )
                    );
                  })}
                {key === 'relics' &&
                  log.relics.map((id) => {
                    const relic = RELICS[id];
                    return (
                      relic && (
                        <article key={id}>
                          <div>
                            <h3>
                              {relic.name}　{relic.chineseTitle}
                            </h3>
                            <small>
                              {relic.rarity} · {relic.archetype}
                            </small>
                            <p>{relic.description}</p>
                            {relic.drawbackText && (
                              <p>
                                <em>{relic.drawbackText}</em>
                              </p>
                            )}
                          </div>
                        </article>
                      )
                    );
                  })}
                {key === 'equipment' &&
                  log.equipment.map((id) => {
                    const item = EQUIPMENT[id];
                    return (
                      item && (
                        <article key={id}>
                          <div>
                            <h3>{item.name}</h3>
                            <small>
                              {item.weaponClass ?? item.slot} · {item.rarity} ·{' '}
                              {item.passiveName ?? 'Artifact'}
                            </small>
                            <p>{item.passiveText}</p>
                          </div>
                        </article>
                      )
                    );
                  })}
                {key === 'resonances' &&
                  RESONANCE_DEFINITIONS.filter((r) => log.resonances.includes(r.id)).map((r) => (
                    <article key={r.id}>
                      <div>
                        <h3>
                          {r.name}　{r.chineseTitle}
                        </h3>
                        <p>{r.description}</p>
                      </div>
                    </article>
                  ))}
                {key === 'statuses' &&
                  log.statuses.map((id) => {
                    const status = STATUS_EFFECT_META[id];
                    return (
                      status && (
                        <article key={id}>
                          <div>
                            <h3>
                              {status.name}　{status.wuxiaName}
                            </h3>
                            <p>{status.shortDesc}</p>
                          </div>
                        </article>
                      )
                    );
                  })}
              </>
            )}
          </section>
        </div>
      </div>
    </dialog>
  );
};
