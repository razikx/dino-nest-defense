import { drawRoundRect } from '../canvasPaths';
import { drawAmberGem, drawCritter, drawSillyHat } from '../drawCharacters';
import type { GameMode, HatId, Vec2 } from '../types';
import {
  BARRICADE_LEAP_DURATION,
  HERO_ATTACK_RANGE,
  PAD_CALLOUT_RADIUS,
  PAD_DWELL_MOVING,
  PAD_DWELL_STOPPED,
  PAD_STOPPED_SPEED_THRESHOLD,
  HERO_MAGNET_SUNNY,
  HERO_MAGNET_VOLCANO,
  WORLD_H,
  WORLD_W,
} from './constants';
import { getNextPadCost, getRemainingPadCost, isUnchosenOutpost } from './buildPads';
import type {
  BuildPadState,
  CoinArcEntity,
  CoinEntity,
  DangerLaneSummary,
  HeroState,
  JoystickVisual,
  PackFloatingText,
  PackParticle,
  PackProjectile,
  PackUnit,
  SiegePhase,
  SwarmInvader,
  ValleyDef,
} from './types';

export interface CameraTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  cssW: number;
  cssH: number;
}

export interface PackRushRenderState {
  valley: ValleyDef;
  mode: GameMode;
  time: number;
  siegePhase: SiegePhase;
  sunsetBlend: number;
  paydayFlash: number;
  shakeTimer: number;
  amber: number;
  nestLevel: 1 | 2 | 3;
  equippedHat: HatId | null;
  hero: HeroState;
  pads: BuildPadState[];
  packUnits: PackUnit[];
  invaders: SwarmInvader[];
  coins: CoinEntity[];
  coinArcs: CoinArcEntity[];
  projectiles: PackProjectile[];
  particles: PackParticle[];
  floatingTexts: PackFloatingText[];
  dangerLanes: DangerLaneSummary[];
  nextWaveLaneIds: number[];
  joystick: JoystickVisual;
  rallyStoneProgress: number;
}

export class PackRushRenderer {
  private camX = WORLD_W * 0.5;
  private camY = WORLD_H * 0.5;
  private initialized = false;
  camera: CameraTransform = { scale: 1, offsetX: 0, offsetY: 0, cssW: 1280, cssH: 720 };

  resetCamera(x: number, y: number): void {
    this.camX = x;
    this.camY = y;
    this.initialized = true;
  }

  screenToWorld(clientX: number, clientY: number, rect: DOMRect): Vec2 {
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { scale, offsetX, offsetY } = this.camera;
    return {
      x: (sx - offsetX) / Math.max(0.01, scale),
      y: (sy - offsetY) / Math.max(0.01, scale),
    };
  }

  updateCamera(hero: HeroState, cssW: number, cssH: number, dt: number): void {
    const safeW = Math.max(320, cssW);
    const safeH = Math.max(240, cssH);
    const overviewScale = Math.min(safeW / WORLD_W, safeH / WORLD_H);
    const isOverview = safeW >= 900 || overviewScale >= 0.62;

    let scale: number;
    let targetX: number;
    let targetY: number;

    if (isOverview) {
      scale = overviewScale;
      // Subtle ±3% pan bias toward the Alpha Hero on iPad/Desktop.
      targetX = WORLD_W * 0.5 + (hero.x - WORLD_W * 0.5) * 0.06;
      targetY = WORLD_H * 0.5 + (hero.y - WORLD_H * 0.5) * 0.06;
    } else {
      scale = Math.max(overviewScale, 0.72);
      targetX = hero.x;
      targetY = hero.y;
    }

    if (!this.initialized) {
      this.camX = targetX;
      this.camY = targetY;
      this.initialized = true;
    } else {
      const alpha = 1 - Math.exp(-8 * Math.min(0.05, dt));
      this.camX += (targetX - this.camX) * alpha;
      this.camY += (targetY - this.camY) * alpha;
    }

    const halfViewW = safeW / (2 * scale);
    const halfViewH = safeH / (2 * scale);
    if (halfViewW * 2 >= WORLD_W) {
      this.camX = WORLD_W * 0.5;
    } else {
      this.camX = Math.max(halfViewW, Math.min(WORLD_W - halfViewW, this.camX));
    }
    if (halfViewH * 2 >= WORLD_H) {
      this.camY = WORLD_H * 0.5;
    } else {
      this.camY = Math.max(halfViewH, Math.min(WORLD_H - halfViewH, this.camY));
    }

    this.camera = {
      scale,
      offsetX: safeW * 0.5 - this.camX * scale,
      offsetY: safeH * 0.5 - this.camY * scale,
      cssW: safeW,
      cssH: safeH,
    };
  }

  render(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    const { cssW, cssH, scale, offsetX, offsetY } = this.camera;
    ctx.clearRect(0, 0, cssW, cssH);

    // Subtle valley backdrop behind letterbox edges.
    const pal = state.valley.palette;
    ctx.fillStyle =
      pal === 'crater'
        ? '#1E293B'
        : pal === 'basin'
          ? '#065F46'
          : pal === 'glacier'
            ? '#0C4A6E'
            : pal === 'swamp'
              ? '#365314'
              : '#166534';
    ctx.fillRect(0, 0, cssW, cssH);

    const shakeX = state.shakeTimer > 0 ? (Math.random() - 0.5) * 9 : 0;
    const shakeY = state.shakeTimer > 0 ? (Math.random() - 0.5) * 9 : 0;

    ctx.save();
    ctx.translate(offsetX + shakeX, offsetY + shakeY);
    ctx.scale(scale, scale);

    this.drawTerrain(ctx, state);
    this.drawRallyStone(ctx, state);
    this.drawPads(ctx, state);
    this.drawCoins(ctx, state);
    this.drawCoinArcs(ctx, state);
    this.drawUnitsSorted(ctx, state);
    this.drawProjectiles(ctx, state);
    this.drawParticles(ctx, state);
    this.drawFloatingTexts(ctx, state);
    this.drawTapTargetRing(ctx, state.hero);
    this.drawAtmosphere(ctx, state);

    ctx.restore();

    // Screen-space HUD overlays on canvas: Pad Callout Pill, Edge-pinned Danger Arrows & Floating Joystick.
    this.drawPadCalloutPill(ctx, state);
    this.drawDangerArrows(ctx, state);
    this.drawJoystick(ctx, state.joystick);
  }

  private drawTerrain(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    const { valley, time } = state;
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    if (valley.palette === 'clover') {
      grad.addColorStop(0, '#4ADE80');
      grad.addColorStop(1, '#22C55E');
    } else if (valley.palette === 'basin') {
      grad.addColorStop(0, '#34D399');
      grad.addColorStop(1, '#10B981');
    } else if (valley.palette === 'glacier') {
      grad.addColorStop(0, '#DCEBFF');
      grad.addColorStop(1, '#BFD9FA');
    } else if (valley.palette === 'swamp') {
      grad.addColorStop(0, '#4D7C0F');
      grad.addColorStop(1, '#3F6212');
    } else {
      grad.addColorStop(0, '#334155');
      grad.addColorStop(1, '#1E293B');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Subtle biome ground accents (ice crevices, bog pools, clover patches).
    if (valley.palette === 'glacier') {
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(140, 160);
      ctx.lineTo(240, 210);
      ctx.lineTo(190, 270);
      ctx.moveTo(1160, 620);
      ctx.lineTo(1260, 680);
      ctx.lineTo(1210, 740);
      ctx.stroke();
      ctx.restore();
    } else if (valley.palette === 'swamp') {
      ctx.save();
      const bogSpots = [
        { x: 210, y: 220, rx: 58, ry: 34 },
        { x: 1180, y: 250, rx: 54, ry: 32 },
        { x: 240, y: 710, rx: 62, ry: 36 },
        { x: 1160, y: 720, rx: 56, ry: 30 },
      ];
      for (let i = 0; i < bogSpots.length; i++) {
        const b = bogSpots[i];
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(13, 148, 136, 0.42)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(b.x - 14, b.y - 4, 8, 0.3, Math.PI * 2 - 0.3);
        ctx.lineTo(b.x - 14, b.y - 4);
        ctx.fillStyle = '#84CC16';
        ctx.fill();
      }
      ctx.restore();
    }

    // Soft approach trails along lanes so kids read attack routes instantly.
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle =
      valley.palette === 'crater'
        ? 'rgba(100, 116, 139, 0.45)'
        : valley.palette === 'glacier'
          ? 'rgba(56, 189, 248, 0.32)'
          : valley.palette === 'swamp'
            ? 'rgba(161, 98, 7, 0.48)'
            : 'rgba(231, 200, 145, 0.58)';
    ctx.lineWidth = 68;
    for (let i = 0; i < valley.lanes.length; i++) {
      const lane = valley.lanes[i];
      ctx.beginPath();
      ctx.moveTo(lane.entryPos.x, lane.entryPos.y);
      for (let j = 0; j < lane.waypoints.length; j++) {
        ctx.lineTo(lane.waypoints[j].x, lane.waypoints[j].y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Obstacles: rocks, river segments, and magma vents.
    for (let i = 0; i < valley.obstacles.length; i++) {
      const obs = valley.obstacles[i];
      if (obs.visual === 'river' && obs.w && obs.h) {
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(obs.x, obs.y + 6, obs.w, obs.h - 12);
        // Sparkling water ripples
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
        ctx.lineWidth = 3;
        const shift = (time * 32) % 48;
        for (let rx = obs.x + 12 + shift; rx < obs.x + obs.w - 18; rx += 48) {
          ctx.beginPath();
          ctx.moveTo(rx, obs.y + 20);
          ctx.lineTo(rx + 18, obs.y + 20);
          ctx.moveTo(rx - 8, obs.y + 42);
          ctx.lineTo(rx + 12, obs.y + 42);
          ctx.stroke();
        }
      } else if (obs.kind === 'circle' && obs.r) {
        if (obs.visual === 'vent') {
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
          ctx.fillStyle = '#475569';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#1E293B';
          ctx.stroke();

          const pulse = 0.72 + Math.sin(time * 4 + obs.x) * 0.14;
          const lavaGrad = ctx.createRadialGradient(obs.x, obs.y, 4, obs.x, obs.y, obs.r * 0.68);
          lavaGrad.addColorStop(0, '#FACC15');
          lavaGrad.addColorStop(0.55, '#F97316');
          lavaGrad.addColorStop(1, 'rgba(185, 28, 28, 0.85)');
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.r * 0.62 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = lavaGrad;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(obs.x, obs.y + 6, obs.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
          ctx.fillStyle =
            valley.palette === 'glacier'
              ? '#7DD3FC'
              : valley.palette === 'swamp'
                ? '#44403C'
                : valley.palette === 'crater'
                  ? '#0F172A'
                  : '#78716C';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle =
            valley.palette === 'glacier'
              ? '#0369A1'
              : valley.palette === 'swamp'
                ? '#84CC16'
                : valley.palette === 'crater'
                  ? '#475569'
                  : '#44403C';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(obs.x - obs.r * 0.22, obs.y - obs.r * 0.22, obs.r * 0.52, 0, Math.PI * 2);
          ctx.fillStyle =
            valley.palette === 'glacier'
              ? 'rgba(224, 242, 254, 0.65)'
              : valley.palette === 'swamp'
                ? 'rgba(45, 212, 191, 0.38)'
                : 'rgba(231, 229, 228, 0.35)';
          ctx.fill();
        }
      }
    }

    // Wooden bridges on Twin-Bridge Basin.
    for (let i = 0; i < valley.bridges.length; i++) {
      const b = valley.bridges[i];
      ctx.fillStyle = '#92400E';
      drawRoundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.fillStyle = '#B45309';
      drawRoundRect(ctx, b.x + 6, b.y + 4, b.w - 12, b.h - 8, 6);
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.5;
      for (let py = b.y + 12; py < b.y + b.h - 8; py += 14) {
        ctx.beginPath();
        ctx.moveTo(b.x + 8, py);
        ctx.lineTo(b.x + b.w - 8, py);
        ctx.stroke();
      }
    }

    // World cliff rim frame.
    ctx.strokeStyle =
      valley.palette === 'crater'
        ? '#64748B'
        : valley.palette === 'glacier'
          ? '#0284C7'
          : valley.palette === 'swamp'
            ? '#365314'
            : '#57534E';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, WORLD_W - 10, WORLD_H - 10);
  }

  private drawRallyStone(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    if (state.siegePhase === 'SIEGE') return;
    const { x, y } = state.valley.rallyStonePos;
    const pulse = 1 + Math.sin(state.time * 4) * 0.06;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);

    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#22C55E';
    ctx.stroke();

    // Small horn glyph in stone center
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.lineTo(8, -8);
    ctx.lineTo(8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (state.rallyStoneProgress > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.rallyStoneProgress);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPads(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    const { pads, siegePhase, nextWaveLaneIds, amber, time } = state;

    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      const nextCost = getNextPadCost(pad);
      const remaining = getRemainingPadCost(pad);
      const affordable = remaining !== null && amber >= remaining;

      // Smart Prep-Phase Pad Glow: highlight affordable pads defending the next wave's lanes.
      const isSmartPrepGlow =
        siegePhase !== 'SIEGE' &&
        affordable &&
        pad.kind !== 'nest' &&
        pad.laneIds.some((lid) => nextWaveLaneIds.includes(lid));

      ctx.save();
      ctx.translate(pad.x, pad.y);

      if (isSmartPrepGlow) {
        const breath = 0.5 + 0.5 * Math.sin(time * Math.PI * 3.6);
        const haloR = pad.radius + 8 + breath * 10;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(250, 204, 21, ${(0.18 + breath * 0.24).toFixed(2)})`;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FACC15';
        ctx.stroke();
      }

      if (pad.status === 'LOCKED') {
        ctx.beginPath();
        ctx.arc(0, 0, pad.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(30, 41, 59, 0.28)';
        ctx.fill();
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.stroke();
        ctx.setLineDash([]);

        this.drawCostPill(ctx, 0, pad.radius * 0.2, `🥚 Lv.${pad.unlockNestLevel}`, '#334155', '#CBD5E1');
        ctx.restore();
        continue;
      }

      if (pad.status === 'EMPTY') {
        const isGlacier = state.valley.palette === 'glacier';
        // Recessed stone foundation + Clear Ground Rune + Amber cost pill
        ctx.beginPath();
        ctx.arc(0, 0, pad.radius, 0, Math.PI * 2);
        ctx.fillStyle = isGlacier ? 'rgba(100, 116, 139, 0.68)' : 'rgba(255, 251, 235, 0.26)';
        ctx.fill();
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = affordable ? '#FACC15' : isGlacier ? '#334155' : '#FEF3C7';
        ctx.stroke();
        ctx.setLineDash([]);

        if (isUnchosenOutpost(pad)) {
          this.drawOutpostBuilderRune(ctx, pad.radius);
        } else {
          this.drawGroundRune(ctx, pad.kind, pad.radius);
        }
      } else {
        // Build pop-in (0.4 -> 1.15 -> 1.0) or Spawn burst bounce (1.0 -> 1.12 -> 1.0)
        let popScale = 1;
        if (pad.spawnFlashTimer > 0) {
          const p = 1 - pad.spawnFlashTimer / 0.14;
          popScale = 1 + Math.sin(p * Math.PI) * 0.12;
        } else if (pad.popTimer > 0) {
          const p = 1 - pad.popTimer / 0.24;
          popScale = p < 0.65 ? 0.4 + (p / 0.65) * 0.75 : 1.15 - ((p - 0.65) / 0.35) * 0.15;
        }
        ctx.save();
        ctx.scale(popScale, popScale);
        if (pad.status === 'DESTROYED') {
          this.drawDestroyedRubble(ctx, pad.radius);
        } else {
          this.drawBuiltStructure(ctx, pad, time);
        }
        ctx.restore();

        // Building HP bar when damaged
        if (pad.status === 'BUILT' && pad.kind !== 'nest' && pad.hp < pad.maxHp) {
          const bw = pad.radius * 1.5;
          const bh = 6;
          const ratio = Math.max(0, pad.hp / Math.max(1, pad.maxHp));
          ctx.fillStyle = '#1C1917';
          drawRoundRect(ctx, -bw / 2, -pad.radius - 14, bw, bh, 3);
          ctx.fill();
          ctx.fillStyle = ratio > 0.5 ? '#22C55E' : ratio > 0.25 ? '#FACC15' : '#EF4444';
          drawRoundRect(ctx, -bw / 2 + 1, -pad.radius - 13, Math.max(0, (bw - 2) * ratio), bh - 2, 2);
          ctx.fill();
        }

        // Continuous Soldier Spawn-Timer Ring on Main Nest (r=42) & built Dino Caves (r=18)
        if (
          state.siegePhase === 'SIEGE' &&
          pad.status === 'BUILT' &&
          (pad.kind === 'nest' || pad.kind === 'cave') &&
          pad.spawnInterval > 0
        ) {
          const frac = Math.min(1, Math.max(0, pad.spawnTimer / pad.spawnInterval));
          const isFlashing = pad.spawnFlashTimer > 0;
          const ringR = pad.kind === 'nest' ? 42 : 18;
          const ringY = pad.kind === 'nest' ? 0 : -pad.radius - 20;
          ctx.save();
          ctx.translate(0, ringY);
          ctx.beginPath();
          ctx.arc(0, 0, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(28, 25, 23, 0.45)';
          ctx.lineWidth = 4;
          ctx.stroke();

          if (frac > 0.01 || isFlashing) {
            ctx.beginPath();
            ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (isFlashing ? 1 : frac));
            ctx.strokeStyle = isFlashing ? '#FFFFFF' : frac > 0.75 ? '#FACC15' : '#4ADE80';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // "Locking in" dwell ring: fills clockwise while the Hero lingers before coins drain.
      if (nextCost !== null && !pad.dwellLocked && pad.dwellTimer > 0) {
        const heroSpeed = Math.hypot(state.hero.vx, state.hero.vy);
        const required = heroSpeed < PAD_STOPPED_SPEED_THRESHOLD ? PAD_DWELL_STOPPED : PAD_DWELL_MOVING;
        const frac = Math.min(1, pad.dwellTimer / required);
        const ringR = pad.radius + 9;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 251, 235, 0.4)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Step-to-Build radial progress ring when coins are banked
      if (nextCost !== null && pad.paidCoins > 0) {
        const progress = Math.min(1, pad.paidCoins / Math.max(1, nextCost));
        ctx.beginPath();
        ctx.arc(0, 0, pad.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.strokeStyle = '#22C55E';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Cost pill for Empty or Upgradeable pads
      if (remaining !== null) {
        const label =
          pad.status === 'EMPTY' ? (isUnchosenOutpost(pad) ? `${remaining}+` : `${remaining}`) : `⬆ ${remaining}`;
        const bg = affordable ? '#78350F' : 'rgba(68, 64, 60, 0.85)';
        const fg = affordable ? '#FEF08A' : '#E7E5E4';
        this.drawCostPill(ctx, 0, pad.radius + 6, label, bg, fg, true);
      }

      ctx.restore();
    }
  }


  /** Generic unchosen Outpost rune: hammer + 3 builder dots. */
  private drawOutpostBuilderRune(ctx: CanvasRenderingContext2D, r: number): void {
    ctx.save();
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2;
    // Hammer handle + head
    ctx.save();
    ctx.rotate(-Math.PI / 4);
    drawRoundRect(ctx, -2.5, -4, 5, 20, 2);
    ctx.fill();
    ctx.stroke();
    drawRoundRect(ctx, -11, -12, 22, 9, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // 3 builder dots along the bottom
    ctx.fillStyle = '#FACC15';
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.arc(dx, r * 0.62, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGroundRune(ctx: CanvasRenderingContext2D, kind: BuildPadState['kind'], r: number): void {
    ctx.save();
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2;

    if (kind === 'cave') {
      // Prehistoric cave arch + 2 tiny glowing eyes
      ctx.beginPath();
      ctx.arc(0, 4, r * 0.46, Math.PI, 0);
      ctx.lineTo(r * 0.46, r * 0.34);
      ctx.lineTo(-r * 0.46, r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.arc(0, 6, r * 0.28, Math.PI, 0);
      ctx.lineTo(r * 0.28, r * 0.34);
      ctx.lineTo(-r * 0.28, r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-5, 3, 2.3, 0, Math.PI * 2);
      ctx.arc(5, 3, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'ptero_tower') {
      // Swept feather-arrow & perch crossbar
      ctx.beginPath();
      ctx.moveTo(-12, 10);
      ctx.lineTo(10, -10);
      ctx.lineTo(12, -2);
      ctx.lineTo(-4, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.lineTo(10, 6);
      ctx.stroke();
    } else if (kind === 'stego_slinger') {
      // Round melon-boulder in curved sling cup
      ctx.beginPath();
      ctx.arc(0, -3, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 4, 13, 0.2, Math.PI - 0.2);
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (kind === 'barricade') {
      // 3 palisade logs bound by a crossbar
      for (const lx of [-9, 0, 9]) {
        drawRoundRect(ctx, lx - 3, -11, 6, 22, 2);
        ctx.fill();
        ctx.stroke();
      }
      drawRoundRect(ctx, -13, -3, 26, 6, 2);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'berry_patch') {
      // Leaf bush dotted with 3 golden berries
      ctx.beginPath();
      ctx.arc(-7, 2, 8, 0, Math.PI * 2);
      ctx.arc(7, 2, 8, 0, Math.PI * 2);
      ctx.arc(0, -5, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      for (const [bx, by] of [
        [-5, 2],
        [6, 3],
        [0, -5],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawBuiltStructure(ctx: CanvasRenderingContext2D, pad: BuildPadState, time: number): void {
    const r = pad.radius;
    const flash = pad.hitFlashTimer > 0;

    if (pad.kind === 'nest') {
      // Golden Egg Nest (Lv.1-3)
      ctx.beginPath();
      ctx.arc(0, 4, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = flash ? '#FFFFFF' : '#92400E';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#451A03';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fillStyle = '#D97706';
      ctx.fill();

      // Golden Eggs inside the nest (more ornate at Lv.2/Lv.3)
      const eggOffsets =
        pad.level === 1
          ? [[0, -2]]
          : pad.level === 2
            ? [[-10, 2], [10, 2], [0, -8]]
            : [[-12, 4], [12, 4], [0, -10], [0, 8]];
      for (let i = 0; i < eggOffsets.length; i++) {
        const [ex, ey] = eggOffsets[i];
        ctx.beginPath();
        ctx.ellipse(ex, ey, 9, 12, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FDE047';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#92400E';
        ctx.stroke();
      }
      this.drawLevelStars(ctx, pad.level, -r - 6);
      return;
    }

    if (pad.kind === 'cave') {
      ctx.beginPath();
      ctx.arc(0, 4, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, Math.PI, 0);
      ctx.lineTo(r * 0.95, r * 0.55);
      ctx.lineTo(-r * 0.95, r * 0.55);
      ctx.closePath();
      ctx.fillStyle = flash
        ? '#FFFFFF'
        : pad.level === 3
          ? '#7F1D1D'
          : pad.level === 2
            ? '#1E3A8A'
            : '#78716C';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#292524';
      ctx.stroke();

      // Dark cave mouth
      ctx.beginPath();
      ctx.arc(0, 5, r * 0.52, Math.PI, 0);
      ctx.lineTo(r * 0.52, r * 0.55);
      ctx.lineTo(-r * 0.52, r * 0.55);
      ctx.closePath();
      ctx.fillStyle = '#1C1917';
      ctx.fill();

      // Glowing dino eyes peeking out
      ctx.fillStyle = pad.level === 3 ? '#FACC15' : '#FB923C';
      ctx.beginPath();
      ctx.arc(-7, 2, 3, 0, Math.PI * 2);
      ctx.arc(7, 2, 3, 0, Math.PI * 2);
      ctx.fill();
      this.drawLevelStars(ctx, pad.level, -r - 4);
      return;
    }

    if (pad.kind === 'ptero_tower') {
      // Wooden watchtower perch + perched Ptero(s)
      ctx.fillStyle = flash ? '#FFFFFF' : '#92400E';
      drawRoundRect(ctx, -18, -16, 36, 34, 8);
      ctx.fill();
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 3;
      ctx.stroke();

      const perched = pad.level >= 2 ? [-9, 9] : [0];
      for (let i = 0; i < perched.length; i++) {
        const px = perched[i];
        const flap = Math.sin(time * 7 + i * 2) * 3;
        ctx.fillStyle = pad.level === 3 ? '#F97316' : '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(px - 11, -12 + flap);
        ctx.lineTo(px, -22);
        ctx.lineTo(px + 11, -12 + flap);
        ctx.lineTo(px, -8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0C4A6E';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      this.drawLevelStars(ctx, pad.level, -30);
      return;
    }

    if (pad.kind === 'stego_slinger') {
      // Stone slinger base + melon boulder
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fillStyle = flash ? '#FFFFFF' : '#64748B';
      ctx.fill();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -4, 12, 0, Math.PI * 2);
      ctx.fillStyle = pad.level === 3 ? '#F97316' : '#22C55E';
      ctx.fill();
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      this.drawLevelStars(ctx, pad.level, -r - 4);
      return;
    }

    if (pad.kind === 'barricade') {
      ctx.save();
      ctx.rotate(pad.angle);
      const fill =
        flash
          ? '#FFFFFF'
          : pad.level === 3
            ? '#7C2D12'
            : pad.level === 2
              ? '#64748B'
              : '#A16207';
      drawRoundRect(ctx, -30, -12, 60, 24, 6);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Bone lashings or spikes at Lv.3
      ctx.fillStyle = pad.level === 3 ? '#FACC15' : '#FEF3C7';
      for (const sx of [-18, 0, 18]) {
        ctx.beginPath();
        ctx.moveTo(sx - 5, -12);
        ctx.lineTo(sx, -20);
        ctx.lineTo(sx + 5, -12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      this.drawLevelStars(ctx, pad.level, -24);
      return;
    }

    if (pad.kind === 'berry_patch') {
      ctx.beginPath();
      ctx.arc(-10, 4, 13, 0, Math.PI * 2);
      ctx.arc(10, 4, 13, 0, Math.PI * 2);
      ctx.arc(0, -6, 15, 0, Math.PI * 2);
      ctx.fillStyle = flash ? '#FFFFFF' : '#16A34A';
      ctx.fill();
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const berryCount = pad.level + 2;
      ctx.fillStyle = '#FACC15';
      for (let i = 0; i < berryCount; i++) {
        const a = (i / berryCount) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 9, Math.sin(a) * 7, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      this.drawLevelStars(ctx, pad.level, -26);
    }
  }

  private drawDestroyedRubble(ctx: CanvasRenderingContext2D, r: number): void {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(68, 64, 60, 0.55)';
    ctx.fill();
    ctx.fillStyle = '#A8A29E';
    for (const [rx, ry, rr] of [
      [-10, 4, 7],
      [8, -5, 6],
      [2, 8, 5],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawLevelStars(ctx: CanvasRenderingContext2D, level: number, y: number): void {
    if (level <= 0) return;
    ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 3;
    const text = '★'.repeat(level);
    ctx.strokeText(text, 0, y);
    ctx.fillText(text, 0, y);
  }

  private drawCostPill(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    bg: string,
    fg: string,
    showDot = false,
  ): void {
    ctx.save();
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    const tw = ctx.measureText(text).width;
    const w = tw + (showDot ? 24 : 16);
    const h = 21;
    drawRoundRect(ctx, x - w / 2, y - h / 2, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (showDot) {
      ctx.beginPath();
      ctx.arc(x - w / 2 + 10, y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + (showDot ? 5 : 0), y + 0.5);
    ctx.restore();
  }

  private drawCoins(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    for (let i = 0; i < state.coins.length; i++) {
      const c = state.coins[i];
      if (!c.active) continue;
      // Ground shadow
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 4, 6, 3, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fill();

      drawAmberGem(ctx, c.x, c.y - c.z, c.value >= 5 ? 9.5 : 7.5, Math.sin(state.time * 8 + i) * 0.2);
    }
  }

  private drawCoinArcs(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    for (let i = 0; i < state.coinArcs.length; i++) {
      const arc = state.coinArcs[i];
      if (!arc.active) continue;
      const t = Math.min(1, arc.progress / Math.max(0.01, arc.duration));
      const x = arc.startX + (arc.targetX - arc.startX) * t;
      const y = arc.startY + (arc.targetY - arc.startY) * t - Math.sin(t * Math.PI) * 36;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private drawUnitsSorted(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    type DrawItem = { y: number; draw: () => void };
    const list: DrawItem[] = [];

    // Ground invaders
    for (let i = 0; i < state.invaders.length; i++) {
      const inv = state.invaders[i];
      if (!inv.alive || inv.flying) continue;
      list.push({
        y: inv.y,
        draw: () => this.drawInvader(ctx, inv, state.time),
      });
    }

    // Pack Dinos
    for (let i = 0; i < state.packUnits.length; i++) {
      const u = state.packUnits[i];
      if (!u.alive) continue;
      list.push({
        y: u.y,
        draw: () => this.drawPackUnit(ctx, u, state.equippedHat, state.time),
      });
    }

    // Alpha Hero
    if (state.hero.respawnTimer <= 0) {
      list.push({
        y: state.hero.y,
        draw: () => this.drawAlphaHero(ctx, state),
      });
    }

    list.sort((a, b) => a.y - b.y);
    for (let i = 0; i < list.length; i++) {
      list[i].draw();
    }

    // Flying Ash Bats render on top of ground units
    for (let i = 0; i < state.invaders.length; i++) {
      const inv = state.invaders[i];
      if (!inv.alive || !inv.flying) continue;
      this.drawInvader(ctx, inv, state.time);
    }
  }

  private drawAlphaHero(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    const { hero, nestLevel, equippedHat, mode, time } = state;

    // Subtle dashed attack-range ring (brightens on swings or when an Ash Bat is in range)
    if (hero.respawnTimer <= 0) {
      let batInRange = false;
      const rangeSq = HERO_ATTACK_RANGE * HERO_ATTACK_RANGE;
      for (let i = 0; i < state.invaders.length; i++) {
        const inv = state.invaders[i];
        if (!inv.alive || !inv.flying) continue;
        const dx = inv.x - hero.x;
        const dy = inv.y - hero.y;
        if (dx * dx + dy * dy <= rangeSq) {
          batInRange = true;
          break;
        }
      }
      const alert = hero.attackFlashTimer > 0 || batInRange;
      ctx.save();
      ctx.beginPath();
      ctx.arc(hero.x, hero.y, HERO_ATTACK_RANGE, 0, Math.PI * 2);
      ctx.setLineDash([9, 7]);
      ctx.lineWidth = alert ? 2.5 : 2;
      ctx.strokeStyle = alert ? 'rgba(255, 251, 235, 0.38)' : 'rgba(255, 251, 235, 0.18)';
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Payday 2x Magnet Aura Ring
    if (hero.paydayMagnetTimer > 0) {
      const magR = (mode === 'sunny' ? HERO_MAGNET_SUNNY : HERO_MAGNET_VOLCANO) * 2;
      ctx.save();
      ctx.translate(hero.x, hero.y);
      ctx.rotate(time * 1.4);
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(magR * 0.45, 110), 0, Math.PI * 2);
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Rally Whistle expanding golden soundwave ring
    if (hero.rallyRingTimer > 0) {
      const p = 1 - hero.rallyRingTimer / 0.7;
      ctx.beginPath();
      ctx.arc(hero.x, hero.y, 28 + p * 220, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(250, 204, 21, ${((1 - p) * 0.85).toFixed(2)})`;
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    // Barricade leap arc
    const leapFrac = hero.leapTimer > 0 ? 1 - hero.leapTimer / BARRICADE_LEAP_DURATION : 0;
    const leapY = hero.leapTimer > 0 ? -Math.sin(leapFrac * Math.PI) * 28 : 0;
    const shadowScale = hero.leapTimer > 0 ? 0.65 : 1;

    ctx.save();
    ctx.translate(hero.x, hero.y);

    // Lv.2 / Lv.3 Alpha Hero Glow-Up Ground Aura
    if (nestLevel >= 2) {
      const auraAlpha = nestLevel === 3 ? 0.34 : 0.2;
      const auraR = hero.radius + (nestLevel === 3 ? 13 : 8) + Math.sin(time * 5) * 2;
      ctx.beginPath();
      ctx.arc(0, 3, auraR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(250, 204, 21, ${auraAlpha})`;
      ctx.fill();
    }

    // Ground shadow
    ctx.beginPath();
    ctx.ellipse(0, hero.radius * 0.62, hero.radius * 0.85 * shadowScale, hero.radius * 0.38 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fill();

    // Dino Dash afterimage streak
    if (hero.dashTimer > 0) {
      ctx.beginPath();
      ctx.arc(-hero.dashDirX * 16, -hero.dashDirY * 16, hero.radius * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(249, 115, 22, 0.42)';
      ctx.fill();
    }

    const strideBob = Math.abs(Math.sin(hero.walkPhase)) * 3.5;
    ctx.translate(0, leapY - strideBob);

    const facingLeft = hero.facingX < -0.15;
    ctx.save();
    if (facingLeft) ctx.scale(-1, 1);
    if (hero.dashTimer > 0) ctx.rotate(0.18);

    const r = hero.radius;
    // Chibi Alpha Dino body
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = hero.hitFlashTimer > 0 ? '#FFFFFF' : '#FB923C';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#9A3412';
    ctx.stroke();

    // Cream belly
    ctx.beginPath();
    ctx.ellipse(r * 0.14, r * 0.24, r * 0.56, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFEDD5';
    ctx.fill();

    // Explorer scarf (Lv.1) -> Bronze shoulder bands (Lv.2) -> Royal gold trim (Lv.3)
    ctx.beginPath();
    ctx.arc(0, r * 0.28, r * 0.72, 0.25, Math.PI - 0.25);
    ctx.strokeStyle = nestLevel === 3 ? '#FACC15' : nestLevel === 2 ? '#F59E0B' : '#22C55E';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Lv.2 / Lv.3 Golden Head Crest / Crown
    if (nestLevel >= 2) {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (nestLevel === 2) {
        ctx.moveTo(-r * 0.35, -r * 0.72);
        ctx.lineTo(-r * 0.05, -r * 1.18);
        ctx.lineTo(r * 0.22, -r * 0.78);
        ctx.closePath();
      } else {
        // Gleaming 3-point royal crest
        ctx.moveTo(-r * 0.45, -r * 0.72);
        ctx.lineTo(-r * 0.32, -r * 1.18);
        ctx.lineTo(-r * 0.05, -r * 0.92);
        ctx.lineTo(r * 0.05, -r * 1.28);
        ctx.lineTo(r * 0.28, -r * 0.9);
        ctx.lineTo(r * 0.45, -r * 1.14);
        ctx.lineTo(r * 0.42, -r * 0.72);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
    }

    // Big cheerful eye
    ctx.beginPath();
    ctx.arc(r * 0.34, -r * 0.16, r * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.4, -r * 0.16, r * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = '#18181B';
    ctx.fill();

    // Shared Silly Hat from Trophy Cave
    if (equippedHat) {
      drawSillyHat(ctx, equippedHat, r, time);
    }
    ctx.restore();

    // Dizzy stars in Sunny Stampede Kid Mode
    if (hero.dizzyTimer > 0) {
      for (let s = 0; s < 3; s++) {
        const a = time * 6 + (s * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 18, -hero.radius - 10 + Math.sin(a) * 5, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawPackUnit(
    ctx: CanvasRenderingContext2D,
    u: PackUnit,
    equippedHat: HatId | null,
    time: number,
  ): void {
    const leapFrac = u.leapTimer > 0 ? 1 - u.leapTimer / BARRICADE_LEAP_DURATION : 0;
    const leapY = u.leapTimer > 0 ? -Math.sin(leapFrac * Math.PI) * 28 : 0;
    const shadowScale = u.leapTimer > 0 ? 0.6 : 1;
    const bob = Math.abs(Math.sin(u.walkPhase)) * 2.5;

    ctx.save();
    ctx.translate(u.x, u.y);

    ctx.beginPath();
    ctx.ellipse(0, u.radius * 0.58, u.radius * 0.8 * shadowScale, u.radius * 0.36 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fill();

    ctx.translate(0, leapY - bob);

    ctx.save();
    if (u.facingLeft) ctx.scale(-1, 1);

    const r = u.radius;
    const fill =
      u.hitFlashTimer > 0
        ? '#FFFFFF'
        : u.kind === 'rex'
          ? '#DC2626'
          : u.kind === 'trike'
            ? '#2563EB'
            : '#FB923C';
    const outline = u.kind === 'rex' ? '#7F1D1D' : u.kind === 'trike' ? '#1E3A8A' : '#9A3412';

    // Trike golden frill
    if (u.kind === 'trike') {
      ctx.beginPath();
      ctx.arc(-r * 0.2, -r * 0.1, r * 1.12, Math.PI * 0.65, Math.PI * 1.55);
      ctx.fillStyle = '#FBBF24';
      ctx.fill();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Trike ivory horns / Rex golden brow
    if (u.kind === 'trike') {
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.moveTo(r * 0.5, -r * 0.4);
      ctx.lineTo(r * 1.18, -r * 0.55);
      ctx.lineTo(r * 0.6, -r * 0.15);
      ctx.closePath();
      ctx.fill();
    } else if (u.kind === 'rex') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, -r * 0.55, r * 0.65, 5);
    }

    // Eye
    ctx.beginPath();
    ctx.arc(r * 0.32, -r * 0.16, r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.38, -r * 0.16, r * 0.11, 0, Math.PI * 2);
    ctx.fillStyle = '#18181B';
    ctx.fill();

    // Shared Silly Hat on every rushing Pack Dino!
    if (equippedHat) {
      drawSillyHat(ctx, equippedHat, r, time);
    }
    ctx.restore();

    // Bouncing golden chevron while rallied by Rally Whistle
    if (u.rallyFollowTimer > 0) {
      const cy = -u.radius - 12 + Math.sin(time * 9) * 3;
      ctx.beginPath();
      ctx.moveTo(-6, cy);
      ctx.lineTo(0, cy - 6);
      ctx.lineTo(6, cy);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    // Compact HP bar when damaged
    if (u.hp < u.maxHp) {
      const bw = u.radius * 1.6;
      const ratio = Math.max(0, u.hp / Math.max(1, u.maxHp));
      ctx.fillStyle = '#1C1917';
      ctx.fillRect(-bw / 2, -u.radius - 8, bw, 4);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(-bw / 2, -u.radius - 8, bw * ratio, 4);
    }

    ctx.restore();
  }

  private drawInvader(ctx: CanvasRenderingContext2D, inv: SwarmInvader, time: number): void {
    ctx.save();
    ctx.translate(inv.x, inv.y);
    if (inv.slowTimer > 0) {
      ctx.beginPath();
      ctx.ellipse(0, inv.radius * 0.55, inv.radius * 1.15, inv.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(132, 204, 22, 0.42)';
      ctx.fill();
      ctx.strokeStyle = '#ECFCCB';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    drawCritter(ctx, inv.id, inv.radius, { wobble: inv.wobblePhase + time * 4, hitFlash: inv.hitFlashTimer > 0, flyingOffset: inv.flying });

    if (inv.hp < inv.maxHp) {
      const bw = inv.boss ? 56 : inv.radius * 1.8;
      const bh = inv.boss ? 7 : 4;
      const ratio = Math.max(0, inv.hp / Math.max(1, inv.maxHp));
      ctx.fillStyle = '#1C1917';
      ctx.fillRect(-bw / 2, -inv.radius - 10, bw, bh);
      ctx.fillStyle = inv.boss ? '#F97316' : '#EF4444';
      ctx.fillRect(-bw / 2, -inv.radius - 10, bw * ratio, bh);
    }
    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    for (let i = 0; i < state.projectiles.length; i++) {
      const p = state.projectiles[i];
      if (!p.active) continue;
      ctx.save();
      if (p.kind === 'melon' || p.kind === 'cluster') {
        const arc = Math.sin(Math.min(1, p.flightProgress) * Math.PI) * (p.kind === 'melon' ? 46 : 22);
        ctx.beginPath();
        ctx.arc(p.x, p.y - arc, p.kind === 'melon' ? 9 : 6, 0, Math.PI * 2);
        ctx.fillStyle = p.kind === 'melon' ? '#22C55E' : '#F97316';
        ctx.fill();
        ctx.strokeStyle = '#14532D';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (p.kind === 'feather') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.fillStyle = p.pierceRemaining > 0 ? '#F97316' : '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-7, -4);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#FEF08A';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      if (!pt.active) continue;
      const t = 1 - pt.life / Math.max(0.01, pt.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * pt.alpha);
      if (pt.kind === 'ring') {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius + (pt.maxRadius - pt.radius) * t, 0, Math.PI * 2);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 4 * (1 - t * 0.6);
        ctx.stroke();
      } else if (pt.kind === 'star') {
        const pts = pt.points ?? 6;
        const outerR = pt.radius * (0.65 + t * 0.5);
        const innerR = outerR * 0.48;
        ctx.beginPath();
        for (let s = 0; s < pts * 2; s++) {
          const r = s % 2 === 0 ? outerR : innerR;
          const ang = (s * Math.PI) / pts - Math.PI / 2;
          const sx = pt.x + Math.cos(ang) * r;
          const sy = pt.y + Math.sin(ang) * r;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fillStyle = pt.color;
        ctx.fill();
        if (pt.strokeColor) {
          ctx.strokeStyle = pt.strokeColor;
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * (1 - t * 0.35), 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const ft = state.floatingTexts[i];
      if (!ft.active) continue;
      const alpha = Math.min(1, ft.life / Math.max(0.01, ft.maxLife * 0.45));
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.round(15 * ft.scale)}px system-ui, -apple-system, sans-serif`;
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  private drawTapTargetRing(ctx: CanvasRenderingContext2D, hero: HeroState): void {
    if (!hero.tapTarget && hero.tapRingTimer <= 0) return;
    const pos = hero.tapTarget;
    if (!pos) return;
    const p = 1 - Math.min(1, hero.tapRingTimer / 0.32);
    const r = 24 - p * 12;
    ctx.save();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, Math.max(8, r), 0, Math.PI * 2);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  private drawAtmosphere(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    // Warm sunlit tint in Prep -> Sunset Volcano wash + torchlight pools in Siege
    if (state.sunsetBlend > 0.01) {
      const pal = state.valley.palette;
      const wash =
        pal === 'glacier'
          ? `rgba(124, 58, 237, ${(0.18 * state.sunsetBlend).toFixed(3)})`
          : pal === 'swamp'
            ? `rgba(180, 83, 9, ${(0.22 * state.sunsetBlend).toFixed(3)})`
            : pal === 'crater'
              ? `rgba(220, 38, 38, ${(0.24 * state.sunsetBlend).toFixed(3)})`
              : `rgba(234, 88, 12, ${(0.22 * state.sunsetBlend).toFixed(3)})`;
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Flickering biome torchlight / lantern pools around built Caves, Towers, and Nest
      const glowRgb =
        pal === 'glacier'
          ? '56, 189, 248'
          : pal === 'swamp'
            ? '45, 212, 191'
            : pal === 'crater'
              ? '249, 115, 22'
              : '251, 146, 60';
      const flicker = 0.92 + Math.sin(state.time * 11) * 0.08;
      for (let i = 0; i < state.pads.length; i++) {
        const pad = state.pads[i];
        if (pad.status !== 'BUILT') continue;
        if (pad.kind !== 'nest' && pad.kind !== 'cave' && pad.kind !== 'ptero_tower') continue;
        const glowR = (pad.kind === 'nest' ? 130 : 88) * flicker;
        const grad = ctx.createRadialGradient(pad.x, pad.y, 10, pad.x, pad.y, glowR);
        grad.addColorStop(0, `rgba(${glowRgb}, ${(0.3 * state.sunsetBlend).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${glowRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.05)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    if (state.paydayFlash > 0.01) {
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.26 * state.paydayFlash).toFixed(3)})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  /** Floating drawRoundRect pill above the closest pad within 85px of the Alpha Hero. */
  private drawPadCalloutPill(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    const { hero, pads, amber } = state;
    if (hero.respawnTimer > 0) return;

    let closest: BuildPadState | null = null;
    let bestDistSq = PAD_CALLOUT_RADIUS * PAD_CALLOUT_RADIUS;
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      const dx = hero.x - pad.x;
      const dy = hero.y - pad.y;
      const dSq = dx * dx + dy * dy;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        closest = pad;
      }
    }
    if (!closest) return;

    const copy = this.getPadCalloutCopy(closest);
    if (!copy) return;

    const remaining = getRemainingPadCost(closest);
    const affordable = remaining !== null && amber >= remaining;
    const { cssW, cssH, scale, offsetX, offsetY } = this.camera;
    const rawX = offsetX + closest.x * scale;
    const rawY = offsetY + (closest.y - closest.radius - 26) * scale;

    ctx.save();
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    const titleW = ctx.measureText(copy.title).width;
    const sepW = copy.cue ? ctx.measureText(' • ').width : 0;
    const cueW = copy.cue ? ctx.measureText(copy.cue).width : 0;
    const padX = 12;
    const pillW = Math.ceil(titleW + sepW + cueW + padX * 2);
    const pillH = 28;

    const sx = Math.max(pillW / 2 + 12, Math.min(cssW - pillW / 2 - 12, rawX));
    const sy = Math.max(66, Math.min(cssH - 28, rawY));

    drawRoundRect(ctx, sx - pillW / 2, sy - pillH / 2, pillW, pillH, 14);
    ctx.fillStyle = 'rgba(28, 25, 23, 0.9)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = affordable ? '#FACC15' : '#94A3B8';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let cursorX = sx - pillW / 2 + padX;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(copy.title, cursorX, sy + 0.5);
    cursorX += titleW;

    if (copy.cue) {
      ctx.fillStyle = '#FACC15';
      ctx.fillText(' • ', cursorX, sy + 0.5);
      cursorX += sepW;
      ctx.fillStyle = '#7DD3FC';
      ctx.fillText(copy.cue, cursorX, sy + 0.5);
    }
    ctx.restore();
  }

  private getPadCalloutCopy(pad: BuildPadState): { title: string; cue: string } | null {
    if (pad.status === 'LOCKED') {
      return { title: `Needs Nest Lv.${pad.unlockNestLevel} 🥚`, cue: '' };
    }
    if (pad.status === 'DESTROYED') {
      return { title: 'Auto-Rebuilds', cue: 'Next Wave' };
    }
    if (isUnchosenOutpost(pad)) {
      return { title: 'Outpost Pad', cue: 'Choose Tower' };
    }

    const nextLv = pad.level < 3 ? pad.level + 1 : 3;
    if (pad.kind === 'nest') {
      if (pad.level >= 3) return { title: 'Nest Lv.3', cue: 'Max Soldiers' };
      return nextLv === 2
        ? { title: 'Nest Lv.2', cue: 'Faster Soldiers' }
        : { title: 'Nest Lv.3', cue: 'Max Soldiers' };
    }
    if (pad.kind === 'cave') {
      if (pad.level === 0) return { title: 'Raptor Cave', cue: 'Faster Rush' };
      if (pad.level === 1) return { title: 'Trike Cave', cue: 'Splash Charge' };
      if (pad.level === 2) return { title: 'Rex Lair', cue: 'Mega Stomp' };
      return { title: 'Rex Lair MAX', cue: 'Mega Stomp' };
    }
    if (pad.kind === 'barricade') {
      if (pad.level === 0) return { title: 'Barricade', cue: 'Slows Horde' };
      if (pad.level === 1) return { title: 'Stone Wall', cue: '+HP' };
      if (pad.level === 2) return { title: 'Thorn Wall', cue: 'Reflects' };
      return { title: 'Thorn Wall MAX', cue: 'Reflects' };
    }
    if (pad.kind === 'ptero_tower') {
      if (pad.level === 0) return { title: 'Ptero Tower', cue: 'Hits Flyers' };
      if (pad.level === 1) return { title: 'Twin Perch', cue: '2x Shots' };
      if (pad.level === 2) return { title: 'Fire Nest', cue: 'Pierces' };
      return { title: 'Fire Nest MAX', cue: 'Pierces' };
    }
    if (pad.kind === 'stego_slinger') {
      if (pad.level === 0) return { title: 'Stego Slinger', cue: 'Splash + Slow' };
      if (pad.level === 1) return { title: 'Heavy Melons', cue: 'Big Splash' };
      if (pad.level === 2) return { title: 'Cluster Pop', cue: '3x Boom' };
      return { title: 'Cluster Pop MAX', cue: '3x Boom' };
    }
    if (pad.kind === 'berry_patch') {
      if (pad.level === 0) return { title: 'Berry Patch', cue: '+8 Coins' };
      if (pad.level === 1) return { title: 'Berry Patch', cue: '+15 Coins' };
      if (pad.level === 2) return { title: 'Berry Patch', cue: '+25 Coins' };
      return { title: 'Berry Patch MAX', cue: '+25 Coins' };
    }
    return null;
  }

  private drawDangerArrows(ctx: CanvasRenderingContext2D, state: PackRushRenderState): void {
    const { cssW, cssH, scale, offsetX, offsetY } = this.camera;
    const marginX = 48;
    const marginY = 64;

    for (let i = 0; i < state.dangerLanes.length; i++) {
      const d = state.dangerLanes[i];
      const rawX = offsetX + d.x * scale;
      const rawY = offsetY + d.y * scale;
      const sx = Math.max(marginX, Math.min(cssW - marginX, rawX));
      const sy = Math.max(marginY, Math.min(cssH - marginY, rawY));
      const pulse = 1 + Math.sin(state.time * 6 + i) * 0.08;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(pulse, pulse);

      drawRoundRect(ctx, -38, -16, 76, 32, 16);
      ctx.fillStyle = d.hasBoss ? '#B91C1C' : '#EF4444';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const icon = d.hasBoss ? '🌋' : d.hasAir ? '🦇' : '👾';
      ctx.fillText(`${icon} ×${d.count}`, 0, 0.5);
      ctx.restore();
    }
  }

  private drawJoystick(ctx: CanvasRenderingContext2D, joy: JoystickVisual): void {
    if (joy.fadeAlpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = joy.fadeAlpha;
    const isCompact = this.camera.cssW < 820;
    const baseR = isCompact ? 46 : 54;
    const knobR = isCompact ? 19 : 22;

    ctx.beginPath();
    ctx.arc(joy.originX, joy.originY, baseR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 251, 235, 0.22)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.72)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(joy.knobX, joy.knobY, knobR, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#78350F';
    ctx.stroke();
    ctx.restore();
  }
}
