import { waterForms } from '../game/chapters';
import { paths, pathRank, linkRule, threefoldRule } from '../game/paths';
import React, { useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import {
  ALL_MARTIAL_ARTS,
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
import { canUnlockMeridian, getCultivationRankDef, hasMeridian } from '../game/rogueliteEngine';
import type { EquipmentId, MartialArtId, MeridianBranch, MeridianNodeId, PlayerState } from '../game/types';
import { Folio, ItemStamp } from './Folio';
import { ScrollArt } from './ScrollArt';

interface MartialArtsModalProps {
  player: PlayerState;
  canEditLoadout: boolean;
  initialTab?: 'arts' | 'meridians' | 'equipment' | 'relics';
  onToggleEquip: (artId: MartialArtId, replace?: MartialArtId) => void;
  onUnlockMeridian: (nodeId: MeridianNodeId) => void;
  onEquipGear: (eqId: EquipmentId) => void;
  onClose: () => void;
}

const BRANCH_META: Record<MeridianBranch, { label: string; chinese: string; desc: string }> = {
  arm: {
    label: 'Arm Meridian',
    chinese: '手經',
    desc: 'Counter, Guard Shield & Execution power',
  },
  leg: {
    label: 'Leg Meridian',
    chinese: '足經',
    desc: 'Momentum, Speed & Parry window',
  },
  heart: {
    label: 'Heart Meridian',
    chinese: '心經',
    desc: 'Opening Sword Intent, survival shield & cleanse',
  },
  dantian: {
    label: 'Dantian Core',
    chinese: '任脈',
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
  const [tab, setTab] = useState<'arts' | 'meridians' | 'equipment' | 'relics' | 'resonance'>(initialTab);
  const [swapping, setSwapping] = useState<MartialArtId>();
  const rank = getCultivationRankDef(player);
  const basicEvo = BASIC_EVOLUTIONS[player.basicEvolution];
  const xpPct = Math.max(
    0,
    Math.min(100, (player.cultivationXp / Math.max(1, player.cultivationXpNext)) * 100),
  );
  const ownedGear = player.ownedEquipment ?? [];

  const arts = player.equippedMartialArts;
  const points = player.meridianPoints;
  const tabs = {
    arts: 'Arts',
    resonance: 'Resonances',
    meridians: 'Meridians',
    equipment: 'Equipment',
    relics: 'Relics',
  };
  const stats = {
    HP: player.hp + '/' + player.maxHp,
    'Max Qi': player.maxQi,
    ATK: player.atk,
    DEF: player.def,
    SPD: player.spd,
    Crit: player.critChance + '%',
  };
  const artList = [...OBTAINABLE_MARTIAL_ART_IDS].sort((a, b) => {
    const order = (id: MartialArtId) =>
      arts.includes(id) ? arts.indexOf(id) : player.acquiredMartialArts.includes(id) ? 4 : 5;
    return order(a) - order(b);
  });
  const relicList = [...RELIC_IDS].sort(
    (a, b) => Number(player.relics.includes(b)) - Number(player.relics.includes(a)),
  );
  return (
    <Folio
      type="profile"
      onClose={onClose}
      side={
        <>
          <small>Martial Profile</small>
          <h1>{player.name}</h1>
          <div className="rank-name">
            {rank.name}
            <span>
              {player.cultivationXp} / {player.cultivationXpNext} XP
            </span>
          </div>
          <div className="folio-xp">
            <i style={{ width: xpPct + '%' }} />
          </div>
          <dl>
            {Object.entries(stats).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="folio-build">
            {arts.length}/4 Arts　·　{points} Meridian {points === 1 ? 'Point' : 'Points'}
          </p>
          {!canEditLoadout && <p>Change gear and arts on the map.</p>}
        </>
      }
      tools={
        <>
          <nav aria-label="Profile sections">
            {(Object.keys(tabs) as (keyof typeof tabs)[]).map((id) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => {
                  setSwapping(undefined);
                  setTab(id);
                }}
              >
                {tabs[id]}
                {id === 'meridians' && points > 0 && <b> +{points}</b>}
              </button>
            ))}
          </nav>
          <button aria-label="Close" title="Close (Esc)" className="folio-close" onClick={onClose}>
            <X />
          </button>
        </>
      }
    >
      <div key={tab} className="folio-pages">
        {tab === 'arts' && (
          <>
            <article className="folio-entry primary-art">
              <ScrollArt id="basic_slash" />
              <div>
                <small>
                  Always equipped · {DAMAGE_TYPE_META[basicEvo.damageType].label} · +1 AP / +1 Qi
                </small>
                <h3>
                  {basicEvo.name}
                  {player.upgradedMartialArts.includes('basic_slash') ? ' +' : ''}{' '}
                  <em>{basicEvo.chineseTitle}</em>
                </h3>
                <p>{basicEvo.description}</p>
              </div>
            </article>
            <div className="folio-note">
              <b>Art Link</b> {linkRule}
              <p>
                <b>Threefold</b> {threefoldRule}
              </p>
            </div>
            <h2>
              Martial Arts{' '}
              <span>
                {player.acquiredMartialArts.length} / {artList.length} learned
              </span>
            </h2>
            {artList.map((id) => {
              const art = OBTAINABLE_MARTIAL_ARTS[id],
                owned = player.acquiredMartialArts.includes(id),
                equipped = arts.includes(id),
                full = !equipped && arts.length >= 4;
              return (
                <React.Fragment key={id}>
                  <article className="folio-entry art-line" data-owned={owned}>
                    <ScrollArt id={id} />
                    <div>
                      <small>
                        {DAMAGE_TYPE_META[art.damageType].label} · {art.apCost} AP{' '}
                        {art.qiCost ? ' · ' + art.qiCost + ' Qi' : ''} · {art.strategicRole}
                      </small>
                      <h3>
                        {art.name}
                        {player.upgradedMartialArts.includes(id) ? ' +' : ''}
                      </h3>
                      <p>
                        {id === 'flowing_water' && player.waterStyle
                          ? waterForms.find((f) => f.waterStyle === player.waterStyle)?.description
                          : art.description}
                      </p>
                    </div>
                    {owned ? (
                      <button
                        className="seal-btn"
                        disabled={!canEditLoadout}
                        aria-pressed={equipped}
                        title={
                          equipped
                            ? 'Unequip ' + art.name
                            : full
                              ? 'Choose a slot for ' + art.name
                              : 'Equip ' + art.name
                        }
                        onClick={() => {
                          if (full) setSwapping(swapping === id ? undefined : id);
                          else {
                            setSwapping(undefined);
                            onToggleEquip(id);
                          }
                        }}
                      >
                        {equipped ? 'Equipped' : full ? (swapping === id ? 'Cancel' : 'Swap') : 'Equip'}
                      </button>
                    ) : (
                      <small className="locked">
                        <Lock />
                        Unlearned
                      </small>
                    )}
                  </article>
                  {swapping === id && full && canEditLoadout && (
                    <div
                      className="swap-owned"
                      role="group"
                      aria-label={'Choose a slot for ' + art.name}
                      ref={(el) => {
                        el?.scrollIntoView({ block: 'nearest' });
                      }}
                    >
                      <small>Replace one active technique with {art.name}</small>
                      {arts.map((old, i) => (
                        <button
                          key={old}
                          className="seal-btn"
                          onClick={() => {
                            onToggleEquip(id, old);
                            setSwapping(undefined);
                          }}
                        >
                          {i + 1} · {ALL_MARTIAL_ARTS[old].name}
                        </button>
                      ))}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </>
        )}
        {tab === 'resonance' && (
          <>
            <h2>Cultivation paths</h2>
            {!player.paths.length && <p>Choose your first path at a breakthrough.</p>}
            {Array.from(new Set(player.paths)).map((id) => {
              const level = pathRank(player, id),
                path = paths[id];
              return (
                <article key={id} className="folio-entry">
                  <span className="item-stamp">{path.seal}</span>
                  <div>
                    <h3>
                      {path.name} ×{level}
                    </h3>
                    <p>{path.effect(level)}</p>
                  </div>
                </article>
              );
            })}
            <h2>Resonance recipes</h2>
            {RESONANCE_DEFINITIONS.map((r) => (
              <article key={r.id} className="folio-entry">
                <div>
                  <h3>
                    {r.name} <em>{r.chineseTitle}</em>
                  </h3>
                  <p>{r.description}</p>
                </div>
              </article>
            ))}
          </>
        )}
        {tab === 'meridians' && (
          <>
            <h2>
              {points} unspent {points === 1 ? 'point' : 'points'}{' '}
              <span>
                {player.unlockedMeridians.length} / {MERIDIAN_NODE_IDS.length} open
              </span>
            </h2>
            <p>Earn points through breakthroughs and meditation. Meridians reset each run.</p>
            {(Object.keys(BRANCH_META) as MeridianBranch[]).map((branch) => {
              const meta = BRANCH_META[branch];
              return (
                <section key={branch} className="meridian-branch">
                  <h2>
                    {meta.label} <em>{meta.chinese}</em>
                    <span>{meta.desc}</span>
                  </h2>
                  {MERIDIAN_NODE_IDS.map((id) => MERIDIAN_NODES[id])
                    .filter((n) => n.branch === branch)
                    .sort((a, b) => a.tier - b.tier)
                    .map((n) => {
                      const open = hasMeridian(player, n.id),
                        available = canUnlockMeridian(player, n.id);
                      const prerequisite =
                        n.requires && !hasMeridian(player, n.requires)
                          ? MERIDIAN_NODES[n.requires].name
                          : null;
                      return (
                        <article key={n.id} className="folio-entry" data-open={open}>
                          <span className="tier">{open ? <Check size={18} /> : n.tier}</span>
                          <div>
                            <h3>{n.name}</h3>
                            <p>{n.effectText}</p>
                            {prerequisite && <small>Requires {prerequisite}</small>}
                          </div>
                          {open ? (
                            <small>Open</small>
                          ) : available ? (
                            <button className="seal-btn" onClick={() => onUnlockMeridian(n.id)}>
                              Unlock ({n.cost})
                            </button>
                          ) : (
                            <small className="locked">
                              <Lock />
                              {n.cost} MP
                            </small>
                          )}
                        </article>
                      );
                    })}
                </section>
              );
            })}
          </>
        )}
        {tab === 'equipment' && (
          <>
            <h2>Equipped</h2>
            <div className="gear-set">
              {(['weapon', 'armor', 'accessory'] as const).map((slot) => {
                const id = player.equippedGear?.[slot],
                  eq = id ? EQUIPMENT[id] : null;
                return (
                  <div key={slot}>
                    <small>{slot}</small>
                    <h3>{eq?.name ?? 'Empty'}</h3>
                  </div>
                );
              })}
            </div>
            <h2>
              Armaments <span>{ownedGear.length} owned</span>
            </h2>
            {ownedGear.map((id) => {
              const eq = EQUIPMENT[id];
              if (!eq) return null;
              const equipped = player.equippedGear?.[eq.slot] === id;
              return (
                <article key={id} className="folio-entry">
                  <ItemStamp kind={eq.slot} />
                  <div>
                    <small>
                      {eq.weaponClass ?? eq.slot} · {eq.rarity} · {eq.passiveName ?? 'Crafted'}
                    </small>
                    <h3>{eq.name}</h3>
                    <p>{eq.passiveText}</p>
                  </div>
                  <button
                    className="seal-btn"
                    disabled={equipped || !canEditLoadout}
                    onClick={() => onEquipGear(id)}
                  >
                    {equipped ? 'Equipped' : canEditLoadout ? 'Equip' : 'Swap on map'}
                  </button>
                </article>
              );
            })}
          </>
        )}
        {tab === 'relics' && (
          <>
            <h2>
              Passive scriptures <span>{player.passives.length} learned</span>
            </h2>
            {!player.passives.length && <p>No passive scriptures learned yet.</p>}
            {player.passives.map((id) => (
              <article key={id} className="folio-entry">
                <ItemStamp kind="passive" />
                <div>
                  <h3>{PASSIVES[id].name}</h3>
                  <p>{PASSIVES[id].description}</p>
                </div>
              </article>
            ))}
            <h2>
              Relics{' '}
              <span>
                {player.relics.length} / {relicList.length} collected
              </span>
            </h2>
            {relicList.map((id) => {
              const r = RELICS[id],
                owned = player.relics.includes(id);
              return (
                <article key={id} className="folio-entry" data-owned={owned}>
                  <ItemStamp kind="relic" />
                  <div>
                    <small>{r.rarity === 'cursed' ? 'Cursed' : r.triggerTag}</small>
                    <h3>{r.name}</h3>
                    <p>{r.description}</p>
                    {r.drawbackText && <p className="warning">{r.drawbackText}</p>}
                  </div>
                  {owned ? (
                    <small>Owned</small>
                  ) : (
                    <small className="locked">
                      <Lock />
                      Missing
                    </small>
                  )}
                </article>
              );
            })}
          </>
        )}
      </div>
    </Folio>
  );
};
