import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import type { PlayerState, RewardOption, MartialArtId } from '../game/types';
import { rewardSwapId, type ScrollId } from '../game/rogueliteEngine';
import { ALL_MARTIAL_ARTS } from '../game/data';
import { ScrollCard } from './ScrollCard';
import { ItemStamp } from './Folio';
import { Coins, ArrowRight } from 'lucide-react';

interface RewardModalProps {
  chapter?: number;
  goldEarned: number;
  player: PlayerState;
  draft: ScrollId[];
  onDraft: (id?: ScrollId, replace?: MartialArtId) => void;
  rewards: RewardOption[];
  onPickReward: (reward: RewardOption, replace?: MartialArtId) => void;
  onSkip: () => void;
}
export function RewardModal({
  chapter,
  goldEarned,
  player,
  draft,
  onDraft,
  rewards,
  onPickReward,
  onSkip,
}: RewardModalProps) {
  const [pending, setPending] = useState<{ id: ScrollId; reward?: RewardOption }>();
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [pending]);
  const slots = player.equippedMartialArts;
  const full = slots.length >= 4;
  function learn(id: ScrollId) {
    if (full) setPending({ id });
    else onDraft(id);
  }
  function pick(reward: RewardOption) {
    const id = rewardSwapId(player, reward);
    if (id) setPending({ id, reward });
    else onPickReward(reward);
  }
  function commit(replace?: MartialArtId) {
    if (!pending) return;
    if (pending.reward) onPickReward(pending.reward, replace);
    else onDraft(pending.id, replace);
    setPending(undefined);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape' && pending) {
        setPending(undefined);
        return;
      }
      const index = Number(e.key) - 1;
      if (!Number.isInteger(index) || index < 0) return;
      if (pending) {
        if (slots[index]) commit(slots[index]);
      } else if (draft[index]) learn(draft[index]);
      else if (!draft.length && rewards[index]) pick(rewards[index]);
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  return (
    <section className="victory-screen" data-chapter={chapter} role="dialog" aria-labelledby="reward-title">
      <div className="reward-page" key={pending?.id ?? (draft.length ? 'draft' : 'loot')}>
        <header>
          <div className="victory-rule">
            {goldEarned ? (
              <>
                Encounter cleared <i /> <Coins size={15} /> +{goldEarned} gold
              </>
            ) : (
              'Sect teachings'
            )}
          </div>
          <h1 id="reward-title" tabIndex={-1} ref={heading}>
            {pending
              ? 'Choose a slot'
              : draft.length
                ? 'Learn a technique'
                : rewards.length
                  ? 'Claim your spoils'
                  : 'The road is clear'}
            <span aria-hidden="true">{goldEarned ? '勝' : '武'}</span>
          </h1>
          <p>
            {pending
              ? 'The replaced technique stays in your scroll collection.'
              : draft.length
                ? full
                  ? 'Swap an active technique or keep the new scroll for later.'
                  : `Choose one scroll to equip.　${slots.length} / 4 slots filled`
                : rewards.length
                  ? 'Take one reward before continuing your journey.'
                  : 'You collect the coin and clean your blade.'}
          </p>
        </header>
        {pending ? (
          <div className="swap-scroll">
            <ScrollCard id={pending.id} action="Keep in collection" onPick={() => commit()} />
            <div>
              <h2>Active techniques · 4/4</h2>
              {slots.map((id, i) => (
                <button key={id} onClick={() => commit(id)}>
                  <kbd>{i + 1}</kbd>
                  <span>
                    {ALL_MARTIAL_ARTS[id].name}
                    {player.upgradedMartialArts.includes(id) && ' +'}
                    <em>
                      {ALL_MARTIAL_ARTS[id].strategicRole} · {ALL_MARTIAL_ARTS[id].apCost} AP
                    </em>
                  </span>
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
            {rewards.map((rew, i) => {
              return (
                <button key={rew.uid} onClick={() => pick(rew)}>
                  <ItemStamp kind={rew.category} />
                  <div>
                    <small>
                      {rew.subtitle}
                      {rewardSwapId(player, rew) && ' · 4/4 · Choose slot'}
                    </small>
                    <strong>{rew.title}</strong>
                    <p>{rew.description}</p>
                  </div>
                  <kbd>{i + 1}</kbd>
                  <ArrowRight size={19} />
                </button>
              );
            })}
          </div>
        )}
        {!pending && draft.length > 0 && slots.length > 0 && (
          <div className="current-arts">
            <b>Equipped</b>
            {slots.map((id) => (
              <span key={id}>{ALL_MARTIAL_ARTS[id].name}</span>
            ))}
          </div>
        )}
        <button
          className="skip-scroll"
          data-primary={!draft.length && !rewards.length}
          onClick={() => (pending ? setPending(undefined) : draft.length ? onDraft() : onSkip())}
        >
          {pending
            ? pending.reward
              ? '← Back to spoils'
              : '← Back to scrolls'
            : draft.length
              ? 'Sell scrolls · +10 gold →'
              : rewards.length
                ? 'Leave spoils →'
                : 'Continue →'}
        </button>
      </div>
    </section>
  );
}
