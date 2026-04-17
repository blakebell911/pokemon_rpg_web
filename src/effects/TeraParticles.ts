import Phaser from 'phaser';
import { TYPE_COLORS } from '../settings';

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  lifetime: number;
  maxLife: number;
  color: number;
  size: number;
  shape: 'diamond' | 'circle' | 'hex';
}

interface Ring {
  r: number;
  alpha: number;
  speed: number;
  color: number;
  done: boolean;
}

export class TeraParticleSystem {
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  activeTeraType: string | null = null;
  private shimmerTimer = 0;

  activate(cx: number, cy: number, teraType: string) {
    const color = TYPE_COLORS[teraType] ?? 0xcccccc;
    this.activeTeraType = teraType;

    // Burst
    for (let i = 0; i < 60; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 160;
      this.particles.push({
        x: cx, y: cy,
        vx: speed * Math.cos(angle), vy: speed * Math.sin(angle),
        lifetime: 0.6 + Math.random() * 1.0,
        maxLife: 1.6,
        color,
        size: 3 + Math.random() * 6,
        shape: (['diamond', 'circle', 'hex'] as const)[Math.floor(Math.random() * 3)],
      });
    }

    // Rings
    for (let i = 0; i < 4; i++) {
      this.rings.push({ r: 0, alpha: 0.8 - i * 0.12, speed: 250 + i * 80, color, done: false });
    }
  }

  deactivate() { this.activeTeraType = null; }

  update(dt: number, cx?: number, cy?: number) {
    // Update particles
    this.particles = this.particles.filter(p => p.lifetime > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.92; p.vy *= 0.92;
      p.vy += 30 * dt;
      p.lifetime -= dt;
    }

    // Update rings
    for (const ring of this.rings) {
      ring.r += ring.speed * dt;
      ring.alpha = Math.max(0, ring.alpha - 0.7 * dt);
      if (ring.alpha <= 0) ring.done = true;
    }
    this.rings = this.rings.filter(r => !r.done);

    // Shimmer
    if (this.activeTeraType && cx !== undefined && cy !== undefined) {
      this.shimmerTimer -= dt;
      if (this.shimmerTimer <= 0) {
        this.shimmerTimer = 0.08;
        const color = TYPE_COLORS[this.activeTeraType] ?? 0xcccccc;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 80,
          y: cy + (Math.random() - 0.5) * 120 - 20,
          vx: (Math.random() - 0.5) * 20,
          vy: -30 - Math.random() * 30,
          lifetime: 0.3 + Math.random() * 0.5,
          maxLife: 0.8,
          color, size: 2 + Math.random() * 4, shape: 'diamond',
        });
      }
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    g.clear();

    // Rings
    for (const ring of this.rings) {
      g.lineStyle(4, ring.color, ring.alpha);
      g.strokeCircle(0, 0, ring.r);  // drawn at 0,0 — caller positions
    }

    // Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.lifetime / p.maxLife);
      const r = p.size;
      if (p.shape === 'diamond') {
        g.fillStyle(p.color, alpha);
        g.fillPoints([
          { x: p.x, y: p.y - r }, { x: p.x + r, y: p.y },
          { x: p.x, y: p.y + r }, { x: p.x - r, y: p.y },
        ], true);
      } else if (p.shape === 'circle') {
        g.fillStyle(p.color, alpha);
        g.fillCircle(p.x, p.y, r);
      } else {
        // hex
        g.fillStyle(p.color, alpha);
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = i * 60 * Math.PI / 180;
          pts.push({ x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) });
        }
        g.fillPoints(pts, true);
      }
    }
  }

  get ringsActive(): boolean { return this.rings.length > 0; }
}
