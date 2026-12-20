import {offersScroll} from '../game/chapters';
import React from 'react';
import {
  Swords,
  Skull,
  Sparkles,
  Store,
  Flame,
  Gem,
  Crown,
  BookOpen,
  Volume2,
  VolumeX,
  Save,
} from 'lucide-react';
import { ALL_MARTIAL_ARTS, BASIC_EVOLUTIONS, EQUIPMENT, RELICS } from '../game/data';
import { getArenaBiomeForLayer, getCultivationRankDef, getReachableNodeIds } from '../game/rogueliteEngine';
import type {
  AnimationSpeed,
  AppSettings,
  MapNodeType,
  PlayerState,
  RunMapNode,
  RunMapState,
} from '../game/types';
import { CharacterPortrait } from './CharacterPortrait';
import { CornerOrnaments } from './ClairFrame';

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

const NODE_STYLE: Record<
  MapNodeType,
  { color: string; bg: string; desc: string }
> = {
  combat: { color: '#d9cfc0', bg: '#161b22', desc: 'Encounter' },
  elite: { color: '#d9793b', bg: '#261710', desc: 'Elite Duel' },
  event: { color: '#82bec9', bg: '#102026', desc: 'Mystery' },
  merchant: { color: '#e5ca87', bg: '#231d11', desc: 'Merchant' },
  meditation: { color: '#76ab9d', bg: '#10221d', desc: 'Meditation' },
  treasure: { color: '#cbb06a', bg: '#241e12', desc: 'Treasure' },
  boss: { color: '#c94954', bg: '#281014', desc: 'Act Boss' },
};

function trailHint(map: RunMapState) {
  if (map.chapter === 3) {
    if (map.register === 'public') return 'Parry the first stroke to break Yan’s seal.';
    if (map.register === 'erased') return 'The nameless grant 24 shield against Yan.';
    return map.bell === 'broken' ? 'Bell fragments · Start with 8 shield.' : 'Min’s voice · Start with 1 Qi.';
  }
  if (map.chapter === 2) return map.ferry === 'freed'
    ? 'The ferryman’s family offers sanctuary.'
    : 'The envoy’s seal opens the archives.';
  if (map.chapter === 1) return 'Defeat the Sovereign, then the master of Silver Moon.';
  return 'Choose a connected node.';
}

function renderNodeIcon(type: MapNodeType) {
  const cls = 'w-4 h-4';
  switch (type) {
    case 'combat':
      return <Swords className={cls} />;
    case 'elite':
      return <Skull className={cls} />;
    case 'event':
      return <Sparkles className={cls} />;
    case 'merchant':
      return <Store className={cls} />;
    case 'meditation':
      return <Flame className={cls} />;
    case 'treasure':
      return <Gem className={cls} />;
    case 'boss':
      return <Crown className={cls} />;
  }
}

export const InkMapScreen: React.FC<InkMapScreenProps> = ({
  player,
  map,
  ascensionLevel,
  settings,
  onSelectNode,
  onOpenMartialArts,
  onSaveAndExit,
  onUpdateSettings,
}) => {
  const reachableIds = new Set(getReachableNodeIds(map));
  const graph = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const first = map.nodes.find(n => reachableIds.has(n.id));
    const el = graph.current;
    if (el && first) el.scrollLeft = el.scrollWidth * first.xPct / 100 - el.clientWidth * .35;
  }, [map]);
  const nodeById = new Map(map.nodes.map((n) => [n.id, n]));
  const weapon = player.equippedGear?.weapon ? EQUIPMENT[player.equippedGear.weapon] : null;

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 overflow-y-auto flex flex-col justify-between p-4 sm:p-6 bg-[#07090d]/82">
      {/* Top Character Status & Utility Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#cbb06a]/30 bg-[#0b0e13]/95 px-4 py-3">
        <div className="flex items-center gap-3">
          <CharacterPortrait characterId="player" sizeClass="w-11 h-11" tone="brass" active />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-lg font-bold text-[#f2ece1]">{player.name}</span>
              <span
                className="text-xs font-medium"
                style={{ color: getCultivationRankDef(player).accentHex }}
              >
                · {getCultivationRankDef(player).name}
              </span>
              {ascensionLevel > 0 && (
                <span className="text-[11px] font-mono-tabular text-[#f09ba2]">
                  · A{ascensionLevel}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-[#d5cec2]">
              <span className="text-[#c94954]">
                HP {player.hp}/{player.maxHp}
              </span>
              <span className="text-[#e5ca87]">Gold {player.gold}</span>
              <span>ATK {player.atk}</span>
              <span>DEF {player.def}</span>
              <span className="text-[#cbb06a]">
                {weapon ? `${weapon.weaponClass?.toUpperCase() ?? 'GEAR'}` : 'Unarmed'}
              </span>
              <span className="text-[#76ab9d]">
                Arts {player.equippedMartialArts.length}/4
              </span>
              {(player.meridianPoints ?? 0) > 0 && (
                <span className="text-[#e5ca87] font-semibold">
                  MP +{player.meridianPoints}
                </span>
              )}
              <span>Relics {player.relics.length}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenMartialArts}
            className="flex items-center gap-1.5 border border-[#cbb06a]/60 bg-[#1a1610] px-3 py-1.5 text-xs font-medium text-[#f2ece1] hover:border-[#cbb06a] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#cbb06a]" />
            <span>
              Profile &amp; Meridians
              {(player.meridianPoints ?? 0) > 0 ? ` (${player.meridianPoints})` : ''}
            </span>
          </button>

          <div className="flex items-center border border-[#cbb06a]/30 bg-[#0f1319] p-0.5">
            {([1, 1.5, 2] as AnimationSpeed[]).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onUpdateSettings({ animationSpeed: spd, fastMode: spd > 1 })}
                className={`px-2 py-1 text-[11px] whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.animationSpeed === spd
                    ? 'bg-[#76ab9d] text-[#090c10] font-semibold'
                    : 'text-[#a7a093] hover:text-[#f2ece1]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ muted: !settings.muted })}
            aria-label="Toggle Mute"
            className="border border-[#cbb06a]/30 bg-[#0f1319] p-1.5 text-[#b5aea2] hover:text-[#f2ece1] cursor-pointer"
          >
            {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onSaveAndExit}
            className="flex items-center gap-1.5 border border-[#cbb06a]/35 bg-[#0f1319] px-2.5 py-1.5 text-xs text-[#e5ca87] hover:border-[#cbb06a] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save &amp; Exit</span>
          </button>
        </div>
      </div>

      {/* Center: Ancient Chinese Ink-Wash Branching Scroll Map */}
      <div ref={graph} className="relative my-3 min-h-[400px] flex-1 overflow-auto border border-[#cbb06a]/35 bg-[#121417]/95">
        <CornerOrnaments tone="brass" size={14} />

        {/* Ink-Wash Parchment Texture Backdrop */}
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
          viewBox="0 0 1200 500"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="inkWashScroll" cx="50%" cy="48%" r="65%">
              <stop offset="0%" stopColor="#2c2922" stopOpacity="0.65" />
              <stop offset="65%" stopColor="#16181c" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#0b0d10" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width="1200" height="500" fill="url(#inkWashScroll)" />
          {/* Shanshui Ink Mountain Silhouettes */}
          <path
            d="M0 440 Q180 310 340 390 T690 340 T1020 385 L1200 320 L1200 500 L0 500 Z"
            fill="#0b0d10"
            opacity="0.7"
          />
          <path
            d="M80 460 Q290 365 490 420 T920 390 L1200 430 L1200 500 L0 500 Z"
            fill="#080a0c"
            opacity="0.85"
          />
        </svg>

        {/* Scroll Header Label */}
        <div className="sticky left-0 z-10 flex items-center justify-between border-b border-[#cbb06a]/20 px-5 py-2.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f2ece1]">
              {map.chapter
                ? ['I · Tidefall Harbor', 'II · The Hollow Bell', 'III · The Vermilion Court'][map.chapter - 1]
                : 'Abandoned Mountain Sect Trail'}
            </h2>
            <p className="hidden md:block text-xs text-[#9c9487]">
              {trailHint(map)} {map.totalLayers === 9 && 'Cross Tidefall Harbor to challenge the Sovereign or climb to the Silver Moon Sanctum.'}
            </p>
          </div>
          <div className="text-right text-xs font-mono-tabular">
            <div className="text-[#cbb06a]">
              Depth {map.completedNodeIds.length}/{map.totalLayers}
            </div>
            {(() => {
              const b = getArenaBiomeForLayer(map.completedNodeIds.length, false, undefined, map.totalLayers,map.chapter);
              return (
                <div className="text-[11px] mt-0.5" style={{ color: b.accentHex }}>
                  {map.totalLayers === 9 && map.completedNodeIds.length === 8 ? 'Silver Moon Sanctum / Tidefall Harbor' : b.name + ' · ' + b.chineseTitle}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Interactive Graph Canvas */}
        <div className="relative w-full min-w-[890px] h-[calc(100%-58px)] min-h-[300px]">
          {map.totalLayers >= 9 && (
            <div className="absolute inset-y-0 left-[65%] w-[21%] pointer-events-none border-x border-[#7fe2e4]/15 bg-gradient-to-b from-[#23546c]/30 via-[#216970]/10 to-transparent text-center">
              <div className="mt-4 text-[10px] uppercase tracking-[0.18em] text-[#9bdfde]">Tidefall Harbor</div>
            </div>
          )}
          <svg
            viewBox="0 0 1000 500"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            {map.nodes.map((node) =>
              node.nextIds.map((nextId) => {
                const target = nodeById.get(nextId);
                if (!target) return null;
                const x1 = node.xPct * 10;
                const y1 = node.yPct * 5;
                const x2 = target.xPct * 10;
                const y2 = target.yPct * 5;
                const cx = (x1 + x2) * 0.5;
                const isPathAvailable =
                  node.id === map.currentNodeId && reachableIds.has(target.id);
                const isCompletedEdge = node.visited && target.visited;

                return (
                  <path
                    key={`${node.id}->${target.id}`}
                    d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={
                      isPathAvailable
                        ? '#e5ca87'
                        : isCompletedEdge
                        ? '#76ab9d'
                        : 'rgba(180, 170, 152, 0.25)'
                    }
                    strokeWidth={isPathAvailable ? 3 : 1.75}
                    strokeDasharray={isPathAvailable || isCompletedEdge ? undefined : '6 6'}
                  />
                );
              })
            )}
          </svg>

          {map.nodes.map((node) => {
            const isReachable = reachableIds.has(node.id);
            const isCurrent = map.currentNodeId === node.id;
            const style = NODE_STYLE[node.type];
            const isBoss = node.type === 'boss';

            return (
              <button
                key={node.id}
                type="button"
                disabled={!isReachable}
                onClick={() => isReachable && onSelectNode(node)}
                style={{
                  left: `${node.xPct}%`,
                  top: `${node.yPct}%`,
                  borderColor: isReachable
                    ? '#e5ca87'
                    : isCurrent
                    ? '#76ab9d'
                    : node.visited
                    ? 'rgba(118,171,157,0.45)'
                    : 'rgba(203,176,106,0.22)',
                  backgroundColor: isReachable ? '#211c12' : style.bg,
                  color: style.color,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center border transition-transform ${
                  isBoss ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-11 h-11 sm:w-12 sm:h-12'
                } ${
                  isReachable
                    ? 'cursor-pointer scale-110 shadow-[0_0_18px_rgba(229,202,135,0.28)] hover:scale-125'
                    : node.visited
                    ? 'opacity-65 cursor-default'
                    : 'opacity-50 cursor-not-allowed'
                }`}
                title={`${node.label} (Layer ${node.layer + 1})`}
              >
                {renderNodeIcon(node.type)}
                {offersScroll(map,node)&&<BookOpen aria-label="Scroll choice" className="absolute -top-2 -right-2 w-4 h-4 bg-[#111920] text-[#ffda8a]"/>}
                <span className="mt-0.5 text-[10px] leading-none text-[#e5ded2] text-center">
                  {node.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Active Loadout Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#cbb06a]/25 bg-[#0b0e13]/95 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <span className="text-[#8d8579] mr-2">Equipped Arts:</span>
            {player.equippedMartialArts.length === 0 ? (
              <span style={{ color: BASIC_EVOLUTIONS[player.basicEvolution].accentHex }}>
                {BASIC_EVOLUTIONS[player.basicEvolution].name} only
              </span>
            ) : (
              <span className="text-[#e5ca87]">
                {BASIC_EVOLUTIONS[player.basicEvolution].name} ·{' '}
                {player.equippedMartialArts
                  .map((id) => ALL_MARTIAL_ARTS[id].name)
                  .join(' · ')}
              </span>
            )}
          </div>
          <div>
            <span className="text-[#8d8579] mr-2">Relics:</span>
            {player.relics.length === 0 ? (
              <span className="text-[#9e9689]">None</span>
            ) : (
              <span className="text-[#82bec9]">
                {player.relics.map((id) => RELICS[id].name).join(' · ')}
              </span>
            )}
          </div>
        </div>

        <div className="text-[#9e9689] font-mono-tabular">
          Seed #{map.seed}
        </div>
      </div>
    </div>
  );
};
