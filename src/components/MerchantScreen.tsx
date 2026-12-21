import React, { useState } from 'react';
import { RefreshCw, Coins, FlaskRound, ArrowRight } from 'lucide-react';
import { CONSUMABLES, EQUIPMENT, MAX_CONSUMABLE_SLOTS, RELICS } from '../game/data';
import {
  getAscensionDef,
  getConsumableTotalCount,
  getConsumableSellValue,
  getRelicSellValue,
} from '../game/rogueliteEngine';
import type { ConsumableId, EquipmentId, MerchantListing, PlayerState, RelicId } from '../game/types';
import { Folio, ItemStamp, type StampKind } from './Folio';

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
    (id) => EQUIPMENT[id]?.slot === 'weapon',
  ).length;

  const [receipt, setReceipt] = useState('');
  const buy = tab === 'buy';
  const entries: {
    id: string;
    kind: StampKind;
    title: string;
    subtitle: string;
    description: string;
    drawback?: string;
    price: number;
    blocked?: string;
    trade: () => void;
  }[] = [];
  if (buy) {
    for (const item of listings) {
      const vial = item.category === 'consumable';
      const slot = item.equipmentId && EQUIPMENT[item.equipmentId].slot;
      entries.push({
        id: item.uid,
        kind: slot ?? item.category,
        title: item.title,
        subtitle:
          vial && item.consumableId
            ? CONSUMABLES[item.consumableId].isOffensive
              ? 'Tactical item'
              : 'Consumable'
            : item.subtitle,
        description: item.description,
        drawback: item.drawbackText,
        price: item.price,
        blocked: item.sold
          ? 'Purchased'
          : vial && consumableCount >= MAX_CONSUMABLE_SLOTS
            ? 'Vials full'
            : gold < item.price
              ? 'Short by ' + (item.price - gold) + 'g'
              : undefined,
        trade: () => onBuy(item.uid),
      });
    }
  } else {
    for (const id of player.ownedEquipment ?? []) {
      const eq = EQUIPMENT[id];
      if (eq)
        entries.push({
          id,
          kind: eq.slot,
          title: eq.name,
          subtitle: eq.slot + (player.equippedGear?.[eq.slot] === id ? ' · Equipped' : ''),
          description: eq.passiveText,
          price: eq.sellValue,
          blocked: eq.slot === 'weapon' && ownedWeaponsCount <= 1 ? 'Last weapon' : undefined,
          trade: () => onSellEquipment(id),
        });
    }
    for (const id of player.relics) {
      const r = RELICS[id];
      if (r)
        entries.push({
          id,
          kind: 'relic',
          title: r.name,
          subtitle: r.rarity + ' relic',
          description: r.description,
          drawback: r.drawbackText,
          price: getRelicSellValue(id),
          trade: () => onSellRelic(id),
        });
    }
    for (const id of Object.keys(CONSUMABLES) as ConsumableId[]) {
      const qty = player.consumables[id];
      if (qty > 0)
        entries.push({
          id,
          kind: 'consumable',
          title: CONSUMABLES[id].name,
          subtitle: 'Consumable × ' + qty,
          description: CONSUMABLES[id].description,
          price: getConsumableSellValue(id),
          trade: () => onSellConsumable(id),
        });
    }
  }
  const reroll = Number.isFinite(rerollCost);
  return (
    <Folio
      type="merchant"
      side={
        <>
          <small>Mountain Sect</small>
          <h1>Wandering Peddler</h1>
          <blockquote>“A sword remembers every hand. A coin forgets.”</blockquote>
          <div className="folio-purse">
            <span>
              <Coins /> {gold} gold
            </span>
            <span>
              <FlaskRound />
              {consumableCount}/{MAX_CONSUMABLE_SLOTS}
            </span>
          </div>
          {asc.shopPriceMult > 1 && (
            <p>
              Ascension {asc.level} · +{Math.round((asc.shopPriceMult - 1) * 100)}% prices
            </p>
          )}
          <div role="status" className="receipt">
            {receipt}
          </div>
          <button className="ink-action" onClick={onDepart}>
            Depart <ArrowRight size={18} />
          </button>
        </>
      }
      tools={
        <>
          <nav aria-label="Trade">
            <button aria-pressed={buy} onClick={() => setTab('buy')}>
              Buy wares
            </button>
            <button aria-pressed={!buy} onClick={() => setTab('sell')}>
              Sell items
            </button>
          </nav>
          {buy && (
            <button
              className="restock"
              disabled={!reroll || gold < rerollCost}
              onClick={() => {
                onReroll();
                setReceipt('New stock · −' + rerollCost + 'g');
              }}
            >
              <RefreshCw size={16} />
              {reroll ? 'Reroll stock · ' + rerollCost + 'g' : 'Stock exhausted'}
            </button>
          )}
        </>
      }
    >
      <div className="folio-pages" key={tab}>
        {entries.map((item) => {
          const sold = item.blocked === 'Purchased';
          return (
            <article key={item.id} className="folio-entry" data-sold={sold}>
              <ItemStamp kind={item.kind} />
              <div>
                <small>{item.subtitle}</small>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                {item.drawback && <p className="warning">{item.drawback}</p>}
              </div>
              <div className="trade-price">
                {!sold && (
                  <span>
                    <Coins size={17} />
                    {buy ? '' : '+'}
                    {item.price}
                  </span>
                )}
                <button
                  className="seal-btn"
                  disabled={!!item.blocked}
                  onClick={() => {
                    item.trade();
                    setReceipt(item.title + ' · ' + (buy ? '−' : '+') + item.price + 'g');
                  }}
                  aria-label={
                    (item.blocked ?? (buy ? 'Buy' : 'Sell')) +
                    ' ' +
                    item.title +
                    ' · ' +
                    item.price +
                    ' gold'
                  }
                >
                  {item.blocked ?? (buy ? 'Buy' : item.kind === 'consumable' ? 'Sell one' : 'Sell')}
                </button>
              </div>
            </article>
          );
        })}
        {!entries.length && <p>Nothing to trade.</p>}
      </div>
    </Folio>
  );
};
