import { drawRoundRect } from './canvasPaths';
import { ENEMIES } from './data/enemies';
import { TOWERS } from './data/towers';
import type { EnemyId, HatId, TowerId, TowerLevel } from './types';

export function drawAmberGem(ctx: CanvasRenderingContext2D, x: number, y: number, r = 14, pulse = 0): void {
  ctx.save();
  ctx.translate(x, y);
  const s = 1 + pulse * 0.12;
  ctx.scale(s, s);

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const rx = Math.cos(a) * r;
    const ry = Math.sin(a) * r * 1.1;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r * 1.15);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.55, '#F59E0B');
  grad.addColorStop(1, '#D97706');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(1.8, r * 0.16);
  ctx.strokeStyle = '#92400E';
  ctx.stroke();

  // Inner facet highlight
  ctx.beginPath();
  ctx.moveTo(-r * 0.35, -r * 0.55);
  ctx.lineTo(r * 0.12, -r * 0.72);
  ctx.lineTo(r * 0.25, -r * 0.15);
  ctx.lineTo(-r * 0.22, -r * 0.08);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fill();
  ctx.restore();
}

export function drawSillyHat(
  ctx: CanvasRenderingContext2D,
  hatId: HatId,
  r: number,
  time = 0,
): void {
  ctx.save();
  ctx.translate(0, -0.78 * r);
  const lw = Math.max(1.6, r * 0.09);

  if (hatId === 'party_hat') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.78);
    ctx.lineTo(r * 0.44, r * 0.12);
    ctx.lineTo(-r * 0.44, r * 0.12);
    ctx.closePath();
    ctx.fillStyle = '#14B8A6';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#115E59';
    ctx.stroke();

    // Coral stripes
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.34);
    ctx.lineTo(r * 0.24, -r * 0.16);
    ctx.moveTo(-r * 0.32, -r * 0.06);
    ctx.lineTo(r * 0.35, r * 0.06);
    ctx.stroke();

    // Pom-pom
    ctx.beginPath();
    ctx.arc(0, -r * 0.82, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = lw * 0.8;
    ctx.strokeStyle = '#92400E';
    ctx.stroke();
  } else if (hatId === 'pixel_shades') {
    // Positioned slightly lower across the dino's eyes
    ctx.translate(0, r * 0.62);
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-r * 0.62, -r * 0.14, r * 1.24, r * 0.1);
    ctx.fillRect(-r * 0.56, -r * 0.14, r * 0.46, r * 0.3);
    ctx.fillRect(r * 0.1, -r * 0.14, r * 0.46, r * 0.3);
    // Crisp white diagonal pixel shine
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-r * 0.46, -r * 0.06, r * 0.1, r * 0.1);
    ctx.fillRect(-r * 0.36, r * 0.02, r * 0.1, r * 0.1);
    ctx.fillRect(r * 0.2, -r * 0.06, r * 0.1, r * 0.1);
    ctx.fillRect(r * 0.3, r * 0.02, r * 0.1, r * 0.1);
  } else if (hatId === 'viking_helmet') {
    // Curved ivory horns
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.45, -r * 0.06);
      ctx.quadraticCurveTo(side * r * 0.86, -r * 0.22, side * r * 0.72, -r * 0.62);
      ctx.quadraticCurveTo(side * r * 0.64, -r * 0.3, side * r * 0.38, -r * 0.22);
      ctx.closePath();
      ctx.fillStyle = '#FEF3C7';
      ctx.fill();
      ctx.lineWidth = lw * 0.85;
      ctx.strokeStyle = '#78350F';
      ctx.stroke();
    }
    // Steel dome
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.52, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#94A3B8';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#334155';
    ctx.stroke();
    // Golden rim
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-r * 0.54, -r * 0.02, r * 1.08, r * 0.16);
    ctx.strokeStyle = '#78350F';
    ctx.strokeRect(-r * 0.54, -r * 0.02, r * 1.08, r * 0.16);
  } else if (hatId === 'pirate_bandana') {
    // Tied crimson side tails
    ctx.beginPath();
    ctx.moveTo(r * 0.48, -r * 0.02);
    ctx.lineTo(r * 0.86, -r * 0.18);
    ctx.lineTo(r * 0.76, r * 0.12);
    ctx.closePath();
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.lineWidth = lw * 0.8;
    ctx.strokeStyle = '#7F1D1D';
    ctx.stroke();

    // Main wrap
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.54, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#7F1D1D';
    ctx.stroke();

    // White polka dots + gold paw emblem
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.1, r * 0.06, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.12, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -r * 0.14, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (hatId === 'golden_crown') {
    const twinkle = 0.85 + Math.sin(time * 5) * 0.15;
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, r * 0.12);
    ctx.lineTo(-r * 0.54, -r * 0.42);
    ctx.lineTo(-r * 0.2, -r * 0.14);
    ctx.lineTo(0, -r * 0.58);
    ctx.lineTo(r * 0.2, -r * 0.14);
    ctx.lineTo(r * 0.54, -r * 0.42);
    ctx.lineTo(r * 0.48, r * 0.12);
    ctx.closePath();
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#92400E';
    ctx.stroke();

    // Ruby & turquoise gems
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, -r * 0.04, r * 0.11 * twinkle, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(-r * 0.28, 0, r * 0.08, 0, Math.PI * 2);
    ctx.arc(r * 0.28, 0, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (hatId === 'explorer_pith') {
    // Wide curved safari brim
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 0.72, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#B59B72';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#78350F';
    ctx.stroke();

    // Domed khaki-tan crown
    ctx.beginPath();
    ctx.arc(0, r * 0.06, r * 0.5, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#D6C29F';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#78350F';
    ctx.stroke();

    // Olive safari band + brass buckle
    ctx.fillStyle = '#4D7C0F';
    ctx.fillRect(-r * 0.5, -r * 0.06, r * 1.0, r * 0.16);
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = lw * 0.7;
    ctx.strokeRect(-r * 0.5, -r * 0.06, r * 1.0, r * 0.16);

    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-r * 0.12, -r * 0.08, r * 0.24, r * 0.2);
    ctx.strokeStyle = '#78350F';
    ctx.strokeRect(-r * 0.12, -r * 0.08, r * 0.24, r * 0.2);
  } else if (hatId === 'jungle_leaf') {
    // Woven emerald-vine circlet
    ctx.beginPath();
    ctx.ellipse(0, r * 0.06, r * 0.56, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#15803D';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#14532D';
    ctx.stroke();

    // 5 radiating tropical leaves
    const leafAngles = [-0.95, -0.45, 0, 0.45, 0.95];
    for (let i = 0; i < leafAngles.length; i++) {
      const ang = leafAngles[i];
      ctx.save();
      ctx.translate(Math.sin(ang) * r * 0.36, -r * 0.04);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.28, r * 0.15, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#22C55E' : '#4ADE80';
      ctx.fill();
      ctx.lineWidth = lw * 0.8;
      ctx.strokeStyle = '#14532D';
      ctx.stroke();
      ctx.restore();
    }

    // Hibiscus pink flower tucked on the left
    const fx = -r * 0.38;
    const fy = -r * 0.08;
    ctx.fillStyle = '#F472B6';
    for (let p = 0; p < 5; p++) {
      const a = (p * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * r * 0.11, fy + Math.sin(a) * r * 0.11, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(fx, fy, r * 0.075, 0, Math.PI * 2);
    ctx.fill();
  } else if (hatId === 'swamp_frog') {
    // Plush lime-green frog hood dome
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.56, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#65A30D';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#365314';
    ctx.stroke();

    // Soft highlight crescent
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.18, r * 0.34, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#84CC16';
    ctx.fill();

    // Two big cute protruding frog eyes
    for (const side of [-1, 1]) {
      const ex = side * r * 0.28;
      const ey = -r * 0.42;
      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#65A30D';
      ctx.fill();
      ctx.lineWidth = lw * 0.85;
      ctx.strokeStyle = '#365314';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.13, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex + side * r * 0.02, ey, r * 0.07, 0, Math.PI * 2);
      ctx.fillStyle = '#1C1917';
      ctx.fill();
    }

    // Rosy cheeks
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, r * 0.0, r * 0.09, r * 0.06, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.32, r * 0.0, r * 0.09, r * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (hatId === 'glacier_beanie') {
    // Sky-blue knit dome
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.52, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#0284C7';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#0C4A6E';
    ctx.stroke();

    // Chevron stripe
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.12);
    ctx.lineTo(-r * 0.22, -r * 0.28);
    ctx.lineTo(0, -r * 0.12);
    ctx.lineTo(r * 0.22, -r * 0.28);
    ctx.lineTo(r * 0.44, -r * 0.12);
    ctx.lineWidth = Math.max(2, r * 0.11);
    ctx.strokeStyle = '#38BDF8';
    ctx.stroke();

    // Folded ice-white cuff with vertical stitch ticks
    drawRoundRect(ctx, -r * 0.56, -r * 0.05, r * 1.12, r * 0.22, r * 0.08);
    ctx.fillStyle = '#E0F2FE';
    ctx.fill();
    ctx.lineWidth = lw * 0.85;
    ctx.strokeStyle = '#0C4A6E';
    ctx.stroke();

    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = Math.max(1.2, r * 0.05);
    for (let sx = -0.38; sx <= 0.38; sx += 0.19) {
      ctx.beginPath();
      ctx.moveTo(sx * r, -r * 0.02);
      ctx.lineTo(sx * r, r * 0.14);
      ctx.stroke();
    }

    // Fluffy white snow pom-pom
    ctx.beginPath();
    ctx.arc(0, -r * 0.5, r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.lineWidth = lw * 0.8;
    ctx.strokeStyle = '#0284C7';
    ctx.stroke();
  } else if (hatId === 'volcano_visor') {
    // Swept fiery crimson/gold plume
    ctx.beginPath();
    ctx.moveTo(-r * 0.08, -r * 0.42);
    ctx.quadraticCurveTo(r * 0.18, -r * 0.88, r * 0.58, -r * 0.52);
    ctx.quadraticCurveTo(r * 0.26, -r * 0.54, r * 0.12, -r * 0.34);
    ctx.closePath();
    ctx.fillStyle = '#EF4444';
    ctx.fill();
    ctx.lineWidth = lw * 0.8;
    ctx.strokeStyle = '#7F1D1D';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -r * 0.42);
    ctx.quadraticCurveTo(r * 0.16, -r * 0.72, r * 0.4, -r * 0.52);
    ctx.quadraticCurveTo(r * 0.18, -r * 0.48, r * 0.08, -r * 0.36);
    ctx.closePath();
    ctx.fillStyle = '#FACC15';
    ctx.fill();

    // Forged obsidian knight helm dome
    ctx.beginPath();
    ctx.arc(0, r * 0.12, r * 0.54, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#0F172A';
    ctx.stroke();

    // Visor band + glowing molten-lava eye slit
    drawRoundRect(ctx, -r * 0.48, -r * 0.14, r * 0.96, r * 0.22, r * 0.06);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = lw * 0.75;
    ctx.stroke();

    const glowGrad = ctx.createLinearGradient(-r * 0.34, 0, r * 0.34, 0);
    glowGrad.addColorStop(0, '#F97316');
    glowGrad.addColorStop(0.5, '#FACC15');
    glowGrad.addColorStop(1, '#F97316');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(-r * 0.36, -r * 0.06, r * 0.72, r * 0.08);
  } else if (hatId === 'pangaea_crown') {
    const twinkle = 0.86 + Math.sin(time * 5.5) * 0.14;
    // Soft golden twinkle halo
    ctx.save();
    ctx.globalAlpha = 0.26 * twinkle;
    ctx.beginPath();
    ctx.arc(0, -r * 0.22, r * 0.68, 0, Math.PI * 2);
    ctx.fillStyle = '#FEF08A';
    ctx.fill();
    ctx.restore();

    // Grand 5-point royal gold crown
    ctx.beginPath();
    ctx.moveTo(-r * 0.54, r * 0.14);
    ctx.lineTo(-r * 0.6, -r * 0.36);
    ctx.lineTo(-r * 0.34, -r * 0.12);
    ctx.lineTo(-r * 0.24, -r * 0.52);
    ctx.lineTo(-r * 0.1, -r * 0.16);
    ctx.lineTo(0, -r * 0.66);
    ctx.lineTo(r * 0.1, -r * 0.16);
    ctx.lineTo(r * 0.24, -r * 0.52);
    ctx.lineTo(r * 0.34, -r * 0.12);
    ctx.lineTo(r * 0.6, -r * 0.36);
    ctx.lineTo(r * 0.54, r * 0.14);
    ctx.closePath();
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#92400E';
    ctx.stroke();

    // Crown shine highlight
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-r * 0.44, r * 0.02, r * 0.88, r * 0.07);

    // 3 gleaming continent jewels (emerald, sapphire, ruby)
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.02, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -r * 0.06, r * 0.12 * twinkle, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(r * 0.3, -r * 0.02, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHeroDino(
  ctx: CanvasRenderingContext2D,
  towerId: TowerId,
  level: TowerLevel,
  r = 24,
  options?: {
    facingLeft?: boolean;
    recoil?: number;
    hat?: HatId | null;
    time?: number;
  },
): void {
  const def = TOWERS[towerId];
  const facingLeft = options?.facingLeft ?? false;
  const recoil = options?.recoil ?? 0;
  const hat = options?.hat ?? null;
  const time = options?.time ?? 0;

  ctx.save();
  if (facingLeft) ctx.scale(-1, 1);

  // Squash-and-stretch on attack
  const sx = 1 + recoil * 0.15;
  const sy = 1 - recoil * 0.15;
  ctx.scale(sx, sy);

  const lw = Math.max(2, r * 0.105);

  // Lv.3 glowing halo ring behind hero
  if (level === 3) {
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.16, 0, Math.PI * 2);
    ctx.strokeStyle =
      towerId === 'dilopho'
        ? 'rgba(132, 204, 22, 0.7)'
        : towerId === 'ptero'
          ? 'rgba(56, 189, 248, 0.7)'
          : 'rgba(250, 204, 21, 0.7)';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.stroke();
  }

  // Distinct per-dino silhouette features behind body
  if (towerId === 'dilopho') {
    // Scalloped neon-lime ear frills
    const frillScale = level >= 2 ? 1.25 : 0.92;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * r * 0.76, -r * 0.1, r * 0.36 * frillScale, r * 0.56 * frillScale, side * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#84CC16';
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = def.outlineColor;
      ctx.stroke();
    }
  } else if (towerId === 'ptero') {
    // Swept sky-blue wings
    const wingSpan = level >= 2 ? 1.38 : 1.05;
    const flap = Math.sin(time * 7) * r * 0.12;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.3, 0);
      ctx.quadraticCurveTo(side * r * 0.95 * wingSpan, -r * 0.55 + flap, side * r * 1.15 * wingSpan, r * 0.12 + flap);
      ctx.quadraticCurveTo(side * r * 0.7, r * 0.25, side * r * 0.3, r * 0.2);
      ctx.closePath();
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = def.outlineColor;
      ctx.stroke();
    }
  } else if (towerId === 'stego') {
    // Pink rounded back plates
    const plateCount = level >= 2 ? 5 : 3;
    for (let i = 0; i < plateCount; i++) {
      const a = -Math.PI * 0.85 + (i / (plateCount - 1)) * Math.PI * 0.7;
      const px = Math.cos(a) * r * 0.88;
      const py = Math.sin(a) * r * 0.88;
      ctx.beginPath();
      ctx.arc(px, py, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#F472B6';
      ctx.fill();
      ctx.lineWidth = lw * 0.85;
      ctx.strokeStyle = def.outlineColor;
      ctx.stroke();
    }
  } else if (towerId === 'ankylo') {
    // Club tail on left
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.25);
    ctx.lineTo(-r * 1.02, r * 0.1);
    ctx.lineWidth = Math.max(4, r * 0.22);
    ctx.strokeStyle = def.outlineColor;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 1.06, r * 0.06, level >= 2 ? r * 0.34 : r * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = level === 3 ? '#FB923C' : '#F59E0B';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = def.outlineColor;
    ctx.stroke();
  }

  // Main plump chibi body
  ctx.beginPath();
  ctx.ellipse(0, r * 0.08, r * 0.82, r * 0.78, 0, 0, Math.PI * 2);
  ctx.fillStyle = def.color;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = def.outlineColor;
  ctx.stroke();

  // Belly highlight
  ctx.beginPath();
  ctx.ellipse(r * 0.08, r * 0.28, r * 0.45, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fillStyle = def.highlightColor;
  ctx.fill();

  // Top-left specular shine
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.32, r * 0.2, r * 0.11, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fill();

  // Character-specific details
  if (towerId === 'raptor') {
    // 2 dark back stripes
    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.35);
    ctx.lineTo(-r * 0.22, -r * 0.15);
    ctx.moveTo(-r * 0.56, -r * 0.05);
    ctx.lineTo(-r * 0.32, r * 0.08);
    ctx.stroke();
    // Lv.2+ green explorer bandana
    if (level >= 2) {
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(-r * 0.72, -r * 0.42, r * 1.44, r * 0.2);
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = lw * 0.7;
      ctx.strokeRect(-r * 0.72, -r * 0.42, r * 1.44, r * 0.2);
    }
  } else if (towerId === 'ankylo') {
    // Cream armor studs
    ctx.fillStyle = level >= 2 ? '#F59E0B' : '#FDE68A';
    for (const sxPos of [-0.4, 0, 0.4]) {
      ctx.beginPath();
      ctx.arc(sxPos * r, -r * 0.32, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = lw * 0.65;
      ctx.strokeStyle = def.outlineColor;
      ctx.stroke();
    }
  } else if (towerId === 'ptero') {
    // Yellow beak pointing right
    ctx.beginPath();
    ctx.moveTo(r * 0.55, -r * 0.1);
    ctx.lineTo(r * 1.08, r * 0.04);
    ctx.lineTo(r * 0.52, r * 0.2);
    ctx.closePath();
    ctx.fillStyle = '#FDE047';
    ctx.fill();
    ctx.lineWidth = lw * 0.85;
    ctx.strokeStyle = '#92400E';
    ctx.stroke();
  } else if (towerId === 'brachio') {
    // Leafy canopy sprout on top
    const leafCount = level >= 2 ? 3 : 2;
    for (let i = 0; i < leafCount; i++) {
      const angle = -0.6 + (i / Math.max(1, leafCount - 1)) * 1.2;
      ctx.beginPath();
      ctx.ellipse(Math.sin(angle) * r * 0.38, -r * 0.72, r * 0.28, r * 0.16, angle, 0, Math.PI * 2);
      ctx.fillStyle = '#4ADE80';
      ctx.fill();
      ctx.lineWidth = lw * 0.75;
      ctx.strokeStyle = '#064E3B';
      ctx.stroke();
    }
    if (level >= 2) {
      // Glowing amber fruit hanging
      ctx.beginPath();
      ctx.arc(r * 0.44, -r * 0.48, r * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      ctx.lineWidth = lw * 0.65;
      ctx.strokeStyle = '#92400E';
      ctx.stroke();
    }
  }

  // Expressive chibi eyes
  const eyeY = -r * 0.08;
  for (const ex of [-r * 0.14, r * 0.32]) {
    ctx.beginPath();
    ctx.arc(ex, eyeY, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = lw * 0.6;
    ctx.strokeStyle = '#1C1917';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ex + r * 0.04, eyeY, r * 0.085, 0, Math.PI * 2);
    ctx.fillStyle = '#1C1917';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(ex + r * 0.01, eyeY - r * 0.05, r * 0.035, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }

  // Cute smile
  ctx.beginPath();
  ctx.arc(r * 0.1, r * 0.12, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = def.outlineColor;
  ctx.lineWidth = Math.max(1.6, r * 0.08);
  ctx.stroke();

  // Lv.3 default golden crown (unless player equipped a Silly Hat)
  if (hat) {
    drawSillyHat(ctx, hat, r, time);
  } else if (level === 3) {
    drawSillyHat(ctx, 'golden_crown', r * 0.82, time);
  }

  ctx.restore();
}

export function drawCritter(
  ctx: CanvasRenderingContext2D,
  enemyId: EnemyId,
  r: number,
  options?: {
    wobble?: number;
    hitFlash?: boolean;
    slowed?: boolean;
    stunned?: boolean;
    flyingOffset?: boolean;
  },
): void {
  const def = ENEMIES[enemyId];
  const wobble = options?.wobble ?? 0;
  const hitFlash = options?.hitFlash ?? false;
  const slowed = options?.slowed ?? false;
  const stunned = options?.stunned ?? false;
  const flyingOffset = options?.flyingOffset ?? false;

  ctx.save();

  // Ground shadow (extra prominent for Ash Bat hovering 24px above trail)
  const liftY = enemyId === 'ash_bat' && flyingOffset ? -24 : 0;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.55, r * 0.85, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fillStyle = enemyId === 'ash_bat' ? 'rgba(15, 23, 42, 0.36)' : 'rgba(15, 23, 42, 0.24)';
  ctx.fill();

  ctx.translate(0, liftY);

  const squishX = 1 + Math.sin(wobble * 6) * 0.08;
  const squishY = 1 - Math.sin(wobble * 6) * 0.08;
  ctx.scale(squishX, squishY);

  const primary = hitFlash ? '#FFFFFF' : slowed ? '#84CC16' : def.primaryColor;
  const secondary = hitFlash ? '#FFFFFF' : def.secondaryColor;
  const lw = Math.max(1.8, r * 0.11);

  if (enemyId === 'tar_blob') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = def.outlineColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.32, r * 0.25, r * 0.14, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = secondary;
    ctx.fill();

    // Mismatched googly eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.05, r * 0.28, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.1, r * 0.21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.05, r * 0.12, 0, Math.PI * 2);
    ctx.arc(r * 0.31, -r * 0.1, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemyId === 'ember_imp') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25);
    ctx.quadraticCurveTo(r * 1.1, -r * 0.2, r * 0.78, r * 0.75);
    ctx.quadraticCurveTo(0, r * 1.15, -r * 0.78, r * 0.75);
    ctx.quadraticCurveTo(-r * 1.1, -r * 0.2, 0, -r * 1.25);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = def.outlineColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = secondary;
    ctx.fill();

    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-r * 0.25, r * 0.05, r * 0.14, 0, Math.PI * 2);
    ctx.arc(r * 0.25, r * 0.05, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemyId === 'rock_beetle') {
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.1, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.lineWidth = lw * 1.2;
    ctx.strokeStyle = def.outlineColor;
    ctx.stroke();

    // Glowing lava armor cracks
    ctx.strokeStyle = secondary;
    ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.35);
    ctx.lineTo(0, 0);
    ctx.lineTo(r * 0.5, -r * 0.25);
    ctx.moveTo(0, 0);
    ctx.lineTo(-r * 0.15, r * 0.5);
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.2, r * 0.13, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.2, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemyId === 'pebble_swarm') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = def.outlineColor;
    ctx.stroke();
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.25, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(r * 0.2, -r * 0.1, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(r * 0.24, -r * 0.1, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemyId === 'ash_bat') {
    const flap = Math.sin(wobble * 14) * r * 0.45;
    // Jagged bat wings
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.25, 0);
      ctx.lineTo(side * r * 1.35, -r * 0.45 + flap);
      ctx.lineTo(side * r * 1.05, r * 0.35 + flap * 0.5);
      ctx.lineTo(side * r * 0.55, r * 0.1);
      ctx.closePath();
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.lineWidth = lw * 0.85;
      ctx.strokeStyle = def.outlineColor;
      ctx.stroke();
    }
    // Round smoky body
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = def.outlineColor;
    ctx.stroke();
    // Bright amber eyes
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.08, r * 0.14, 0, Math.PI * 2);
    ctx.arc(r * 0.22, -r * 0.08, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemyId === 'magma_golem') {
    // Horns
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.4, -r * 0.65);
      ctx.lineTo(side * r * 0.82, -r * 1.15);
      ctx.lineTo(side * r * 0.72, -r * 0.42);
      ctx.closePath();
      ctx.fillStyle = '#44403C';
      ctx.fill();
      ctx.lineWidth = lw * 0.8;
      ctx.strokeStyle = def.outlineColor;
      ctx.stroke();
    }
    // Massive obsidian body
    ctx.beginPath();
    drawRoundRect(ctx, -r * 0.92, -r * 0.85, r * 1.84, r * 1.7, r * 0.45);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.lineWidth = lw * 1.15;
    ctx.strokeStyle = def.outlineColor;
    ctx.stroke();
    // Molten chest core
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.2);
    ctx.lineTo(r * 0.36, r * 0.22);
    ctx.lineTo(0, r * 0.6);
    ctx.lineTo(-r * 0.36, r * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // Glowing angry eyes
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-r * 0.45, -r * 0.44, r * 0.28, r * 0.16);
    ctx.fillRect(r * 0.17, -r * 0.44, r * 0.28, r * 0.16);
  }

  // Orbiting stun stars
  if (stunned) {
    for (let i = 0; i < 3; i++) {
      const a = wobble * 6 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * r * 0.85;
      const sy = -r * 0.95 + Math.sin(a) * r * 0.22;
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(3, r * 0.16), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawGoldenEgg(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 15,
  mood: 'calm' | 'nervous' | 'cheer' = 'calm',
  time = 0,
): void {
  ctx.save();
  let ox = 0;
  let oy = 0;
  if (mood === 'nervous') {
    ox = Math.sin(time * 38) * 1.5;
  } else if (mood === 'cheer') {
    oy = -Math.abs(Math.sin(time * 9)) * 8;
  }
  ctx.translate(x + ox, y + oy);

  // Egg shell
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.78, r, 0, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.3, 1, 0, 0, r);
  grad.addColorStop(0, '#FEF9C3');
  grad.addColorStop(0.55, '#FACC15');
  grad.addColorStop(1, '#CA8A04');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(1.8, r * 0.13);
  ctx.strokeStyle = '#92400E';
  ctx.stroke();

  // Face
  if (mood === 'cheer') {
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = Math.max(1.8, r * 0.12);
    for (const ex of [-r * 0.22, r * 0.22]) {
      ctx.beginPath();
      ctx.arc(ex, -r * 0.04, r * 0.12, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, r * 0.14, r * 0.16, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else if (mood === 'nervous') {
    // Wide glancing eyes + sweat drop
    for (const ex of [-r * 0.24, r * 0.24]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, -r * 0.06, r * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.arc(ex - r * 0.05, -r * 0.06, r * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, r * 0.26, r * 0.12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Bobbing sky-blue sweat drop
    const dropY = -r * 0.45 + Math.sin(time * 8) * 2;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(r * 0.56, dropY, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.04, r * 0.09, 0, Math.PI * 2);
    ctx.arc(r * 0.22, -r * 0.04, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}
