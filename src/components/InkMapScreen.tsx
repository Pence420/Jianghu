import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Coins,
  Crown,
  Flame,
  Gem,
  Heart,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Store,
  Sword,
  Swords,
} from 'lucide-react';
import { ALL_MARTIAL_ARTS, BASIC_EVOLUTIONS, ENEMY_TEMPLATES, EQUIPMENT, RELICS } from '../game/data';
import { getArenaBiomeForLayer, getCultivationRankDef, getReachableNodeIds } from '../game/rogueliteEngine';
import { offersScroll } from '../game/chapters';
import type { AppSettings, MapNodeType, PlayerState, RunMapNode, RunMapState } from '../game/types';
import { FighterPortrait } from './FighterPortrait';
import { TravelTools } from './TravelTools';
import './trail.css';

interface InkMapScreenProps {
  player: PlayerState;
  map: RunMapState;
  ascensionLevel: number;
  settings: AppSettings;
  onSelectNode: (node: RunMapNode) => void;
  onOpenMartialArts: () => void;
  onSaveAndExit: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

function trailHint(map: RunMapState) {
  if (map.chapter === 5) {
    if (map.completedNodeIds.length < 5) return map.ferry==='freed' ? 'Ferry families · Start with 10 shield.' : 'The imperial cache is open.';
    return (map.thread==='cut'?'Three voices':'Five voices')+(map.register==='public'?' · Parry the final roll call.':' · Dodge each voice.');
  }
  if (map.chapter === 4) {
    if (map.thread) return (map.thread === 'cut' ? 'Two voices' : 'Four voices') +
      (map.register === 'public' ? ' · Parry to interrupt.' : ' · Dodge every voice.');
    return map.bell === 'broken' ? 'Echoes lose one hit. Watch for new weaknesses.' : 'Min grants 2 Qi. Beware the third echo.';
  }
  if (map.chapter === 3) {
    if (map.register === 'public') return 'Parry the first stroke to break Yan’s seal.';
    if (map.register === 'erased') return 'The nameless grant 24 shield against Yan.';
    return map.bell === 'broken'
      ? 'Bell fragments · Start with 8 shield.'
      : 'Min’s voice · Start with 1 Qi.';
  }
  if (map.chapter === 2)
    return map.ferry === 'freed'
      ? 'The ferryman’s family offers sanctuary.'
      : 'The envoy’s seal opens the archives.';
  if (map.totalLayers === 9) return 'Cross Tidefall Harbor or climb to the Silver Moon Sanctum.';
  if (map.chapter === 1) return 'Defeat the Sovereign, then the master of Silver Moon.';
  return 'Choose a connected node.';
}

const signs = {
  combat: [Swords, 'Skirmish'],
  elite: [Skull, 'Elite duel'],
  event: [Sparkles, 'Mystery'],
  merchant: [Store, 'Merchant'],
  meditation: [Flame, 'Meditation'],
  treasure: [Gem, 'Treasure'],
  boss: [Crown, 'Chapter boss'],
} as const;
const titles = ['Mountain Sect Trail', 'Tidefall Harbor', 'The Hollow Bell', 'The Vermilion Court', 'The Drowned Register','Heaven Has Teeth'];
function description(node: RunMapNode) {
  const foes = node.encounterEnemyIds?.map((id) => ENEMY_TEMPLATES[id].name).join(' & ');
  if (foes) return foes;
  switch (node.type) {
    case 'treasure':
      return 'Open the cache and collect its contents.';
    case 'meditation':
      return 'Rest or cultivate a technique.';
    case 'merchant':
      return 'Trade gold for supplies and equipment.';
    case 'event':
      return 'A chance encounter awaits.';
    default:
      return signs[node.type][1];
  }
}

// Lay out the same graph on the open part of the painted scroll. Keep the
// saved coordinates intact for old runs and align the paths and seals exactly.
function point(node: RunMapNode) {
  return { x: (node.xPct - 50) * 10.65 + 500, y: node.yPct * 5 };
}
function Seal({ type, done }: { type: MapNodeType; done: boolean }) {
  const Mark = done ? Check : signs[type][0];
  return (
    <span className="trail-seal" aria-hidden="true">
      <svg viewBox="0 0 80 80" fill="none">
        <path fill="var(--wash)" d="M38 6C60 4 74 22 74 40S59 74 39 74C19 74 5 59 6 40S16 8 38 6Z" />
        <path
          stroke="var(--edge)"
          strokeWidth="2.3"
          d="M48 5C17 0 4 24 5 42C6 65 25 77 44 75C63 73 76 57 75 38C74 22 63 9 49 6"
        />
        <path
          fill="var(--edge)"
          d="M8 60Q-4 37 12 15L9 22Q18 7 39 3Q15 10 9 29L11 25Q3 40 8 60M35 78Q64 81 76 53L76 60L72 63L74 59Q62 79 35 78M57 6L71 15L67 15Z"
        />
        <circle cx="40" cy="40" r="31" stroke="var(--rim)" opacity=".75" />
      </svg>
      <Mark strokeWidth={1.85} />
    </span>
  );
}

export function InkMapScreen({
  player,
  map,
  ascensionLevel,
  settings,
  onSelectNode,
  onOpenMartialArts,
  onSaveAndExit,
  onUpdateSettings,
}: InkMapScreenProps) {
  const reachable = new Set(getReachableNodeIds(map));
  const [inspect, setInspect] = useState('');
  const [choice, setChoice] = useState('');
  const [expanded, setExpanded] = useState(false);
  const graph = useRef<HTMLDivElement>(null);
  const next = map.nodes.find((n) => reachable.has(n.id));
  const preview =
    map.nodes.find((n) => n.id === inspect) ??
    map.nodes.find((n) => n.id === choice && reachable.has(n.id)) ??
    next;
  const byId = new Map(map.nodes.map((n) => [n.id, n]));
  const weapon = player.equippedGear?.weapon;
  const chapter = map.chapter ?? 0;
  const region = getArenaBiomeForLayer(
    map.completedNodeIds.length,
    false,
    undefined,
    map.totalLayers,
    map.chapter,
  );
  const chosen = preview && reachable.has(preview.id);
  const skills = [
    BASIC_EVOLUTIONS[player.basicEvolution].name,
    ...player.equippedMartialArts.map((id) => ALL_MARTIAL_ARTS[id].name),
  ];
  useLayoutEffect(() => {
    const el = graph.current;
    if (el && next) el.scrollLeft = (el.scrollWidth * point(next).x) / 1000 - el.clientWidth * 0.35;
    setInspect('');
  }, [map.currentNodeId, chapter]);
  return (
    <main
      className="ink-trail"
      data-chapter={chapter}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setExpanded(false);
        if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
        const nodes = Array.from(graph.current!.querySelectorAll<HTMLButtonElement>('button:enabled'));
        if (!nodes.length) return;
        e.preventDefault();
        const i = nodes.indexOf(document.activeElement as HTMLButtonElement);
        nodes[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length].focus();
      }}
    >
      <header className="trail-head">
        <div className="trail-person">
          <FighterPortrait id="player" />
          <div>
            <strong>{player.name}</strong>
            <small>
              {getCultivationRankDef(player).name}
              {ascensionLevel > 0 ? ' · A' + ascensionLevel : ''}
            </small>
          </div>
        </div>
        <div className="trail-stats">
          <span title="Health">
            <Heart fill="currentColor" />
            {player.hp}
            <small>/{player.maxHp}</small>
          </span>
          <span title="Gold">
            <Coins />
            {player.gold}
          </span>
          <span title="Attack">
            <Sword />
            {player.atk}
          </span>
          <span title="Defense">
            <Shield />
            {player.def}
          </span>
        </div>
        <TravelTools
          settings={settings}
          update={onUpdateSettings}
          inspect={onOpenMartialArts}
          exit={onSaveAndExit}
          points={player.meridianPoints}
        />
      </header>
      <section className="trail-paper">
        <div className="trail-title">
          <div className="trail-kicker">
            {chapter ? 'Chapter ' + ['', 'I', 'II', 'III','IV','V'][chapter] : 'Expedition'} <i /> Depth{' '}
            {map.completedNodeIds.length} / {map.totalLayers}
          </div>
          <h1>
            {titles[chapter]}
            <span aria-hidden="true">{['山', '潮', '鐘', '朱', '淵','天'][chapter]}</span>
          </h1>
          <p>{trailHint(map)}</p>
        </div>
        <div className="trail-scroll" ref={graph} aria-label="Route map">
          <div className="trail-graph" style={{ minWidth: map.totalLayers * 98 }}>
            <svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
              {map.nodes.flatMap((n) =>
                n.nextIds.map((id) => {
                  const to = byId.get(id);
                  if (!to) return null;
                  const a = point(n),
                    b = point(to);
                  const active = n.id === map.currentNodeId && reachable.has(id);
                  const done = n.visited && to.visited;
                  const planned = preview?.id === n.id;
                  const bend = (a.x + b.x) / 2;
                  return (
                    <path
                      key={n.id + id}
                      vectorEffect="non-scaling-stroke"
                      className={done ? 'walked' : active ? 'open' : planned ? 'ahead' : ''}
                      d={`M${a.x},${a.y} C${bend},${a.y} ${bend},${b.y} ${b.x},${b.y}`}
                    />
                  );
                }),
              )}
            </svg>
            {map.nodes.map((node) => {
              const open = reachable.has(node.id);
              const current = map.currentNodeId === node.id;
              const { x, y } = point(node);
              return (
                <div
                  key={node.id}
                  className="trail-stop"
                  data-kind={node.type}
                  data-state={current ? 'current' : node.visited ? 'past' : open ? 'available' : 'future'}
                  data-preview={preview === node}
                  style={{ left: x / 10 + '%', top: y / 5 + '%' }}
                  onMouseEnter={() => {
                    setInspect(node.id);
                    if (open) setChoice(node.id);
                  }}
                  onMouseLeave={() => setInspect('')}
                >
                  <button
                    type="button"
                    disabled={!open}
                    aria-current={current ? 'step' : undefined}
                    aria-label={node.label + ' · ' + description(node)}
                    title={node.label + ' (Layer ' + (node.layer + 1) + ')'}
                    onFocus={() => {
                      setInspect('');
                      setChoice(node.id);
                    }}
                    onClick={() => open && onSelectNode(node)}
                  >
                    <Seal type={node.type} done={node.visited} />
                    {offersScroll(map, node) && !node.visited && (
                      <span className="trail-manual" title="Scroll choice">
                        <BookOpen size={14} />
                      </span>
                    )}
                    <span className="trail-label">{current ? 'You are here' : node.label}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        <div className="trail-key">
          <span>
            <i />
            Available
          </span>
          <span>
            <Check size={15} />
            Cleared
          </span>
          <span>
            <BookOpen size={16} />
            Scroll choice
          </span>
        </div>
      </section>
      <footer className="trail-foot">
        {preview && (
          <div className="destination" aria-live="polite">
            <Seal type={preview.type} done={preview.visited} />
            <div>
              <small>
                {chosen ? 'Next stop' : preview.visited ? 'Cleared' : 'Layer ' + (preview.layer + 1)} ·{' '}
                {preview.label}
                {offersScroll(map, preview) && !preview.visited ? ' · Scroll choice' : ''}
              </small>
              <strong>{description(preview)}</strong>
            </div>
            {chosen && (
              <button onClick={() => onSelectNode(preview)} aria-label={'Enter ' + preview.label}>
                Enter <ArrowRight size={18} />
              </button>
            )}
          </div>
        )}
        <button
          className="trail-pack"
          aria-label="Expedition details, equipped arts and relics"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <ScrollText />
          <span>
            {player.equippedMartialArts.length}/4 Arts　·　{player.relics.length} Relics
          </span>
          <ChevronDown size={16} />
        </button>
        <small className="trail-seed">Seed #{map.seed}</small>
        {expanded && (
          <aside className="trail-kit">
            <strong>{weapon ? EQUIPMENT[weapon].name : 'Unarmed'}</strong>
            <small>Region</small>
            {map.totalLayers === 9 && map.completedNodeIds.length === 8
              ? 'Silver Moon Sanctum / Tidefall Harbor'
              : region.name + ' · ' + region.chineseTitle}
            <small>Equipped arts</small>
            {skills.join(' · ')}
            <small>Relics</small>
            {player.relics.map((id) => RELICS[id].name).join(' · ') || 'None'}
          </aside>
        )}
      </footer>
    </main>
  );
}
