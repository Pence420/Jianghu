import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { BookOpen, FlaskRound, Gem, Shield, Flame, Swords } from 'lucide-react';
import './folio.css';

const symbols = {
  relic: Gem,
  accessory: Gem,
  armor: Shield,
  weapon: Swords,
  equipment: Swords,
  attribute: Shield,
  consumable: FlaskRound,
  passive: Flame,
  martial_art: BookOpen,
};
export type StampKind = keyof typeof symbols;
export function ItemStamp({ kind }: { kind: StampKind }) {
  const Icon = symbols[kind];
  return (
    <span aria-hidden="true" className="item-stamp" data-kind={kind}>
      <Icon strokeWidth={1.55} />
    </span>
  );
}

export function Folio({
  type,
  side,
  tools,
  children,
  onClose,
}: { side: ReactNode; tools: ReactNode; children: ReactNode } & (
  | { type: 'merchant'; onClose?: never }
  | { type: 'profile'; onClose: () => void }
)) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector<HTMLButtonElement>('nav button[aria-pressed=true]')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={'folio ' + type}
      aria-label={type === 'merchant' ? 'Mountain Sect Peddler' : 'Martial Profile & Meridians'}
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
    >
      <aside>
        <div className="folio-print" />
        <div className="folio-bio">{side}</div>
      </aside>
      <section className="folio-sheet">
        <header>{tools}</header>
        {children}
      </section>
    </dialog>
  );
}
