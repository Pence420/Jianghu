import React, { useState } from 'react';
import { BookOpen, History, Lock, Skull, Trophy, X } from 'lucide-react';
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
import type {
  EnemyArchetypeId,
  MartialArtId,
  MetaProgressState,
  StatusEffectId,
} from '../game/types';

interface CodexHistoryModalProps {
  meta: MetaProgressState;
  onClose: () => void;
}

type ModalTab = 'history' | 'codex';
type CodexSection = 'enemies' | 'arts' | 'relics' | 'equipment' | 'resonances' | 'statuses';

const ALL_ART_IDS = Object.keys(ALL_MARTIAL_ARTS) as MartialArtId[];
const ALL_ENEMY_IDS = Object.keys(ENEMY_TEMPLATES) as EnemyArchetypeId[];
const ALL_STATUS_IDS = Object.keys(STATUS_EFFECT_META) as StatusEffectId[];

export const CodexHistoryModal: React.FC<CodexHistoryModalProps> = ({ meta, onClose }) => {
  const [tab, setTab] = useState<ModalTab>('codex');
  const [section, setSection] = useState<CodexSection>('enemies');

  const discoveredCounts = {
    enemies: `${meta.codex.enemies.length}/${ALL_ENEMY_IDS.length}`,
    arts: `${meta.codex.martialArts.length}/${ALL_ART_IDS.length}`,
    relics: `${meta.codex.relics.length}/${RELIC_IDS.length}`,
    equipment: `${meta.codex.equipment.length}/${EQUIPMENT_IDS.length}`,
    resonances: `${meta.codex.resonances.length}/${RESONANCE_DEFINITIONS.length}`,
    statuses: `${meta.codex.statuses.length}/${ALL_STATUS_IDS.length}`,
  };

  const rankName = (id: string) =>
    CULTIVATION_RANKS.find((r) => r.id === id)?.name ?? 'Third-Rate';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 px-4 py-6">
      <div className="w-full max-w-[920px] max-h-[88vh] flex flex-col border border-[#cbb06a]/50 bg-[#100d0b] text-[#f1e8d6] shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#cbb06a]/28">
          <div>
            <p className="text-[9px] uppercase tracking-[0.28em] text-[#cbb06a]/85">
              Sect Archive · 藏經閣
            </p>
            <h2 className="font-serif-title text-[22px] tracking-[0.08em] text-[#f8f1e1]">
              Codex &amp; Run Chronicles
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-4 text-[11px] text-[#b4a892]">
              <span>Runs: <strong className="text-[#e5ca87] tabular-nums">{meta.totalRuns}</strong></span>
              <span>Victories: <strong className="text-[#76ab9d] tabular-nums">{meta.victories}</strong></span>
              <span>Ascension: <strong className="text-[#e5ca87] tabular-nums">A{meta.ascensionUnlocked}</strong></span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="border border-[#cbb06a]/35 hover:border-[#cbb06a]/80 p-1.5 text-[#cbb06a] cursor-pointer transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main tabs */}
        <div className="flex border-b border-[#cbb06a]/25 px-6 pt-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('codex')}
            className={`flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-[0.2em] border-b-2 transition-colors cursor-pointer ${
              tab === 'codex'
                ? 'border-[#cbb06a] text-[#f5ecd7]'
                : 'border-transparent text-[#8f8573] hover:text-[#d8ceb8]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Discovery Codex
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-[0.2em] border-b-2 transition-colors cursor-pointer ${
              tab === 'history'
                ? 'border-[#cbb06a] text-[#f5ecd7]'
                : 'border-transparent text-[#8f8573] hover:text-[#d8ceb8]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Run History ({meta.history.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {tab === 'codex' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['enemies', 'Foes'],
                    ['arts', 'Martial Arts'],
                    ['relics', 'Relics'],
                    ['equipment', 'Gear'],
                    ['resonances', 'Resonances'],
                    ['statuses', 'Statuses'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSection(key)}
                    className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
                      section === key
                        ? 'border-[#cbb06a] bg-[#cbb06a]/15 text-[#f7eedc]'
                        : 'border-[#cbb06a]/22 bg-[#16120f] text-[#9b907d] hover:text-[#e5dcc9]'
                    }`}
                  >
                    {label} <span className="ml-1 opacity-75 tabular-nums">{discoveredCounts[key]}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {section === 'enemies' &&
                  ALL_ENEMY_IDS.map((eid) => {
                    const tpl = ENEMY_TEMPLATES[eid];
                    const seen = meta.codex.enemies.includes(eid);
                    return (
                      <div
                        key={eid}
                        className={`border p-3 ${
                          seen
                            ? 'border-[#cbb06a]/35 bg-[#171310]'
                            : 'border-[#cbb06a]/14 bg-[#0c0a09]/80 opacity-65'
                        }`}
                      >
                        {seen ? (
                          <>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-serif-title text-[14px] text-[#f4ebd7]">
                                {tpl.name}
                              </span>
                              <span className="text-[9px] uppercase tracking-[0.16em] text-[#cbb06a]">
                                {tpl.tier}
                              </span>
                            </div>
                            <p className="text-[10px] text-[#9e9480] mt-0.5">{tpl.title}</p>
                            <p className="text-[11px] text-[#d6cebc] mt-2 leading-snug">
                              {tpl.description}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
                              <span className="text-[#76ab9d]">HP {tpl.maxHp}</span>
                              <span className="text-[#e5ca87]">Posture {tpl.maxPosture}</span>
                              <span className="text-[#e9959d]">
                                Weak: {tpl.weaknesses.join(', ')}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center gap-2 text-[#776e5e] py-4 justify-center">
                            <Lock className="w-3.5 h-3.5" />
                            <span className="text-[11px] uppercase tracking-[0.18em]">
                              Undiscovered Foe
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                {section === 'arts' &&
                  ALL_ART_IDS.map((aid) => {
                    const art = ALL_MARTIAL_ARTS[aid];
                    const seen = meta.codex.martialArts.includes(aid);
                    return (
                      <div
                        key={aid}
                        className={`border p-3 ${
                          seen
                            ? 'border-[#cbb06a]/35 bg-[#171310]'
                            : 'border-[#cbb06a]/14 bg-[#0c0a09]/80 opacity-65'
                        }`}
                      >
                        {seen ? (
                          <>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-serif-title text-[14px] text-[#f4ebd7]">
                                {art.name}
                              </span>
                              <span className="text-[10px] text-[#cbb06a]">{art.chineseTitle}</span>
                            </div>
                            <p className="text-[10px] text-[#a79c84] mt-0.5 uppercase tracking-[0.14em]">
                              {art.apCost} AP · {art.damageType} · {art.hits} hit{art.hits > 1 ? 's' : ''}
                            </p>
                            <p className="text-[11px] text-[#d6cebc] mt-2 leading-snug">
                              {art.description}
                            </p>
                          </>
                        ) : (
                          <div className="flex items-center gap-2 text-[#776e5e] py-4 justify-center">
                            <Lock className="w-3.5 h-3.5" />
                            <span className="text-[11px] uppercase tracking-[0.18em]">
                              Unlearned Art
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                {section === 'relics' &&
                  RELIC_IDS.map((rid) => {
                    const relic = RELICS[rid];
                    const seen = meta.codex.relics.includes(rid);
                    return (
                      <div
                        key={rid}
                        className={`border p-3 ${
                          seen
                            ? relic.rarity === 'cursed'
                              ? 'border-[#c94954]/55 bg-[#1a1011]'
                              : 'border-[#cbb06a]/35 bg-[#171310]'
                            : 'border-[#cbb06a]/14 bg-[#0c0a09]/80 opacity-65'
                        }`}
                      >
                        {seen ? (
                          <>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-serif-title text-[13px] text-[#f4ebd7]">
                                {relic.name}
                              </span>
                              <span
                                className={`text-[9px] uppercase tracking-[0.14em] ${
                                  relic.rarity === 'cursed'
                                    ? 'text-[#f09ba2]'
                                    : relic.rarity === 'rare'
                                    ? 'text-[#e5ca87]'
                                    : 'text-[#a39985]'
                                }`}
                              >
                                {relic.rarity}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#d6cebc] mt-1.5 leading-snug">
                              {relic.description}
                            </p>
                            {relic.drawbackText && (
                              <p className="text-[10px] text-[#f09ba2] mt-1.5 border-t border-[#c94954]/25 pt-1">
                                Drawback: {relic.drawbackText}
                              </p>
                            )}
                          </>
                        ) : (
                          <div className="flex items-center gap-2 text-[#776e5e] py-4 justify-center">
                            <Lock className="w-3.5 h-3.5" />
                            <span className="text-[11px] uppercase tracking-[0.18em]">
                              Undiscovered Relic
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                {section === 'equipment' &&
                  EQUIPMENT_IDS.map((eqId) => {
                    const eq = EQUIPMENT[eqId];
                    const seen = meta.codex.equipment.includes(eqId);
                    return (
                      <div
                        key={eqId}
                        className={`border p-3 ${
                          seen
                            ? 'border-[#cbb06a]/35 bg-[#171310]'
                            : 'border-[#cbb06a]/14 bg-[#0c0a09]/80 opacity-65'
                        }`}
                      >
                        {seen ? (
                          <>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-serif-title text-[13px] text-[#f4ebd7]">
                                {eq.name}
                              </span>
                              <span className="text-[9px] uppercase tracking-[0.14em] text-[#cbb06a]">
                                {eq.weaponClass ?? eq.slot}
                              </span>
                            </div>
                            <p className="text-[10px] text-[#a79c84] mt-0.5 uppercase tracking-[0.14em]">
                              {eq.rarity} · {eq.passiveName ?? 'Artifact'}
                            </p>
                            <p className="text-[11px] text-[#d6cebc] mt-1.5 leading-snug">
                              {eq.passiveText}
                            </p>
                          </>
                        ) : (
                          <div className="flex items-center gap-2 text-[#776e5e] py-4 justify-center">
                            <Lock className="w-3.5 h-3.5" />
                            <span className="text-[11px] uppercase tracking-[0.18em]">
                              Unfound Gear
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                {section === 'resonances' &&
                  RESONANCE_DEFINITIONS.map((res) => {
                    const seen = meta.codex.resonances.includes(res.id);
                    return (
                      <div
                        key={res.id}
                        className={`border p-3 ${
                          seen
                            ? 'border-[#cbb06a]/35 bg-[#171310]'
                            : 'border-[#cbb06a]/14 bg-[#0c0a09]/80 opacity-65'
                        }`}
                      >
                        {seen ? (
                          <>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-serif-title text-[14px] text-[#f4ebd7]">
                                {res.name}
                              </span>
                              <span className="text-[10px] text-[#cbb06a]">{res.chineseTitle}</span>
                            </div>
                            <p className="text-[11px] text-[#d6cebc] mt-1.5 leading-snug">
                              {res.description}
                            </p>
                          </>
                        ) : (
                          <div className="flex items-center gap-2 text-[#776e5e] py-4 justify-center">
                            <Lock className="w-3.5 h-3.5" />
                            <span className="text-[11px] uppercase tracking-[0.18em]">
                              Untriggered Resonance
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                {section === 'statuses' &&
                  ALL_STATUS_IDS.map((sid) => {
                    const st = STATUS_EFFECT_META[sid];
                    const seen = meta.codex.statuses.includes(sid);
                    return (
                      <div
                        key={sid}
                        className={`border p-3 ${
                          seen
                            ? 'border-[#cbb06a]/35 bg-[#171310]'
                            : 'border-[#cbb06a]/14 bg-[#0c0a09]/80 opacity-65'
                        }`}
                      >
                        {seen ? (
                          <>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-serif-title text-[14px] text-[#f4ebd7]">
                                {st.name}
                              </span>
                              <span className="text-[10px] text-[#cbb06a]">{st.wuxiaName}</span>
                            </div>
                            <p className="text-[11px] text-[#d6cebc] mt-1.5 leading-snug">
                              {st.shortDesc}
                            </p>
                          </>
                        ) : (
                          <div className="flex items-center gap-2 text-[#776e5e] py-4 justify-center">
                            <Lock className="w-3.5 h-3.5" />
                            <span className="text-[11px] uppercase tracking-[0.18em]">
                              Unseen Status
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : meta.history.length === 0 ? (
            <div className="py-16 text-center text-[#998e7a]">
              <p className="font-serif-title text-[16px] text-[#cbb06a]/85">
                No Completed Expeditions Yet
              </p>
              <p className="text-[12px] mt-1">
                Complete or fall in a run to record your Jianghu chronicle here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {meta.history.map((run) => (
                <div
                  key={run.id}
                  className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-3 ${
                    run.outcome === 'victory'
                      ? 'border-[#76ab9d]/45 bg-[#121a17]/90'
                      : 'border-[#c94954]/38 bg-[#181010]/90'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {run.outcome === 'victory' ? (
                      <Trophy className="w-4 h-4 text-[#76ab9d] shrink-0" />
                    ) : (
                      <Skull className="w-4 h-4 text-[#e07c86] shrink-0" />
                    )}
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-serif-title text-[14px] text-[#f5ecd7]">
                          {run.outcome === 'victory' ? 'Sect Cleared' : 'Fallen in the Ruins'}
                        </span>
                        <span className="text-[10px] uppercase tracking-[0.16em] text-[#cbb06a]">
                          A{run.ascension} · Seed {run.seed}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#9e9480] mt-0.5">
                        {run.ferry && <span className="block text-[#e4c885]">{run.ferry==='freed'?'Ferry freed':'Envoy seized'} · {run.bell==='broken'?'Bell shattered':run.bell==='entrusted'?'Bell entrusted':'Bell unheard'}{run.register && (run.register==='public'?' · Names published':' · Names erased')}</span>}
                        {rankName(run.cultivationRank)} · Weapon:{' '}
                        {run.weaponId ? EQUIPMENT[run.weaponId]?.name ?? run.weaponId : 'Bare Hands'}
                        {' · '}
                        {new Date(run.timestamp).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] tabular-nums text-[#dfd5c0]">
                    <span>Battles {run.encountersCleared}</span>
                    <span>Foes {run.enemiesDefeated}</span>
                    <span>Chain {run.bestParryChain}</span>
                    <span>Relics {run.relicCount}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
