import React from 'react';
import type { PerfMetrics } from '../game/types';

interface PerfDebugOverlayProps {
  metrics: PerfMetrics;
  quality: string;
  fastMode: boolean;
}

export const PerfDebugOverlay: React.FC<PerfDebugOverlayProps> = ({
  metrics,
  quality,
  fastMode,
}) => {
  return (
    <div className="pointer-events-none fixed top-14 right-4 z-50 border border-[#cbb06a]/30 bg-[#080b0f]/92 px-3 py-2 text-[11px] font-mono-tabular text-[#d5cec2]">
      <div className="flex items-center justify-between gap-4 border-b border-[#cbb06a]/20 pb-1 mb-1">
        <span className="text-[#cbb06a] font-semibold">Performance</span>
        <span className="text-[#82bec9]">{metrics.fps} FPS</span>
      </div>
      <div className="space-y-0.5 text-[#a69f93]">
        <div>Triangles: {metrics.triangles.toLocaleString()}</div>
        <div>Draw Calls: {metrics.drawCalls}</div>
        <div>Quality: {quality} · Fast: {fastMode ? 'On' : 'Off'}</div>
        <div className="max-w-[220px] truncate text-[#e8dfd0]">{metrics.activeClips}</div>
      </div>
    </div>
  );
};
