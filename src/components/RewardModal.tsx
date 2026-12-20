import { useState, useEffect } from 'react';
import type { PlayerState, RewardOption, MartialArtId } from '../game/types';
import type { ScrollId } from '../game/rogueliteEngine';
import { ALL_MARTIAL_ARTS } from '../game/data';
import { ScrollCard } from './ScrollCard';
import { Coins, Shield, FlaskRound, Scroll, Flame, Swords, Gem } from 'lucide-react';

interface RewardModalProps {
  goldEarned: number;
  player: PlayerState;
  draft: ScrollId[];
  onDraft: (id?: ScrollId, replace?: MartialArtId) => void;
  rewards: RewardOption[];
  onPickReward: (reward: RewardOption) => void;
  onSkip: () => void;
}
const symbols = {
  relic: Gem,
  equipment: Swords,
  attribute: Shield,
  consumable: FlaskRound,
  passive: Flame,
  martial_art: Scroll,
};

export function RewardModal({
  goldEarned,
  player,
  draft,
  onDraft,
  rewards,
  onPickReward,
  onSkip,
}: RewardModalProps) {
  const [pending, setPending] = useState<ScrollId>();
  const slots = player.equippedMartialArts;
  const full = slots.length >= 4;
  function learn(id: ScrollId) {
    if (full) setPending(id);
    else onDraft(id);
  }
  function commit(replace?: MartialArtId) {
    onDraft(pending, replace);
    setPending(undefined);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || e.defaultPrevented || !draft.length) return;
      if (e.code === 'Escape' && pending) {
        setPending(undefined);
        return;
      }
      const index = Number(e.key) - 1;
      if (!Number.isInteger(index) || index < 0) return;
      if (pending) {
        if (slots[index]) commit(slots[index]);
      } else if (draft[index]) learn(draft[index]);
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  return (
    <section className="victory-screen" role="dialog" aria-labelledby="reward-title">
      <div className="reward-page" key={pending ?? (draft.length ? 'draft' : 'loot')}>
        <header>
          <div className="victory-rule">
            {goldEarned ? <>Encounter cleared <i /> <Coins size={15} /> +{goldEarned} gold</> : 'Sect teachings'}
          </div>
          <h1 id="reward-title">
            {pending ? 'Choose a slot' : draft.length ? 'Learn a technique' : rewards.length?'Claim your spoils':'The road is clear'}
          </h1>
          <p>
            {pending
              ? 'The replaced technique stays in your scroll collection.'
              : draft.length
                ? full
                  ? 'Swap an active technique or keep the new scroll for later.'
                  : `Choose one scroll to equip this run.   ${slots.length} / 4 slots filled`
                : rewards.length ? 'Take one reward before continuing your journey.' : 'You collect the coin and clean your blade.'}
          </p>
        </header>
        {pending ? (
          <div className="swap-scroll">
            <ScrollCard id={pending} action="Keep in collection" onPick={() => commit()} />
            <div>
              <h2>Active techniques</h2>
              {slots.map((id, i) => (
                <button key={id} onClick={() => commit(id)}>
                  <kbd>{i + 1}</kbd>
                  {ALL_MARTIAL_ARTS[id].name}
                  <small>Replace</small>
                </button>
              ))}
            </div>
          </div>
        ) : draft.length ? (
          <div className="scroll-choice">
            {draft.map((id, i) => (
              <ScrollCard
                key={id}
                id={id}
                number={i + 1}
                action={full ? 'Choose slot' : 'Learn & equip'}
                onPick={() => learn(id)}
              />
            ))}
          </div>
        ) : (
          <div className="loot-list">
            {rewards.map((rew) => {
              const Icon = symbols[rew.category];
              return (
                <button key={rew.uid} onClick={() => onPickReward(rew)}>
                  <Icon size={30} strokeWidth={1.4} color={rew.accentHex} />
                  <div>
                    <small>{rew.subtitle}</small>
                    <strong>{rew.title}</strong>
                    <p>{rew.description}</p>
                  </div>
                  <span>↗</span>
                </button>
              );
            })}
          </div>
        )}
        <button
          className="skip-scroll"
          onClick={() => (pending ? setPending(undefined) : draft.length ? onDraft() : onSkip())}
        >
          {pending ? '← Back to scrolls' : draft.length ? 'Sell scrolls · +10 gold →' : rewards.length ? 'Leave spoils →' : 'Continue →'}
        </button>
      </div>
    </section>
  );
}
