import React, { useEffect, useRef } from 'react';
import { ScrollText, X } from 'lucide-react';
import type { CombatLogEntry } from '../game/types';

interface CombatLogPanelProps {
  entries: CombatLogEntry[];
  open: boolean;
  onToggle: () => void;
}

const TONE_CLASS: Record<CombatLogEntry['tone'], string> = {
  player: 'text-[#efe5ce]',
  enemy: 'text-[#e89fa6]',
  parry: 'text-[#f2d68d]',
  dodge: 'text-[#9bd4c7]',
  resonance: 'text-[#d9a4f5]',
  status: 'text-[#e2a973]',
  relic: 'text-[#d9be76]',
  execute: 'text-[#ff9c92] font-semibold',
  system: 'text-[#a39a88]',
};

export const CombatLogPanel: React.FC<CombatLogPanelProps> = ({ entries, open, onToggle }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [entries.length, open]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="battle-record pointer-events-auto flex items-center gap-1.5 border border-[#cbb06a]/38 bg-[#0e0c0b]/86 hover:bg-[#1a1612]/92 hover:border-[#cbb06a]/70 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#e5ca87] transition-colors cursor-pointer"
        title="Open Combat Log"
      >
        <ScrollText className="w-3.5 h-3.5" />
        <span>Log</span>
        {entries.length > 0 && (
          <span className="text-[9px] text-[#9e947f] tabular-nums">{entries.length}</span>
        )}
      </button>
    );
  }

  return (
    <div className="pointer-events-auto w-[285px] max-w-[82vw] border border-[#cbb06a]/45 bg-[#0c0a09]/92 shadow-[0_14px_34px_rgba(0,0,0,0.72)]">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#cbb06a]/25">
        <span className="flex items-center gap-1.5 font-serif-title text-[11px] uppercase tracking-[0.2em] text-[#e5ca87]">
          <ScrollText className="w-3.5 h-3.5" />
          Combat Chronicle
        </span>
        <button
          type="button"
          onClick={onToggle}
          className="text-[#9e947f] hover:text-[#f4ebd8] cursor-pointer p-0.5"
          title="Collapse Log"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="max-h-[190px] overflow-y-auto px-3 py-2 space-y-1 text-[11px] leading-[1.35]">
        {entries.length === 0 ? (
          <p className="text-[#8a806f] italic text-[10px]">No exchanges recorded yet.</p>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="flex items-start gap-2">
              <span className="text-[9px] text-[#7c7362] tabular-nums shrink-0 mt-0.5">
                T{entry.turn}
              </span>
              <span className={TONE_CLASS[entry.tone]}>{entry.text}</span>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
};
