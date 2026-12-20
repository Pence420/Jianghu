import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { CONSUMABLES, EQUIPMENT, MAX_CONSUMABLE_SLOTS, RELICS } from '../game/data';
import { getAscensionDef, getConsumableTotalCount } from '../game/rogueliteEngine';
import type { ConsumableId, EquipmentId, MerchantListing, PlayerState, RelicId } from '../game/types';
import { CornerOrnaments, HairlineDivider } from './ClairFrame';

interface MerchantScreenProps {
  player: PlayerState;
  gold: number;
  listings: MerchantListing[];
  rerollCost: number;
  ascensionLevel: number;
  onBuy: (uid: string) => void;
  onSellEquipment: (eqId: EquipmentId) => void;
  onSellRelic: (relicId: RelicId) => void;
  onSellConsumable: (cid: ConsumableId) => void;
  onReroll: () => void;
  onDepart: () => void;
}

export const MerchantScreen: React.FC<MerchantScreenProps> = ({
  player,
  gold,
  listings,
  rerollCost,
  ascensionLevel,
  onBuy,
  onSellEquipment,
  onSellRelic,
  onSellConsumable,
  onReroll,
  onDepart,
}) => {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const asc = getAscensionDef(ascensionLevel);
  const consumableCount = getConsumableTotalCount(player);
  const ownedWeaponsCount = (player.ownedEquipment ?? []).filter(
    (id) => EQUIPMENT[id]?.slot === 'weapon'
  ).length;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#06080b]/88">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto sumi-scroll border border-[#cbb06a]/50 bg-[#0b0e13] p-6 sm:p-8 ink-cut-modal">
        <CornerOrnaments tone="brass" size={14} />

        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-xs tracking-[0.18em] text-[#cbb06a]">Wandering Peddler</p>
            <h2 className="font-display text-3xl font-bold text-[#f2ece1]">
              Mountain Sect Peddler
            </h2>
            <p className="mt-1 text-xs text-[#a59d90]">
              Purchase, sell surplus gear, or reroll wares before continuing your ascent.
              {asc.shopPriceMult > 1 && (
                <span className="ml-2 text-[#f09ba2]">
                  (A{asc.level}: +{Math.round((asc.shopPriceMult - 1) * 100)}% prices)
                </span>
              )}
            </p>
          </div>
          <div className="text-right">
            <div className="text-base font-mono-tabular font-semibold text-[#e5ca87]">
              Purse: {gold} Gold
            </div>
            <div className="text-[11px] text-[#9e9689] tabular-nums">
              Vials: {consumableCount}/{MAX_CONSUMABLE_SLOTS}
            </div>
          </div>
        </div>

        {/* Buy / Sell + Reroll Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTab('buy')}
              className={`px-4 py-1.5 text-xs uppercase tracking-[0.18em] border cursor-pointer transition-colors ${
                tab === 'buy'
                  ? 'border-[#cbb06a] bg-[#cbb06a]/18 text-[#f7eedc]'
                  : 'border-white/15 text-[#9e9689] hover:text-[#f2ece1]'
              }`}
            >
              Buy Wares
            </button>
            <button
              type="button"
              onClick={() => setTab('sell')}
              className={`px-4 py-1.5 text-xs uppercase tracking-[0.18em] border cursor-pointer transition-colors ${
                tab === 'sell'
                  ? 'border-[#cbb06a] bg-[#cbb06a]/18 text-[#f7eedc]'
                  : 'border-white/15 text-[#9e9689] hover:text-[#f2ece1]'
              }`}
            >
              Sell Items
            </button>
          </div>

          {tab === 'buy' && (
            <button
              type="button"
              disabled={gold < rerollCost}
              onClick={onReroll}
              className="flex items-center gap-2 border border-[#76ab9d]/55 bg-[#101917] hover:border-[#82bec9] disabled:opacity-40 disabled:cursor-not-allowed px-3.5 py-1.5 text-xs font-semibold text-[#b9e6db] cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {Number.isFinite(rerollCost) ? `Reroll Stock (${rerollCost}g)` : "Stock exhausted"}
            </button>
          )}
        </div>

        <HairlineDivider tone="brass" className="my-4" />

        {tab === 'buy' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {listings.map((item) => {
              const isFullVials =
                item.category === 'consumable' && consumableCount >= MAX_CONSUMABLE_SLOTS;
              const canAfford = !item.sold && !isFullVials && gold >= item.price;
              return (
                <div
                  key={item.uid}
                  className={`flex flex-col justify-between border p-4 ${
                    item.sold
                      ? 'border-white/10 bg-[#0c0f14] opacity-45'
                      : item.drawbackText
                      ? 'border-[#c94954]/55 bg-[#181012]'
                      : 'border-[#cbb06a]/35 bg-[#12161e]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        className="font-display text-lg font-bold"
                        style={{ color: item.accentHex }}
                      >
                        {item.title}
                      </h3>
                      <span className="font-mono-tabular text-xs font-semibold text-[#e5ca87] shrink-0">
                        {item.sold ? 'Sold' : `${item.price}g`}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#9e9689] mt-0.5">{item.subtitle}</div>
                    <p className="mt-2.5 text-xs text-[#b8b0a3] leading-relaxed">
                      {item.description}
                    </p>
                    {item.drawbackText && (
                      <p className="mt-2 pt-1.5 border-t border-[#c94954]/30 text-[11px] text-[#f09ba2]">
                        Drawback: {item.drawbackText}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuy(item.uid)}
                    className={`mt-4 w-full border py-2 text-xs font-semibold transition-colors ${
                      item.sold
                        ? 'border-white/10 text-[#7d766b] cursor-default'
                        : isFullVials
                        ? 'border-white/15 bg-transparent text-[#857e73] cursor-not-allowed'
                        : canAfford
                        ? 'border-[#cbb06a] bg-[#cbb06a] text-[#090c10] hover:bg-[#e5ca87] cursor-pointer'
                        : 'border-white/15 bg-transparent text-[#857e73] cursor-not-allowed'
                    }`}
                  >
                    {item.sold
                      ? 'Purchased'
                      : isFullVials
                      ? `Vial Slots Full (${MAX_CONSUMABLE_SLOTS}/${MAX_CONSUMABLE_SLOTS})`
                      : canAfford
                      ? `Buy (${item.price} Gold)`
                      : 'Insufficient Gold'}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Equipment */}
            <div>
              <h3 className="text-xs uppercase tracking-[0.2em] text-[#cbb06a] mb-2">
                Equipment ({(player.ownedEquipment ?? []).length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(player.ownedEquipment ?? []).map((eqId) => {
                  const eq = EQUIPMENT[eqId];
                  if (!eq) return null;
                  const isEquipped =
                    player.equippedGear?.weapon === eqId ||
                    player.equippedGear?.armor === eqId ||
                    player.equippedGear?.accessory === eqId;
                  const lockedLastWeapon = eq.slot === 'weapon' && ownedWeaponsCount <= 1;
                  return (
                    <div
                      key={eqId}
                      className="flex flex-col justify-between border border-[#cbb06a]/30 bg-[#12161e] p-3.5"
                    >
                      <div>
                        <div className="flex justify-between gap-2">
                          <span className="font-display text-base font-bold" style={{ color: eq.accentHex }}>
                            {eq.name}
                          </span>
                          <span className="text-[10px] uppercase tracking-[0.14em] text-[#9e9689]">
                            {isEquipped ? 'Equipped' : eq.slot}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#b8b0a3] mt-1">{eq.passiveText}</p>
                      </div>
                      <button
                        type="button"
                        disabled={lockedLastWeapon}
                        onClick={() => onSellEquipment(eqId)}
                        className="mt-3 w-full border border-[#e5ca87]/50 bg-[#1d1912] hover:bg-[#2a2318] disabled:opacity-35 disabled:cursor-not-allowed py-1.5 text-xs font-semibold text-[#e5ca87] cursor-pointer"
                      >
                        {lockedLastWeapon ? 'Last Weapon' : `Sell (+${eq.sellValue}g)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Relics */}
            {player.relics.length > 0 && (
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-[#cbb06a] mb-2">
                  Relics ({player.relics.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {player.relics.map((rid) => {
                    const relic = RELICS[rid];
                    if (!relic) return null;
                    const price = relic.rarity === 'cursed' ? 24 : relic.rarity === 'rare' ? 38 : 26;
                    return (
                      <div
                        key={rid}
                        className={`flex flex-col justify-between border p-3.5 ${
                          relic.rarity === 'cursed'
                            ? 'border-[#c94954]/50 bg-[#181012]'
                            : 'border-[#cbb06a]/30 bg-[#12161e]'
                        }`}
                      >
                        <div>
                          <span className="font-display text-base font-bold" style={{ color: relic.accentHex }}>
                            {relic.name}
                          </span>
                          <p className="text-[11px] text-[#b8b0a3] mt-1">{relic.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSellRelic(rid)}
                          className="mt-3 w-full border border-[#e5ca87]/50 bg-[#1d1912] hover:bg-[#2a2318] py-1.5 text-xs font-semibold text-[#e5ca87] cursor-pointer"
                        >
                          Sell (+{price}g)
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Consumables */}
            <div>
              <h3 className="text-xs uppercase tracking-[0.2em] text-[#cbb06a] mb-2">
                Consumables ({consumableCount}/{MAX_CONSUMABLE_SLOTS})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(Object.keys(CONSUMABLES) as ConsumableId[]).map((cid) => {
                  const qty = player.consumables[cid] ?? 0;
                  if (qty <= 0) return null;
                  const c = CONSUMABLES[cid];
                  const val =
                    cid === 'blood_lotus_elixir'
                      ? 20
                      : cid === 'stagger_bell' || cid === 'thunder_bead'
                      ? 18
                      : cid === 'qi_elixir' || cid === 'venom_vial'
                      ? 16
                      : cid === 'iron_talisman' || cid === 'smoke_talisman'
                      ? 14
                      : 12;
                  return (
                    <div
                      key={cid}
                      className="flex flex-col justify-between border border-[#cbb06a]/30 bg-[#12161e] p-3.5"
                    >
                      <div>
                        <div className="flex justify-between">
                          <span className="font-display text-base font-bold" style={{ color: c.accentHex }}>
                            {c.name}
                          </span>
                          <span className="text-xs text-[#e5ca87] tabular-nums">×{qty}</span>
                        </div>
                        <p className="text-[11px] text-[#b8b0a3] mt-1">{c.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSellConsumable(cid)}
                        className="mt-3 w-full border border-[#e5ca87]/50 bg-[#1d1912] hover:bg-[#2a2318] py-1.5 text-xs font-semibold text-[#e5ca87] cursor-pointer"
                      >
                        Sell One (+{val}g)
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onDepart}
            className="border border-[#cbb06a]/65 bg-[#171a22] px-6 py-2.5 text-sm font-semibold text-[#f2ece1] hover:border-[#cbb06a] cursor-pointer"
          >
            Depart
          </button>
        </div>
      </div>
    </div>
  );
};

