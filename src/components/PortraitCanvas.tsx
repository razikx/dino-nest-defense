import { useEffect, useRef } from 'react';
import {
  drawAmberGem,
  drawCritter,
  drawGoldenEgg,
  drawHeroDino,
  drawSillyHat,
} from '../game/drawCharacters';
import type { EnemyId, HatId, TowerId, TowerLevel } from '../game/types';

type PortraitProps =
  | { kind: 'dino'; id: TowerId; level?: TowerLevel; hat?: HatId | null; size?: number; className?: string }
  | { kind: 'critter'; id: EnemyId; size?: number; className?: string }
  | { kind: 'hat'; id: HatId; size?: number; className?: string }
  | { kind: 'egg'; mood?: 'calm' | 'nervous' | 'cheer'; size?: number; className?: string }
  | { kind: 'gem'; size?: number; className?: string };

export function PortraitCanvas(props: PortraitProps) {
  const size = props.size ?? 48;
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;

    if (props.kind === 'dino') {
      ctx.save();
      ctx.translate(cx, cy + size * 0.08);
      drawHeroDino(ctx, props.id, props.level ?? 1, size * 0.34, {
        hat: props.hat ?? null,
      });
      ctx.restore();
    } else if (props.kind === 'critter') {
      ctx.save();
      ctx.translate(cx, cy + size * 0.02);
      drawCritter(ctx, props.id, size * 0.32, { flyingOffset: false });
      ctx.restore();
    } else if (props.kind === 'hat') {
      ctx.save();
      ctx.translate(cx, cy + size * 0.34);
      drawSillyHat(ctx, props.id, size * 0.44, 0);
      ctx.restore();
    } else if (props.kind === 'egg') {
      drawGoldenEgg(ctx, cx, cy + 1, size * 0.38, props.mood ?? 'calm', 0);
    } else if (props.kind === 'gem') {
      drawAmberGem(ctx, cx, cy, size * 0.38, 0);
    }
  }, [props, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size, display: 'block', background: 'transparent' }}
      className={props.className}
      aria-hidden="true"
    />
  );
}
