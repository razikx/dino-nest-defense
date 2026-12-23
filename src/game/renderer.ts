import { drawRoundRect } from './canvasPaths';
import { CHEAPEST_TOWER_COST, TOWERS, getNextLevelStats } from './data/towers';
import { drawAmberGem, drawCritter, drawGoldenEgg, drawHeroDino } from './drawCharacters';
import type {
  AmberGemEntity,
  BakedPath,
  EnemyEntity,
  FloatingTextEntity,
  HatId,
  MapDef,
  ParticleEntity,
  ProjectileEntity,
  PuddleEntity,
  TowerEntity,
  Vec2,
} from './types';

export const WORLD_W = 1280;
export const WORLD_H = 720;

export interface RenderState {
  map: MapDef;
  bakedPaths: BakedPath[];
  towers: TowerEntity[];
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  particles: ParticleEntity[];
  floatingTexts: FloatingTextEntity[];
  puddles: PuddleEntity[];
  amberGems: AmberGemEntity[];
  amber: number;
  eggs: number;
  maxEggs: number;
  eggMood: 'calm' | 'nervous' | 'cheer';
  selectedPadId: string | null;
  equippedHat: HatId | null;
  time: number;
  shakeTimer: number;
  shakeIntensity: number;
  roarAnimTimer: number;
  showerAnimTimer: number;
  rescueAnimTimer: number;
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cssW = WORLD_W;
  private cssH = WORLD_H;
  private dpr = 1;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.resize(canvas.clientWidth || WORLD_W, canvas.clientHeight || WORLD_H);
  }

  resize(width: number, height: number): void {
    this.cssW = Math.max(1, width);
    this.cssH = Math.max(1, height);
    this.dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);

    this.scale = Math.min(this.cssW / WORLD_W, this.cssH / WORLD_H);
    this.offsetX = (this.cssW - WORLD_W * this.scale) / 2;
    this.offsetY = (this.cssH - WORLD_H * this.scale) / 2;
  }

  viewportToWorld(clientX: number, clientY: number): Vec2 {
    const rect = this.canvas.getBoundingClientRect();
    const x = (clientX - rect.left - this.offsetX) / this.scale;
    const y = (clientY - rect.top - this.offsetY) / this.scale;
    return { x, y };
  }

  worldToViewport(wx: number, wy: number): Vec2 {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + this.offsetX + wx * this.scale,
      y: rect.top + this.offsetY + wy * this.scale,
    };
  }

  render(state: RenderState): void {
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTimer > 0) {
      const mag = state.shakeIntensity * Math.min(1, state.shakeTimer);
      shakeX = Math.sin(state.time * 58) * mag;
      shakeY = Math.cos(state.time * 67) * mag * 0.8;
    }

    ctx.setTransform(
      this.scale * this.dpr,
      0,
      0,
      this.scale * this.dpr,
      (this.offsetX + shakeX * this.scale) * this.dpr,
      (this.offsetY + shakeY * this.scale) * this.dpr,
    );

    this.drawTerrain(state.map, state.time);
    this.drawPaths(state.map, state.bakedPaths);
    this.drawPuddles(state.puddles, state.time);
    this.drawLandmarks(state.map, state.time);
    this.drawPadsAndRange(state);
    this.drawTowers(state);
    this.drawNest(state.map.nestPos, state.eggs, state.maxEggs, state.eggMood, state.time);
    this.drawEnemies(state.enemies);
    this.drawProjectiles(state.projectiles);
    this.drawParticles(state.particles);
    this.drawAmberGems(state.amberGems, state.time);
    this.drawFloatingTexts(state.floatingTexts);
    this.drawSpectacles(state);
  }

  private drawTerrain(map: MapDef, time: number): void {
    const { ctx } = this;
    const grad = ctx.createLinearGradient(0, -120, 0, 840);
    if (map.theme === 'jungle') {
      grad.addColorStop(0, '#4ADE80');
      grad.addColorStop(0.55, '#22C55E');
      grad.addColorStop(1, '#16A34A');
    } else if (map.theme === 'canyon') {
      grad.addColorStop(0, '#F59E0B');
      grad.addColorStop(0.5, '#D97706');
      grad.addColorStop(1, '#B45309');
    } else {
      grad.addColorStop(0, '#475569');
      grad.addColorStop(0.5, '#334155');
      grad.addColorStop(1, '#1E293B');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(-200, -160, 1680, 1040);

    // Theme-specific environment accents across bleed & safe playfield
    if (map.theme === 'jungle') {
      // Sparkling diagonal river cutting across Jungle River
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(640, -150);
      ctx.bezierCurveTo(600, 150, 760, 380, 690, 860);
      ctx.lineWidth = 74;
      ctx.strokeStyle = '#0284C7';
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.lineWidth = 58;
      ctx.strokeStyle = '#38BDF8';
      ctx.stroke();

      // Animated river ripples
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const y = ((i * 115 + time * 26) % 920) - 100;
        const x = 670 + Math.sin(y * 0.01) * 28;
        ctx.beginPath();
        ctx.moveTo(x - 10, y);
        ctx.quadraticCurveTo(x, y + 8, x + 10, y);
        ctx.stroke();
      }
      ctx.restore();

      // Bleed jungle foliage canopy clusters
      const trees: Vec2[] = [
        { x: -60, y: 40 },
        { x: 180, y: -45 },
        { x: 470, y: -50 },
        { x: 960, y: -45 },
        { x: 1330, y: 90 },
        { x: -70, y: 650 },
        { x: 240, y: 765 },
        { x: 890, y: 770 },
        { x: 1340, y: 660 },
      ];
      for (const t of trees) {
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.arc(t.x - 12, t.y - 12, 38, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (map.theme === 'canyon') {
      // Mesa ridge bands
      ctx.fillStyle = 'rgba(253, 230, 138, 0.2)';
      ctx.beginPath();
      ctx.ellipse(220, -40, 280, 90, 0, 0, Math.PI * 2);
      ctx.ellipse(1040, 770, 320, 100, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3 bubbling glossy tar pools
      const pools: Array<{ x: number; y: number; rx: number; ry: number }> = [
        { x: 325, y: 365, rx: 46, ry: 28 },
        { x: 830, y: 545, rx: 56, ry: 30 },
        { x: 640, y: 120, rx: 52, ry: 26 },
      ];
      for (let i = 0; i < pools.length; i++) {
        const p = pools[i];
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#1E1B4B';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#7E22CE';
        ctx.stroke();

        // Popping purple tar bubble
        const br = 4 + ((time * 12 + i * 7) % 10);
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(i * 3) * 14, p.y - 2, br, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else {
      // Volcano Peak glowing magma fissures
      const pulse = 0.72 + Math.sin(time * 3.2) * 0.28;
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-110, 420);
      ctx.lineTo(95, 360);
      ctx.lineTo(155, 515);
      ctx.moveTo(1160, 80);
      ctx.lineTo(1260, 210);
      ctx.lineTo(1380, 180);
      ctx.moveTo(980, 720);
      ctx.lineTo(1120, 810);
      ctx.stroke();

      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse * 0.9})`;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawPaths(map: MapDef, bakedPaths: BakedPath[]): void {
    const { ctx } = this;
    const borderColor =
      map.theme === 'jungle' ? '#B48A5A' : map.theme === 'canyon' ? '#92400E' : '#F97316';
    const fillColor =
      map.theme === 'jungle' ? '#E7C891' : map.theme === 'canyon' ? '#E5C185' : '#64748B';

    for (const bp of bakedPaths) {
      if (bp.samples.length < 2) continue;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(bp.samples[0].x, bp.samples[0].y);
      for (let i = 1; i < bp.samples.length; i += 2) {
        ctx.lineTo(bp.samples[i].x, bp.samples[i].y);
      }
      const last = bp.samples[bp.samples.length - 1];
      ctx.lineTo(last.x, last.y);

      ctx.lineWidth = 54;
      ctx.strokeStyle = borderColor;
      ctx.stroke();

      ctx.lineWidth = 44;
      ctx.strokeStyle = fillColor;
      ctx.stroke();
      ctx.restore();
    }

    // Wooden plank bridge where Jungle River trail crosses the turquoise river
    if (map.theme === 'jungle') {
      ctx.save();
      ctx.translate(710, 540);
      ctx.rotate(-0.24);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-46, -28, 92, 56);
      ctx.fillStyle = '#D97706';
      for (let px = -38; px <= 30; px += 14) {
        ctx.fillRect(px, -24, 10, 48);
      }
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 3;
      ctx.strokeRect(-46, -28, 92, 56);
      ctx.restore();
    }
  }

  private drawLandmarks(map: MapDef, time: number): void {
    const { ctx } = this;
    // Volcano Cave entrances
    for (const cave of map.cavePositions) {
      ctx.save();
      ctx.translate(cave.x, cave.y);
      ctx.beginPath();
      ctx.arc(0, 0, 38, Math.PI * 0.85, Math.PI * 2.15);
      ctx.closePath();
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();

      // Dark glowing cavern mouth
      ctx.beginPath();
      ctx.arc(0, 4, 24, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = '#1C1917';
      ctx.fill();

      const glow = 0.45 + Math.sin(time * 4) * 0.2;
      ctx.fillStyle = `rgba(249, 115, 22, ${glow})`;
      ctx.beginPath();
      ctx.arc(0, 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPadsAndRange(state: RenderState): void {
    const { ctx } = this;
    const occupied = new Map<string, TowerEntity>();
    for (const t of state.towers) occupied.set(t.padId, t);

    const canAffordAny = state.amber >= CHEAPEST_TOWER_COST;
    const shimmerAlpha = 0.2 + (Math.sin(state.time * 2.6) * 0.5 + 0.5) * 0.22;

    for (const pad of state.map.pads) {
      const tower = occupied.get(pad.id);
      const isSelected = state.selectedPadId === pad.id;

      ctx.save();
      ctx.translate(pad.x, pad.y);

      // Selected tower range preview ring
      if (isSelected && tower) {
        const def = TOWERS[tower.id];
        const mult = pad.highGround ? 1.25 : 1;
        const currRange = def.levels[tower.level - 1].range * mult;

        ctx.beginPath();
        ctx.arc(0, 0, currRange, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fill();
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.stroke();

        const nextLvl = getNextLevelStats(def, tower.level);
        if (nextLvl) {
          const nextRange = nextLvl.range * mult;
          ctx.beginPath();
          ctx.arc(0, 0, nextRange, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(34, 197, 94, 0.65)';
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      // High Ground Pedestal golden rune (Map 3)
      if (pad.highGround) {
        ctx.save();
        ctx.rotate(state.time * 0.65);
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.setLineDash([10, 6]);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#FACC15';
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
        ctx.fill();
      }

      // Carved stone medallion
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#CBD5E1' : '#94A3B8';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = pad.highGround ? '#F59E0B' : '#475569';
      ctx.stroke();

      // Empty pad shimmer when player can afford at least one tower
      if (!tower && canAffordAny) {
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(254, 240, 138, ${shimmerAlpha})`;
        ctx.fill();
      }

      // Subtle dino-paw engraving on empty pads
      if (!tower) {
        ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
        ctx.beginPath();
        ctx.arc(0, 4, 6.5, 0, Math.PI * 2);
        ctx.arc(-8, -6, 3.2, 0, Math.PI * 2);
        ctx.arc(0, -9, 3.2, 0, Math.PI * 2);
        ctx.arc(8, -6, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawTowers(state: RenderState): void {
    const { ctx } = this;
    for (const t of state.towers) {
      const def = TOWERS[t.id];
      const recoil = t.recoilTimer > 0 ? t.recoilTimer / 0.14 : 0;
      const hopPhase = t.hopTimer > 0 ? Math.sin((t.hopTimer / 0.28) * Math.PI) : 0;
      const hopY = -hopPhase * 14;
      const jellyScale = 1 + hopPhase * 0.24;

      ctx.save();
      ctx.translate(t.x, t.y + hopY);

      // Brachio Sun-Tree soft aura ring
      if (t.id === 'brachio') {
        const auraR = def.levels[t.level - 1].auraRadius ?? 130;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.26)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.scale(jellyScale, jellyScale);
      drawHeroDino(ctx, t.id, t.level, 24, {
        facingLeft: t.facingLeft,
        recoil,
        hat: state.equippedHat,
        time: state.time,
      });
      ctx.restore();

      // Level stars beneath tower
      for (let i = 0; i < t.level; i++) {
        const sx = t.x + (i - (t.level - 1) / 2) * 11;
        const sy = t.y + 26;
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Upgrade-ready bouncing green chevron
      const nextUpgrade = getNextLevelStats(def, t.level);
      if (nextUpgrade) {
        const nextCost = nextUpgrade.cost;
        if (state.amber >= nextCost) {
          const bounce = Math.sin(state.time * Math.PI * 2 * 2.2) * 6;
          const ax = t.x + 18;
          const ay = t.y - 22 + bounce;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.lineTo(9, 2);
          ctx.lineTo(4, 2);
          ctx.lineTo(4, 9);
          ctx.lineTo(-4, 9);
          ctx.lineTo(-4, 2);
          ctx.lineTo(-9, 2);
          ctx.closePath();
          ctx.fillStyle = '#22C55E';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  private drawNest(
    pos: Vec2,
    eggs: number,
    maxEggs: number,
    mood: 'calm' | 'nervous' | 'cheer',
    time: number,
  ): void {
    const { ctx } = this;
    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Woven twig nest
    ctx.beginPath();
    ctx.ellipse(0, 14, 52, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#92400E';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#451A03';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 10, 42, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#B45309';
    ctx.fill();

    // Draw up to 5 visible Golden Eggs representing remaining eggs
    const visibleEggs = Math.min(5, Math.ceil((eggs / Math.max(1, maxEggs)) * 5));
    const offsets: Vec2[] = [
      { x: -22, y: 2 },
      { x: 0, y: -4 },
      { x: 22, y: 2 },
      { x: -12, y: 10 },
      { x: 12, y: 10 },
    ];
    for (let i = 0; i < visibleEggs; i++) {
      const o = offsets[i];
      drawGoldenEgg(ctx, o.x, o.y, 13.5, mood, time + i * 0.25);
    }

    ctx.restore();
  }

  private drawEnemies(enemies: EnemyEntity[]): void {
    const { ctx } = this;
    // Draw ground critters first, then flying Ash Bats above them
    const ordered = [...enemies].sort((a, b) => Number(a.flying) - Number(b.flying));

    for (const e of ordered) {
      if (!e.alive) continue;
      ctx.save();
      ctx.translate(e.x, e.y);
      drawCritter(ctx, e.id, e.radius, {
        wobble: e.wobblePhase,
        hitFlash: e.hitFlashTimer > 0,
        slowed: e.slowTimer > 0,
        stunned: e.stunTimer > 0,
        flyingOffset: true,
      });

      // Health bar hidden at full HP to keep battlefield clean
      if (e.hp < e.maxHp && !e.boss) {
        const bw = Math.max(26, e.radius * 2);
        const bh = 5;
        const bx = -bw / 2;
        const by = (e.flying ? -24 : 0) - e.radius - 11;
        const ratio = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = '#1C1917';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = ratio > 0.5 ? '#22C55E' : ratio > 0.25 ? '#FACC15' : '#EF4444';
        ctx.fillRect(bx, by, bw * ratio, bh);
      }

      ctx.restore();
    }
  }

  private drawPuddles(puddles: PuddleEntity[], time: number): void {
    const { ctx } = this;
    for (const p of puddles) {
      if (!p.active) continue;
      const alpha = Math.min(1, p.life / 0.6) * 0.62;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius, p.radius * 0.68, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(132, 204, 22, ${alpha})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(190, 242, 100, ${alpha})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const bx = Math.sin(time * 5 + p.x) * p.radius * 0.35;
      ctx.beginPath();
      ctx.arc(bx, -3, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(236, 252, 203, ${alpha})`;
      ctx.fill();
      ctx.restore();
    }
  }

  private drawProjectiles(projectiles: ProjectileEntity[]): void {
    const { ctx } = this;
    for (const p of projectiles) {
      if (!p.active) continue;
      ctx.save();
      if (p.kind === 'melon' || p.kind === 'cluster') {
        // Parabolic arc lift + ground shadow
        const arcHeight = p.kind === 'melon' ? 95 : 40;
        const lift = Math.sin(p.flightProgress * Math.PI) * arcHeight;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 4, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(p.x, p.y - lift);
        ctx.beginPath();
        ctx.arc(0, 0, p.kind === 'melon' ? 11 : 7, 0, Math.PI * 2);
        ctx.fillStyle = '#10B981';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#064E3B';
        ctx.stroke();
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.kind === 'melon' ? 6 : 3.5, 0, Math.PI);
        ctx.stroke();
      } else if (p.kind === 'feather') {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-10, -5);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, 5);
        ctx.closePath();
        ctx.fillStyle = '#E0F2FE';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#0284C7';
        ctx.stroke();
      } else if (p.kind === 'goo') {
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = '#84CC16';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#3F6212';
        ctx.stroke();
      } else {
        // Pebble dart
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#F59E0B';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#78350F';
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawParticles(particles: ParticleEntity[]): void {
    const { ctx } = this;
    for (const pt of particles) {
      if (!pt.active) continue;
      const t = 1 - pt.life / pt.maxLife;
      const alpha = Math.max(0, (1 - t) * pt.alpha);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.kind === 'ring') {
        const r = pt.radius + (pt.maxRadius - pt.radius) * t;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(2, 6 * (1 - t));
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawAmberGems(gems: AmberGemEntity[], time: number): void {
    const { ctx } = this;
    for (const g of gems) {
      if (!g.active) continue;
      const pulse = g.age > 4.5 ? Math.sin(time * 14) : Math.sin(time * 4 + g.bouncePhase) * 0.4;
      drawAmberGem(ctx, g.x, g.y, 14, pulse);
    }
  }

  private drawFloatingTexts(texts: FloatingTextEntity[]): void {
    const { ctx } = this;
    for (const ft of texts) {
      if (!ft.active) continue;
      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.round(18 * ft.scale)}px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1C1917';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  private drawSpectacles(state: RenderState): void {
    const { ctx } = this;

    // T-Rex Mega Roar giant cartoon head peek from left
    if (state.roarAnimTimer > 0) {
      const p = Math.sin((state.roarAnimTimer / 0.95) * Math.PI);
      const tx = -120 + p * 220;
      ctx.save();
      ctx.translate(tx, 355);
      // Giant green cartoon T-Rex head
      ctx.beginPath();
      drawRoundRect(ctx, -80, -70, 175, 130, 38);
      ctx.fillStyle = '#16A34A';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#14532D';
      ctx.stroke();
      // Open roaring mouth
      ctx.beginPath();
      ctx.ellipse(65, 25, 48, 34, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#991B1B';
      ctx.fill();
      // Eye
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(38, -28, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.arc(43, -28, 8, 0, Math.PI * 2);
      ctx.fill();
      // Soundwave arcs
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 6;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(105, 18, i * 38, -0.55, 0.55);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Ptero Berry Shower swooping flock
    if (state.showerAnimTimer > 0) {
      const progress = 1 - state.showerAnimTimer / 1.4;
      for (let i = 0; i < 4; i++) {
        const px = -120 + (progress * 1550 - i * 110);
        const py = 120 + i * 52 + Math.sin(state.time * 12 + i) * 14;
        ctx.save();
        ctx.translate(px, py);
        drawHeroDino(ctx, 'ptero', 2, 22, { time: state.time + i });
        ctx.restore();
      }
    }

    // Sunny Valley Mama T-Rex Rescue sneeze spectacle from right
    if (state.rescueAnimTimer > 0) {
      const p = Math.sin((state.rescueAnimTimer / 1.6) * Math.PI);
      const rx = 1410 - p * 230;
      ctx.save();
      ctx.translate(rx, 360);
      ctx.scale(-1, 1);
      ctx.beginPath();
      drawRoundRect(ctx, -85, -75, 185, 140, 42);
      ctx.fillStyle = '#EC4899';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#831843';
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(36, -24, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.arc(41, -24, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.font = "900 44px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#831843';
      ctx.strokeText('ACHOO!', 960, 260);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText('ACHOO!', 960, 260);
      ctx.restore();
    }
  }
}
