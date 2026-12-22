import { memo, useLayoutEffect, useRef } from 'react';
import { cast, samplePose, type Fighter } from '../game/spriteMotion';
import { drawFighter } from '../game/spriteArt';

// Keep the eyes centered across high and crouched stances, even in the small timeline.
export const FighterPortrait = memo(function FighterPortrait({
  id,
  phase2 = false,
  phase3 = false,
}: {
  id: Fighter;
  phase2?: boolean;
  phase3?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = canvas.current!.getContext('2d')!;
    const { weapon, light, shade } = cast[id];
    const pose = samplePose(id, weapon, 'combat_idle', 0, 1.35);
    const angle = (pose.lean * Math.PI) / 180;
    const hero = id === 'player';
    const sky = c.createLinearGradient(0, 0, 0, 192);
    sky.addColorStop(0, shade);
    sky.addColorStop(0.6, light);
    sky.addColorStop(1, '#101824');
    c.fillStyle = sky;
    c.fillRect(0, 0, 192, 192);
    c.fillStyle = '#fff0b78c';
    c.beginPath();
    c.arc(96, 96, 76, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.translate(96, 92);
    c.scale(hero ? 2.6 : -2.85, hero ? 2.6 : 2.85);
    c.translate(-pose.x - 70 * Math.sin(angle), -pose.y + 70 * Math.cos(angle));
    drawFighter(c, id, weapon, pose, 1.35, phase2, phase2 ? 1 : 0, phase3 ? 1 : 0);
    c.restore();
  }, [id, phase2, phase3]);
  return (
    <span className="fighter-seal" aria-hidden="true">
      <canvas ref={canvas} width="192" height="192" />
    </span>
  );
});
