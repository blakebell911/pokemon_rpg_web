import Phaser from 'phaser';
import { TYPE_COLORS } from '../settings';

/**
 * Draw the Tera Crown above a Pokemon sprite using Phaser Graphics.
 * Each type has a unique crown shape.
 */
export function drawTeraCrown(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  topY: number,
  teraType: string,
  scale = 1.0,
) {
  const color  = TYPE_COLORS[teraType] ?? 0xcccccc;
  const bright = brighten(color, 80);
  const dim    = darken(color, 60);
  const fn = CROWN_DRAWERS[teraType] ?? drawGenericCrown;
  fn(g, cx, topY, color, bright, dim, scale);
}

// ── Color helpers ──────────────────────────────────────────────────────────

function brighten(hex: number, amt: number): number {
  const r = Math.min(255, ((hex >> 16) & 0xff) + amt);
  const g = Math.min(255, ((hex >> 8) & 0xff) + amt);
  const b = Math.min(255, (hex & 0xff) + amt);
  return (r << 16) | (g << 8) | b;
}
function darken(hex: number, amt: number): number {
  const r = Math.max(0, ((hex >> 16) & 0xff) - amt);
  const g = Math.max(0, ((hex >> 8) & 0xff) - amt);
  const b = Math.max(0, (hex & 0xff) - amt);
  return (r << 16) | (g << 8) | b;
}

// ── Crown drawers ──────────────────────────────────────────────────────────

type CrownFn = (g: Phaser.GameObjects.Graphics, cx: number, ty: number,
                color: number, bright: number, dim: number, s: number) => void;

function drawWaterCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  // Jester-style crystal lobes
  const lobes = [[-28*s, -50*s, 22*s], [0, -65*s, 26*s], [28*s, -50*s, 22*s]];
  for (const [ox, oy, r] of lobes) {
    const c = (ox === 0) ? bright : color;
    g.fillStyle(c, 1); g.fillCircle(cx + ox, ty + oy, r);
    g.fillStyle(brighten(c, 60), 0.5); g.fillCircle(cx + ox - r/4, ty + oy - r/4, r/4);
    g.lineStyle(2, 0xffffff, 0.6); g.strokeCircle(cx + ox, ty + oy, r);
  }
  // Stem
  g.fillStyle(color, 1);
  g.fillRect(cx - 12*s, ty - 15*s, 24*s, 15*s);
  // Center gem
  g.fillStyle(bright, 1);
  drawDiamond(g, cx, ty - 30*s, 10*s, 14*s);
  g.lineStyle(2, 0xffffff, 0.8); strokeDiamond(g, cx, ty - 30*s, 10*s, 14*s);
}

function drawFireCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  const barY = ty - 35*s;
  g.fillStyle(color, 1); g.fillRoundedRect(cx - 40*s, barY - 6*s, 80*s, 12*s, 4);
  for (const ox of [-30*s, 0, 30*s]) {
    g.fillStyle(dim, 1); g.fillRoundedRect(cx + ox - 8*s, barY - 12*s, 16*s, 10*s, 3);
    const h = (ox === 0) ? 30*s : 22*s;
    drawFlame(g, cx + ox, barY - 6*s, h, bright, color);
  }
  g.fillStyle(dim, 1); g.fillRect(cx - 6*s, ty - 36*s, 12*s, 36*s);
  g.fillStyle(bright, 1); drawDiamond(g, cx, ty - 38*s, 8*s, 12*s);
  g.lineStyle(1, 0xffffff, 0.8); strokeDiamond(g, cx, ty - 38*s, 8*s, 12*s);
}

function drawGrassCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (let i = 0; i < 8; i++) {
    const angle = (i * 45 - 90) * Math.PI / 180;
    const r = 30*s;
    const fx = cx + r * Math.cos(angle);
    const fy = ty - 40*s + r * Math.sin(angle);
    g.fillStyle(i % 2 === 0 ? color : bright, 1);
    g.fillCircle(fx, fy, 12*s);
    g.lineStyle(1, bright, 0.5); g.strokeCircle(fx, fy, 12*s);
  }
  g.fillStyle(bright, 1); g.fillCircle(cx, ty - 40*s, 10*s);
  g.lineStyle(2, 0xffffff, 0.6); g.strokeCircle(cx, ty - 40*s, 10*s);
}

function drawElectricCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, sf] of [[-20*s, 0.7], [0, 1.0], [20*s, 0.7]]) {
    drawLightningBolt(g, cx + ox, ty - 10*s, 55*s * sf, (ox === 0) ? bright : color);
  }
}

function drawIceCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  const ccx = cx, ccy = ty - 40*s, r = 35*s;
  for (let i = 0; i < 6; i++) {
    const angle = i * 60 * Math.PI / 180;
    const ex = ccx + r * Math.cos(angle), ey = ccy + r * Math.sin(angle);
    g.lineStyle(Math.max(2, 3*s), color, 1); g.lineBetween(ccx, ccy, ex, ey);
    for (const j of [-1, 1]) {
      const ba = angle + j * 30 * Math.PI / 180;
      const mx = ccx + r/2 * Math.cos(angle), my = ccy + r/2 * Math.sin(angle);
      const bx = mx + 12*s * Math.cos(ba), by = my + 12*s * Math.sin(ba);
      g.lineStyle(Math.max(1, 2*s), bright, 1); g.lineBetween(mx, my, bx, by);
    }
  }
  g.fillStyle(bright, 1); g.fillCircle(ccx, ccy, 8*s);
}

function drawPsychicCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  g.fillStyle(color, 1); g.fillEllipse(cx, ty - 40*s, 50*s, 30*s);
  g.lineStyle(2, bright, 1); g.strokeEllipse(cx, ty - 40*s, 50*s, 30*s);
  g.fillStyle(dim, 1); g.fillCircle(cx, ty - 40*s, 9*s);
  g.lineStyle(2, 0xc864c8, 1); g.strokeCircle(cx, ty - 40*s, 9*s);
}

function drawDarkCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  const pts = [
    cx - 35*s, ty,  cx - 25*s, ty - 30*s, cx - 15*s, ty - 15*s,
    cx - 5*s, ty - 50*s, cx, ty - 35*s, cx + 5*s, ty - 50*s,
    cx + 15*s, ty - 15*s, cx + 25*s, ty - 30*s, cx + 35*s, ty,
  ];
  g.fillStyle(color, 1); g.fillPoints(pairsToPoints(pts), true);
  g.lineStyle(2, bright, 1); g.strokePoints(pairsToPoints(pts), true);
}

function drawGhostCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (let i = 0; i < 5; i++) {
    const ox = (i - 2) * 16*s;
    const h = (i % 2 === 0) ? 40*s : 28*s;
    const pts = [cx + ox - 8*s, ty, cx + ox, ty - h, cx + ox + 8*s, ty];
    g.fillStyle(i === 2 ? bright : color, 1);
    g.fillTriangle(...pts as [number,number,number,number,number,number]);
    g.lineStyle(1, 0xc8c8c8, 0.5);
    g.strokeTriangle(...pts as [number,number,number,number,number,number]);
  }
}

function drawDragonCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, h, tilt] of [[-25*s, 45*s, -15], [0, 65*s, 0], [25*s, 45*s, 15]]) {
    drawHorn(g, cx + ox, ty, h, tilt, (ox === 0) ? bright : color);
  }
}

function drawSteelCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  const ccx = cx, ccy = ty - 40*s, rOut = 28*s, rIn = 18*s;
  for (let i = 0; i < 8; i++) {
    const a = i * 45 * Math.PI / 180;
    const pts: number[] = [];
    for (let j = 0; j < 2; j++) {
      const aa = a + j * 22.5 * Math.PI / 180;
      pts.push(ccx + rOut * Math.cos(aa), ccy + rOut * Math.sin(aa));
    }
    for (let j = 0; j < 2; j++) {
      const aa = a + (22.5 + j * 22.5) * Math.PI / 180;
      pts.push(ccx + rIn * Math.cos(aa), ccy + rIn * Math.sin(aa));
    }
    g.fillStyle(color, 1); g.fillPoints(pairsToPoints(pts), true);
  }
  g.fillStyle(bright, 1); g.fillCircle(ccx, ccy, 12*s);
  g.lineStyle(2, dim, 1); g.strokeCircle(ccx, ccy, 12*s);
}

function drawFairyCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, oy, r] of [[-28*s, -45*s, 10*s], [0, -60*s, 14*s], [28*s, -45*s, 10*s]]) {
    drawStar(g, cx + ox, ty + oy, r, (oy === -60*s) ? bright : color);
  }
  g.fillStyle(dim, 1); g.fillRoundedRect(cx - 30*s, ty - 16*s, 60*s, 14*s, 4);
  g.lineStyle(2, color, 1); g.strokeRoundedRect(cx - 30*s, ty - 16*s, 60*s, 14*s, 4);
}

function drawFightingCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (let i = 0; i < 4; i++) {
    const ox = (i - 1.5) * 20*s;
    const h = (i % 2 === 0) ? 40*s : 55*s;
    g.fillStyle((h > 45*s) ? bright : color, 1);
    g.fillTriangle(cx + ox - 8*s, ty, cx + ox, ty - h, cx + ox + 8*s, ty);
    g.lineStyle(1, 0xffffff, 0.6);
    g.strokeTriangle(cx + ox - 8*s, ty, cx + ox, ty - h, cx + ox + 8*s, ty);
  }
}

function drawPoisonCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, h] of [[-24*s, 35*s], [0, 50*s], [24*s, 35*s]]) {
    g.fillStyle((ox === 0) ? bright : color, 1);
    drawDiamond(g, cx + ox, ty - h, 10*s, 16*s);
    g.lineStyle(1, 0xffffff, 0.5); strokeDiamond(g, cx + ox, ty - h, 10*s, 16*s);
    g.lineStyle(3*s, color, 1); g.lineBetween(cx + ox, ty - h/2, cx + ox, ty - h/2 + 14*s);
    g.fillStyle(color, 1); g.fillCircle(cx + ox, ty - h/2 + 16*s, 5*s);
  }
}

function drawGroundCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, h] of [[-22*s, 35*s], [0, 55*s], [22*s, 35*s]]) {
    const pts = [cx+ox-12*s, ty, cx+ox-5*s, ty-h, cx+ox+5*s, ty-h, cx+ox+12*s, ty];
    g.fillStyle(color, 1); g.fillPoints(pairsToPoints(pts), true);
    g.lineStyle(2, bright, 1); g.strokePoints(pairsToPoints(pts), true);
  }
}

function drawRockCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, h] of [[-28*s, 30*s], [-10*s, 50*s], [10*s, 50*s], [28*s, 30*s]]) {
    g.fillStyle((Math.abs(ox) < 15*s) ? bright : color, 1);
    g.fillTriangle(cx+ox-10*s, ty, cx+ox, ty-h, cx+ox+10*s, ty);
    g.lineStyle(1, 0xffffff, 0.5);
    g.strokeTriangle(cx+ox-10*s, ty, cx+ox, ty-h, cx+ox+10*s, ty);
  }
}

function drawBugCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, curve] of [[-20*s, -1], [20*s, 1]] as [number, number][]) {
    for (let t = 0; t < 20; t++) {
      const frac = t / 19;
      const ax = cx + ox + curve * 15*s * frac;
      const ay = ty - frac * 55*s;
      g.fillStyle(color, 1); g.fillCircle(ax, ay, Math.max(1, (1-frac)*5*s));
    }
    g.fillStyle(bright, 1); g.fillCircle(cx + ox + curve * 15*s, ty - 55*s, 8*s);
    g.lineStyle(2, 0xffffff, 0.6); g.strokeCircle(cx + ox + curve * 15*s, ty - 55*s, 8*s);
  }
}

function drawFlyingCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, h, tilt] of [[-30*s, 45*s, -25], [-10*s, 58*s, -8], [10*s, 58*s, 8], [30*s, 45*s, 25]]) {
    drawFeather(g, cx+ox, ty, h, tilt, (Math.abs(tilt) < 15) ? bright : color);
  }
}

function drawNormalCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, r, dy] of [[-22*s, 10*s, 0], [0, 14*s, 10*s], [22*s, 10*s, 0]]) {
    g.fillStyle((dy > 0) ? bright : color, 1);
    drawDiamond(g, cx+ox, ty - 40*s - dy, r, r * 1.4);
    g.lineStyle(2, 0xffffff, 0.7); strokeDiamond(g, cx+ox, ty - 40*s - dy, r, r * 1.4);
  }
  g.fillStyle(dim, 1); g.fillRoundedRect(cx - 35*s, ty - 14*s, 70*s, 12*s, 4);
}

function drawGenericCrown(g: Phaser.GameObjects.Graphics, cx: number, ty: number, color: number, bright: number, dim: number, s: number) {
  for (const [ox, isCenter] of [[-20*s, false], [0, true], [20*s, false]]) {
    const h = isCenter ? 50*s : 35*s;
    g.fillStyle(isCenter ? bright : color, 1);
    drawDiamond(g, cx+ox, ty-h, 10*s, 18*s);
    g.lineStyle(1, 0xffffff, 0.6); strokeDiamond(g, cx+ox, ty-h, 10*s, 18*s);
  }
}

// ── Primitives ─────────────────────────────────────────────────────────────

function drawDiamond(g: Phaser.GameObjects.Graphics, cx: number, cy: number, hw: number, hh: number) {
  g.fillPoints([
    { x: cx, y: cy-hh }, { x: cx+hw, y: cy },
    { x: cx, y: cy+hh }, { x: cx-hw, y: cy },
  ], true);
}

function strokeDiamond(g: Phaser.GameObjects.Graphics, cx: number, cy: number, hw: number, hh: number) {
  g.strokePoints([
    { x: cx, y: cy-hh }, { x: cx+hw, y: cy },
    { x: cx, y: cy+hh }, { x: cx-hw, y: cy },
  ], true);
}

function drawFlame(g: Phaser.GameObjects.Graphics, cx: number, baseY: number, height: number, color: number, dim: number) {
  g.fillStyle(color, 1);
  g.fillTriangle(cx - height/4, baseY, cx, baseY - height, cx + height/4, baseY);
  g.fillStyle(0xfff064, 1);
  g.fillTriangle(cx - height/10, baseY - height/4, cx, baseY - height*3/4, cx + height/10, baseY - height/4);
}

function drawLightningBolt(g: Phaser.GameObjects.Graphics, cx: number, baseY: number, height: number, color: number) {
  g.fillStyle(color, 1);
  g.fillPoints([
    { x: cx+8, y: baseY-height }, { x: cx-4, y: baseY-height/2 },
    { x: cx+4, y: baseY-height/2 }, { x: cx-8, y: baseY },
  ], true);
  g.lineStyle(1, 0xffffff, 0.6);
  g.strokePoints([
    { x: cx+8, y: baseY-height }, { x: cx-4, y: baseY-height/2 },
    { x: cx+4, y: baseY-height/2 }, { x: cx-8, y: baseY },
  ], true);
}

function drawHorn(g: Phaser.GameObjects.Graphics, cx: number, baseY: number, height: number, tiltDeg: number, color: number) {
  const tiltX = Math.tan(tiltDeg * Math.PI / 180) * height;
  g.fillStyle(color, 1);
  g.fillTriangle(cx-8, baseY, cx+tiltX, baseY-height, cx+8, baseY);
  g.lineStyle(1, 0xffffff, 0.5);
  g.strokeTriangle(cx-8, baseY, cx+tiltX, baseY-height, cx+8, baseY);
}

function drawStar(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, color: number) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const angle = (i * 36 - 90) * Math.PI / 180;
    const radius = (i % 2 === 0) ? r : r/2;
    pts.push({ x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) });
  }
  g.fillStyle(color, 1); g.fillPoints(pts, true);
  g.lineStyle(1, 0xffffff, 0.6); g.strokePoints(pts, true);
}

function drawFeather(g: Phaser.GameObjects.Graphics, cx: number, baseY: number, height: number, tiltDeg: number, color: number) {
  const tiltX = Math.tan(tiltDeg * Math.PI / 180) * height;
  g.fillStyle(color, 1);
  g.fillPoints([
    { x: cx-5, y: baseY }, { x: cx+tiltX-2, y: baseY-height },
    { x: cx+tiltX+2, y: baseY-height }, { x: cx+5, y: baseY },
  ], true);
}

function pairsToPoints(flat: number[]): Phaser.Types.Math.Vector2Like[] {
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push({ x: flat[i], y: flat[i+1] });
  return pts;
}

const CROWN_DRAWERS: Record<string, CrownFn> = {
  Normal: drawNormalCrown, Fire: drawFireCrown, Water: drawWaterCrown,
  Electric: drawElectricCrown, Grass: drawGrassCrown, Ice: drawIceCrown,
  Fighting: drawFightingCrown, Poison: drawPoisonCrown, Ground: drawGroundCrown,
  Flying: drawFlyingCrown, Psychic: drawPsychicCrown, Bug: drawBugCrown,
  Rock: drawRockCrown, Ghost: drawGhostCrown, Dragon: drawDragonCrown,
  Dark: drawDarkCrown, Steel: drawSteelCrown, Fairy: drawFairyCrown,
};
