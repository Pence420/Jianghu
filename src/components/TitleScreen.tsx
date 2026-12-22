import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Dices, Keyboard, Lock, Volume2, VolumeX } from 'lucide-react';
import { ASCENSION_MODIFIERS } from '../game/data';
import { soundEngine } from '../game/audio';
import type { AppSettings, MetaProgressState, RunSaveState } from '../game/types';
import './title.css';

interface TitleScreenProps {
  savedRun: RunSaveState | null;
  settings: AppSettings;
  meta: MetaProgressState;
  onStartNewRun: (seed?: number, ascensionLevel?: number) => void;
  onContinueRun: () => void;
  onOpenTraining: () => void;
  onOpenCodex: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

type Page = 'home' | 'expedition' | 'replace' | 'settings' | 'controls';
const chapterNames = ['Tidefall Harbor', 'The Hollow Bell', 'The Vermilion Court', 'The Drowned Register', 'Heaven Has Teeth'];
const controls = [
  ['A', 'Basic slash'],
  ['W', 'Martial arts'],
  ['I', 'Items'],
  ['G', 'Guard'],
  ['Tab', 'Switch target'],
  ['X', 'Execute'],
  ['E', 'Parry'],
  ['Space', 'Dodge / time a skill'],
  ['Esc', 'Back / pause'],
];

const marks = {
  resume: 'M3 20L11 12M6 12L11 17M2 17L6 21M9 13L17 5L22 3L20 8L12 16M19 12Q22 19 15 21M4 12Q2 3 12 3L15 4',
  journey: 'M2 18L9 7L14 14L17 10L23 19L2 19M6 12L9 13L11 11M13 7A3 3 0 1 1 19 7M2 21H17',
  training:
    'M4 20L20 4M19 4L22 2L21 6L8 18M4 14L10 20M2 18L6 22M10 9L5 4L2 2L3 6L8 11M13 15L20 22M16 13L22 20M14 20L20 14M18 22L22 18',
  codex:
    'M5 3H19Q22 3 22 7H18M5 3Q8 3 8 7H2Q2 3 5 3M5 7V17M18 3V19Q18 22 15 22H5Q2 22 2 17H13Q13 22 16 22M9 10H15M9 13H14',
  settings:
    'M10 2H14L15 5L17 6L20 5L22 9L20 11V13L22 15L20 19L17 18L15 19L14 22H10L9 19L7 18L4 19L2 15L4 13V11L2 9L4 5L7 6L9 5ZM8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12Z',
};
function Emblem({ id }: { id: keyof typeof marks }) {
  return (
    <svg
      className="pass-icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.45"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={marks[id]} />
    </svg>
  );
}

// Only the leaves move. The painted landscape stays still behind the text.
function AutumnWind() {
  return (
    <div className="pass-wind" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={i}
          style={{
            left: 32 + ((i * 47) % 84) + '%',
            animationDuration: 12 + (i % 5) * 3 + 's',
            animationDelay: -i * 3.75 + 's',
          }}
        >
          <svg
            viewBox="0 0 36 32"
            style={{ width: 9 + ((i * 13) % 24) + 'px', animationDuration: 3 + (i % 4) + 's' }}
          >
            <path
              fill={i % 2 ? '#982419' : '#c23520'}
              d="M16 25L4 24L9 22L0 15L11 17L5 6L16 13L20 0L23 13L34 8L27 18L36 17L20 25L13 32Z"
            />
          </svg>
        </span>
      ))}
    </div>
  );
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedRun,
  settings,
  meta,
  onStartNewRun,
  onContinueRun,
  onOpenTraining,
  onOpenCodex,
  onUpdateSettings,
}) => {
  const save = savedRun?.active && savedRun.outcome === 'ongoing' ? savedRun : null;
  const [page, setPage] = useState<Page>('home');
  const [seed, setSeed] = useState('');
  const [tier, setTier] = useState(0);
  const [selected, setSelected] = useState(0);
  const current = ASCENSION_MODIFIERS[tier];
  const root = useRef<HTMLElement>(null);
  const home = page === 'home';
  const beforeControls = useRef<Page>('home');
  const back = () =>
    setPage(page === 'controls' ? beforeControls.current : page === 'replace' ? 'expedition' : 'home');
  const toggleControls = () => {
    if (page === 'controls') return back();
    beforeControls.current = page;
    setPage('controls');
  };
  const start = () => onStartNewRun(Number(seed) || undefined, tier);
  const menu = [
    ...(save ? [{ id: 'resume', label: 'Resume Run', action: onContinueRun } as const] : []),
    { id: 'journey', label: 'New Expedition', action: () => setPage('expedition') },
    { id: 'training', label: 'Training Arena', action: onOpenTraining },
    { id: 'codex', label: 'Codex & History', action: onOpenCodex },
    { id: 'settings', label: 'Settings', action: () => setPage('settings') },
  ] as const;

  useEffect(() => {
    const el = root.current!;
    const focus =
      el.querySelector<HTMLElement>('[data-initial]') ?? el.querySelector<HTMLElement>('.pass-back');
    focus?.focus({ preventScroll: true });
    el.scrollTop = 0;
    function navigate(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape' && page !== 'home') {
        e.preventDefault();
        back();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const row = document.activeElement?.closest('.pass-setting,.pass-tiers');
        if (!row) return;
        const options = Array.from(row.querySelectorAll<HTMLButtonElement>('button:enabled'));
        const index = options.indexOf(document.activeElement as HTMLButtonElement);
        if (index === -1) return;
        e.preventDefault();
        const next = options[(index + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length];
        next.focus();
        next.click();
        return;
      }
      if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
      const choices = Array.from(
        el.querySelectorAll<HTMLElement>(
          page === 'home' ? 'nav button' : 'section button:enabled, section input',
        ),
      );
      if (!choices.length) return;
      e.preventDefault();
      const index = choices.indexOf(document.activeElement as HTMLElement);
      const next =
        index < 0
          ? e.key === 'ArrowDown'
            ? 0
            : choices.length - 1
          : (index + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
      choices[next].focus();
    }
    window.addEventListener('keydown', navigate);
    return () => window.removeEventListener('keydown', navigate);
  }, [page]);

  const record = save && (
    <span
      className="pass-record"
      title={'Seed #' + save.seed + ' · ' + save.map.completedNodeIds.length + ' cleared'}
    >
      {save.map.chapter ? chapterNames[save.map.chapter - 1] : 'Mountain Sect'} · {save.player.hp}/
      {save.player.maxHp} HP · A{save.ascensionLevel ?? 0}
    </span>
  );

  const setting = (
    label: string,
    values: readonly string[],
    value: string,
    set: (option: string) => void,
  ) => (
    <div className="pass-setting" role="group" aria-label={label}>
      <span>{label}</span>
      <div>
        {values.map((v) => (
          <button type="button" key={v} aria-pressed={v === value} onClick={() => set(v)}>
            {v}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <main
      className="ink-pass"
      ref={root}
      data-home={home}
      onClickCapture={(e) => {
        if ((e.target as Element).closest('button:not([data-launch])')) {
          soundEngine.unlockAndStartAmbient();
          soundEngine.playUiClick();
        }
      }}
    >
      <div className="pass-art" aria-hidden="true" />
      <AutumnWind />
      <div className="pass-layout">
        {home ? (
          <div className="pass-home">
            <h1 aria-label="Jianghu Obscura">
              <img src="/assets/jianghu.svg" alt="Jianghu" draggable={false} />
              <span>Obscura</span>
            </h1>
            <nav aria-label="Main menu">
              {menu.map(({ id, label, action }, i) => (
                <button
                  type="button"
                  key={id}
                  data-initial={i === selected ? '' : undefined}
                  data-launch={id === 'training' || id === 'resume' ? '' : undefined}
                  data-selected={selected === i}
                  onFocus={() => setSelected(i)}
                  onPointerMove={(e) => {
                    if (e.pointerType === 'mouse' && document.activeElement !== e.currentTarget)
                      e.currentTarget.focus({ preventScroll: true });
                  }}
                  onClick={action}
                >
                  <Emblem id={id} />
                  <span>
                    {label}
                    {id === 'resume' && record}
                  </span>
                  <i aria-hidden="true" />
                </button>
              ))}
            </nav>
          </div>
        ) : (
          <section className="pass-sheet" key={page}>
            <button className="pass-back" onClick={back}>
              <ArrowLeft size={18} /> Back <kbd>Esc</kbd>
            </button>
            <h2>
              {
                {
                  expedition: 'New Expedition',
                  replace: 'Replace this run?',
                  settings: 'Settings',
                  controls: 'Combat Controls',
                }[page]
              }
            </h2>
            {page === 'expedition' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (save) setPage('replace');
                  else start();
                }}
              >
                <label htmlFor="expedition-seed">
                  Expedition seed <small>Optional</small>
                </label>
                <div className="pass-seed">
                  <input
                    id="expedition-seed"
                    inputMode="numeric"
                    placeholder="Random"
                    maxLength={7}
                    value={seed}
                    onChange={(e) => setSeed(e.target.value.replace(/\D/g, ''))}
                  />
                  <button
                    type="button"
                    aria-label="Generate random seed"
                    onClick={() => setSeed(String(Math.floor(100000 + Math.random() * 900000)))}
                  >
                    <Dices size={21} />
                  </button>
                </div>
                <fieldset>
                  <legend>
                    Ascension{' '}
                    <small>
                      {meta.ascensionUnlocked === 0
                        ? 'Win to unlock higher tiers'
                        : 'Tier ' + meta.ascensionUnlocked + ' unlocked'}
                    </small>
                  </legend>
                  <div className="pass-tiers">
                    {ASCENSION_MODIFIERS.map(({ level, summary }) => {
                      const locked = level > meta.ascensionUnlocked;
                      return (
                        <button
                          key={level}
                          type="button"
                          disabled={locked}
                          aria-pressed={tier === level}
                          title={locked ? 'Complete the previous ascension to unlock' : summary}
                          onClick={() => setTier(level)}
                        >
                          {locked && <Lock size={13} />} {['0', 'I', 'II', 'III'][level]}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <p aria-live="polite">
                  <strong>{current.name}</strong>
                  {current.summary}
                </p>
                <button
                  type="submit"
                  data-launch={save ? undefined : ''}
                  className="pass-action"
                  data-initial
                >
                  Begin Expedition <ArrowRight size={22} />
                </button>
              </form>
            )}
            {page === 'replace' && save && (
              <>
                <p>
                  <strong>
                    Seed #{save.seed} · {save.map.completedNodeIds.length} cleared
                  </strong>
                  {record}
                </p>
                <p>
                  Starting over will erase this expedition. Your codex and unlocked ascensions will stay.
                </p>
                <button className="pass-action" data-launch onClick={start}>
                  Replace &amp; begin <ArrowRight size={22} />
                </button>
                <button
                  className="pass-keep"
                  data-initial
                  onClick={() => {
                    setSelected(0);
                    setPage('home');
                  }}
                >
                  Keep current run
                </button>
              </>
            )}
            {page === 'settings' && (
              <>
                {setting('Graphics', ['low', 'medium', 'high'], settings.graphicsQuality, (option) =>
                  onUpdateSettings({ graphicsQuality: option as AppSettings['graphicsQuality'] }),
                )}
                {setting('Battle speed', ['1×', '1.5×', '2×'], settings.animationSpeed + '×', (option) =>
                  onUpdateSettings({ animationSpeed: parseFloat(option) as AppSettings['animationSpeed'] }),
                )}
                {setting('Sound', ['on', 'off'], settings.muted ? 'off' : 'on', (option) =>
                  onUpdateSettings({ muted: option === 'off' }),
                )}
                {setting('Performance stats', ['on', 'off'], settings.showDebug ? 'on' : 'off', (option) =>
                  onUpdateSettings({ showDebug: option === 'on' }),
                )}
                <button className="pass-action" onClick={back}>
                  <Check size={20} /> Done
                </button>
              </>
            )}
            {page === 'controls' && (
              <dl>
                {controls.map(([key, action]) => (
                  <div key={key}>
                    <dt>{action}</dt>
                    <dd>
                      <kbd>{key}</kbd>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        )}
        <footer>
          <div className="pass-hints">
            <kbd>↑</kbd>
            <kbd>↓</kbd> Navigate <kbd>Enter</kbd> Select
          </div>
          <div className="pass-tools">
            <button onClick={toggleControls}>
              <Keyboard size={20} />
              {page === 'controls' ? 'Return' : 'Controls'}
            </button>
            <button
              aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
              onClick={() => onUpdateSettings({ muted: !settings.muted })}
            >
              {settings.muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
};
