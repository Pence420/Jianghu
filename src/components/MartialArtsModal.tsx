import {waterForms} from '../game/chapters';
import { paths, pathRank, linkRule } from '../game/paths';
import React, { useState } from 'react';
import { Check, GitBranch, Lock, Shield, Sparkles, Swords, X } from 'lucide-react';
import {
  BASIC_EVOLUTIONS,
  DAMAGE_TYPE_META,
  EQUIPMENT,
  MERIDIAN_NODE_IDS,
  MERIDIAN_NODES,
  OBTAINABLE_MARTIAL_ARTS,
  OBTAINABLE_MARTIAL_ART_IDS,
  PASSIVES,
  RELICS,
  RELIC_IDS,
  RESONANCE_DEFINITIONS,
} from '../game/data';
import {
  canUnlockMeridian,
  getCultivationRankDef,
  hasMeridian,
} from '../game/rogueliteEngine';
import type {
  EquipmentId,
  MartialArtId,
  MeridianBranch,
  MeridianNodeId,
  PlayerState,
} from '../game/types';
import { CornerOrnaments, HairlineDivider } from './ClairFrame';

interface MartialArtsModalProps {
  player: PlayerState;
  canEditLoadout: boolean;
  initialTab?: 'arts' | 'meridians' | 'equipment' | 'relics';
  onToggleEquip: (artId: MartialArtId) => void;
  onUnlockMeridian: (nodeId: MeridianNodeId) => void;
  onEquipGear: (eqId: EquipmentId) => void;
  onClose: () => void;
}

const BRANCH_META: Record<MeridianBranch, { label: string; chinese: string; hex: string; desc: string }> = {
  arm: {
    label: 'Arm Meridian',
    chinese: '手經',
    hex: '#d9793b',
    desc: 'Counter, Guard Shield & Execution power',
  },
  leg: {
    label: 'Leg Meridian',
    chinese: '足經',
    hex: '#82bec9',
    desc: 'Momentum, Speed & Parry window',
  },
  heart: {
    label: 'Heart Meridian',
    chinese: '心經',
    hex: '#c94954',
    desc: 'Opening Sword Intent, survival shield & cleanse',
  },
  dantian: {
    label: 'Dantian Core',
    chinese: '任脈',
    hex: '#76ab9d',
    desc: 'Starting Qi, Max Qi & Momentum surge',
  },
};

export const MartialArtsModal: React.FC<MartialArtsModalProps> = ({
  player,
  canEditLoadout,
  initialTab = 'arts',
  onToggleEquip,
  onUnlockMeridian,
  onEquipGear,
  onClose,
}) => {
  const [tab, setTab] = useState<'arts' | 'meridians' | 'equipment' | 'relics'>(initialTab);
  const rank = getCultivationRankDef(player);
  const basicEvo = BASIC_EVOLUTIONS[player.basicEvolution];
  const xpPct = Math.max(0, Math.min(100, (player.cultivationXp / Math.max(1, player.cultivationXpNext)) * 100));
  const ownedGear = player.ownedEquipment ?? [];

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#06080b]/90">
      <div className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto sumi-scroll border border-[#cbb06a]/50 bg-[#0b0e13] p-6 sm:p-8">
        <CornerOrnaments tone="brass" size={14} />

        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.18em]" style={{ color: rank.accentHex }}>
              {player.name} · {rank.name} ({player.cultivationXp}/{player.cultivationXpNext} XP)
            </p>
            <h2 className="font-display text-3xl font-bold text-[#f2ece1]">
              Martial Profile &amp; Meridians
            </h2>
            <p className="mt-1 text-xs text-[#9c9487]">
              Active Arts: {player.equippedMartialArts.length}/4 · Meridian Points:{' '}
              <span className="text-[#76ab9d] font-semibold tabular-nums">{player.meridianPoints ?? 0}</span>
              {' · '}
              {canEditLoadout ? 'Loadout swaps enabled.' : 'Art/gear swaps available on the map.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="border border-white/20 p-2 text-[#b8b0a3] hover:text-[#f2ece1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cultivation Progress */}
        <div className="mt-3 h-1.5 w-full bg-[#171c24]">
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${xpPct}%`, backgroundColor: rank.accentHex }}
          />
        </div>

        <section className="path-record">
          <p><b>Art Link</b> {linkRule}</p>
          {Array.from(new Set(player.paths)).map(id=>{
            const level=pathRank(player,id);
            return <p key={id}><b style={{color:paths[id].color}}>{paths[id].name} ×{level}</b> {paths[id].effect(level)}</p>;
          })}
        </section>
        {/* Tab Bar */}
        <div className="mt-4 flex flex-wrap gap-2 border-b border-[#cbb06a]/25 pb-2">
          <button
            type="button"
            onClick={() => setTab('arts')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs uppercase tracking-[0.16em] border cursor-pointer transition-colors ${
              tab === 'arts'
                ? 'border-[#cbb06a] bg-[#cbb06a]/18 text-[#f7eedc]'
                : 'border-white/15 text-[#9e9689] hover:text-[#f2ece1]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            Arts &amp; Resonances
          </button>
          <button
            type="button"
            onClick={() => setTab('meridians')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs uppercase tracking-[0.16em] border cursor-pointer transition-colors ${
              tab === 'meridians'
                ? 'border-[#76ab9d] bg-[#76ab9d]/18 text-[#d4f4ec]'
                : 'border-white/15 text-[#9e9689] hover:text-[#f2ece1]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Meridians
            {(player.meridianPoints ?? 0) > 0 && (
              <span className="ml-1 text-[#76ab9d] font-bold">({player.meridianPoints})</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('equipment')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs uppercase tracking-[0.16em] border cursor-pointer transition-colors ${
              tab === 'equipment'
                ? 'border-[#e5ca87] bg-[#e5ca87]/18 text-[#faf0d7]'
                : 'border-white/15 text-[#9e9689] hover:text-[#f2ece1]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Equipment ({ownedGear.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('relics')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs uppercase tracking-[0.16em] border cursor-pointer transition-colors ${
              tab === 'relics'
                ? 'border-[#82bec9] bg-[#82bec9]/18 text-[#dcf4fa]'
                : 'border-white/15 text-[#9e9689] hover:text-[#f2ece1]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Relics ({player.relics.length})
          </button>
        </div>

        <HairlineDivider tone="brass" className="my-4" />

        {tab === 'arts' && (
          <>
            {/* Basic Slash Evolution */}
            <div className="mb-5 border border-[#cbb06a]/30 bg-[#11151d] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-display text-lg font-bold" style={{ color: basicEvo.accentHex }}>
                    {basicEvo.name}
                    {player.upgradedMartialArts.includes('basic_slash') ? ' +' : ''}
                  </span>
                  <span className="ml-2 text-xs text-[#9e9689]">{basicEvo.chineseTitle}</span>
                </div>
                <span className="text-xs font-mono-tabular text-[#cbb06a]">
                  {DAMAGE_TYPE_META[basicEvo.damageType].label} · Always Equipped · +1 AP / +1 Qi
                </span>
              </div>
              <p className="mt-1 text-xs text-[#aba395]">{basicEvo.description}</p>
            </div>

            {/* Martial Arts Scriptures */}
            <h3 className="text-xs font-semibold tracking-wider text-[#cbb06a] mb-3">
              Martial Arts Scriptures ({player.acquiredMartialArts.length}/{OBTAINABLE_MARTIAL_ART_IDS.length} Acquired)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
              {OBTAINABLE_MARTIAL_ART_IDS.map((id) => {
                const art = OBTAINABLE_MARTIAL_ARTS[id];
                const owned = player.acquiredMartialArts.includes(id);
                const equipped = player.equippedMartialArts.includes(id);
                const upgraded = player.upgradedMartialArts.includes(id);

                return (
                  <div
                    key={id}
                    className={`border p-3.5 transition-colors ${
                      owned
                        ? equipped
                          ? 'border-[#cbb06a] bg-[#171510]'
                          : 'border-white/15 bg-[#11151c]'
                        : 'border-white/10 bg-[#0d1016] opacity-45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-base font-bold" style={{ color: art.accentHex }}>
                          {art.name}
                          {upgraded ? ' +' : ''}
                        </div>
                        <div className="text-[11px] text-[#9e9689]">
                          {DAMAGE_TYPE_META[art.damageType].label} · {art.apCost} AP
                          {art.qiCost ? ` · ${art.qiCost} Qi` : ''} · {art.strategicRole}
                        </div>
                      </div>
                      {owned ? (
                        <button
                          type="button"
                          disabled={!canEditLoadout || (!equipped && player.equippedMartialArts.length >= 4)}
                          onClick={() => onToggleEquip(id)}
                          className={`border px-3 py-1 text-xs font-semibold transition-colors ${
                            equipped
                              ? 'border-[#cbb06a] bg-[#cbb06a] text-[#090c10]'
                              : 'border-[#cbb06a]/50 text-[#e5ca87] hover:border-[#cbb06a]'
                          } ${!canEditLoadout ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {equipped ? 'Equipped' : 'Equip'}
                        </button>
                      ) : (
                        <span className="text-xs text-[#7d766b]">Unlearned</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-[#b5ada0] leading-relaxed">{id==='flowing_water'&&player.waterStyle?waterForms.find(f=>f.waterStyle===player.waterStyle)?.description:art.description}</p>
                  </div>
                );
              })}
            </div>

            {/* Resonance Registry */}
            <h3 className="text-xs font-semibold tracking-wider text-[#f5a962] mb-2.5">
              Martial Arts Resonance Recipes
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {RESONANCE_DEFINITIONS.map((res) => (
                <div key={res.id} className="border border-white/10 bg-[#101319] p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-display text-sm font-bold" style={{ color: res.accentHex }}>
                      {res.name}
                    </span>
                    <span className="text-[#8f877b]">{res.chineseTitle}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#aba395]">{res.description}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'meridians' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 border border-[#76ab9d]/35 bg-[#101917] px-4 py-2.5">
              <div>
                <p className="text-xs text-[#d4f2ea]">
                  Unspent Meridian Points:{' '}
                  <strong className="text-[#e5ca87] font-mono-tabular text-sm">
                    {player.meridianPoints ?? 0}
                  </strong>
                </p>
                <p className="text-[11px] text-[#94b0a8]">
                  Earn points from Cultivation Breakthroughs and Meditation nodes. All Meridians reset after each run.
                </p>
              </div>
              <div className="text-xs text-[#a59d90] tabular-nums">
                Unlocked: {(player.unlockedMeridians ?? []).length}/{MERIDIAN_NODE_IDS.length}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['arm', 'leg', 'heart', 'dantian'] as MeridianBranch[]).map((branch) => {
                const meta = BRANCH_META[branch];
                const nodes = MERIDIAN_NODE_IDS.map((id) => MERIDIAN_NODES[id])
                  .filter((n) => n.branch === branch)
                  .sort((a, b) => a.tier - b.tier);

                return (
                  <div key={branch} className="border border-white/12 bg-[#101318] p-4 space-y-2.5">
                    <div className="flex items-baseline justify-between border-b border-white/10 pb-2">
                      <div>
                        <span className="font-display text-lg font-bold" style={{ color: meta.hex }}>
                          {meta.label}
                        </span>
                        <span className="ml-2 text-xs text-[#9e9689]">{meta.chinese}</span>
                      </div>
                      <span className="text-[10px] text-[#9e9689]">{meta.desc}</span>
                    </div>

                    {nodes.map((node) => {
                      const unlocked = hasMeridian(player, node.id);
                      const canUnlock = canUnlockMeridian(player, node.id);
                      return (
                        <div
                          key={node.id}
                          className={`border p-3 transition-colors ${
                            unlocked
                              ? 'border-[#76ab9d]/70 bg-[#13211e]'
                              : canUnlock
                              ? 'border-[#e5ca87]/60 bg-[#1a1610]'
                              : 'border-white/10 bg-[#0d1015] opacity-70'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-[#9e9689] uppercase">T{node.tier}</span>
                                <span className="font-display text-sm font-bold text-[#f2ece1]">
                                  {node.name}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#b9b1a3] mt-1 leading-snug">
                                {node.effectText}
                              </p>
                            </div>

                            {unlocked ? (
                              <span className="flex items-center gap-1 text-[10px] text-[#76ab9d] uppercase tracking-[0.12em] shrink-0">
                                <Check className="w-3.5 h-3.5" /> Open
                              </span>
                            ) : canUnlock ? (
                              <button
                                type="button"
                                onClick={() => onUnlockMeridian(node.id)}
                                className="border border-[#e5ca87] bg-[#cbb06a] hover:bg-[#e5ca87] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#0c0a08] shrink-0 cursor-pointer"
                              >
                                Unlock ({node.cost})
                              </button>
                            ) : (
                              <span className="flex items-center gap-1 text-[10px] text-[#7c7569] shrink-0">
                                <Lock className="w-3 h-3" /> {node.cost} MP
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'equipment' && (
          <div className="space-y-5">
            {/* Active Loadout Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['weapon', 'armor', 'accessory'] as const).map((slot) => {
                const gid = player.equippedGear?.[slot];
                const eq = gid ? EQUIPMENT[gid] : null;
                return (
                  <div key={slot} className="border border-[#cbb06a]/45 bg-[#16130f] p-3.5">
                    <div className="text-[10px] uppercase tracking-[0.2em] text-[#cbb06a]">
                      {slot} {eq?.weaponClass ? `· ${eq.weaponClass.toUpperCase()}` : ''}
                    </div>
                    {eq ? (
                      <>
                        <div className="font-display text-lg font-bold mt-0.5" style={{ color: eq.accentHex }}>
                          {eq.name}
                        </div>
                        <p className="text-[11px] text-[#c2bab0] mt-1">{eq.passiveText}</p>
                      </>
                    ) : (
                      <div className="text-xs text-[#7d766b] mt-2">Empty Slot</div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Inventory */}
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-[#e5ca87] mb-2.5">
                Owned Armaments &amp; Relics (Jian · Dao · Qiang)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {ownedGear.map((eqId) => {
                  const eq = EQUIPMENT[eqId];
                  if (!eq) return null;
                  const equipped = player.equippedGear?.[eq.slot] === eqId;
                  return (
                    <div
                      key={eqId}
                      className={`flex flex-col justify-between border p-3.5 ${
                        equipped
                          ? 'border-[#e5ca87] bg-[#1a1610]'
                          : eq.rarity === 'cursed'
                          ? 'border-[#c94954]/50 bg-[#181012]'
                          : 'border-white/15 bg-[#11151c]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-display text-base font-bold" style={{ color: eq.accentHex }}>
                            {eq.name}
                          </span>
                          <span className="text-[10px] uppercase tracking-[0.14em] text-[#9e9689]">
                            {eq.weaponClass ? eq.weaponClass : eq.slot}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#a79c84] uppercase tracking-[0.14em] mt-0.5">
                          {eq.rarity} · {eq.passiveName ?? 'Crafted'}
                        </div>
                        <p className="text-[11px] text-[#b8b0a3] mt-1.5 leading-snug">
                          {eq.passiveText}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={equipped || !canEditLoadout}
                        onClick={() => onEquipGear(eqId)}
                        className={`mt-3 w-full border py-1.5 text-xs font-semibold transition-colors ${
                          equipped
                            ? 'border-[#cbb06a]/40 bg-[#cbb06a]/20 text-[#e5ca87] cursor-default'
                            : canEditLoadout
                            ? 'border-[#cbb06a] bg-[#cbb06a] text-[#090c10] hover:bg-[#e5ca87] cursor-pointer'
                            : 'border-white/15 text-[#7d766b] cursor-not-allowed'
                        }`}
                      >
                        {equipped ? 'Equipped' : canEditLoadout ? 'Equip' : 'Swap on Map'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'relics' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold tracking-wider text-[#82bec9] mb-2">
                Relics ({player.relics.length}/{RELIC_IDS.length} Collected)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {RELIC_IDS.map((rid) => {
                  const r = RELICS[rid];
                  const owned = player.relics.includes(rid);
                  return (
                    <div
                      key={rid}
                      className={`border p-2.5 ${
                        owned
                          ? r.rarity === 'cursed'
                            ? 'border-[#c94954]/60 bg-[#1a1012]'
                            : 'border-[#82bec9]/50 bg-[#10181d]'
                          : 'border-white/10 bg-[#0d1015] opacity-45'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold" style={{ color: r.accentHex }}>
                          {r.name}
                        </span>
                        <span
                          className={`text-[10px] ${
                            r.rarity === 'cursed' ? 'text-[#f09ba2]' : 'text-[#9e9689]'
                          }`}
                        >
                          {r.rarity === 'cursed' ? 'Cursed' : r.triggerTag}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#a8a092]">{r.description}</p>
                      {r.drawbackText && (
                        <p className="mt-1 pt-1 border-t border-[#c94954]/25 text-[10px] text-[#f09ba2]">
                          Drawback: {r.drawbackText}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-[#76ab9d] mb-2">
                Passive Scriptures ({player.passives.length})
              </h3>
              {player.passives.length === 0 ? (
                <p className="text-xs text-[#8d8579]">No passive scriptures learned yet.</p>
              ) : (
                <div className="space-y-2">
                  {player.passives.map((pid) => {
                    const p = PASSIVES[pid];
                    return (
                      <div key={pid} className="border border-white/15 bg-[#10141b] p-3">
                        <div className="text-xs font-semibold text-[#76ab9d]">{p.name}</div>
                        <p className="mt-1 text-[11px] text-[#a8a092]">{p.description}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

