import Phaser from 'phaser';
import { SCREEN_WIDTH, SCREEN_HEIGHT, TYPE_COLORS } from '../settings';

export class TitleScene extends Phaser.Scene {
  constructor() { super('TitleScene'); }

  create() {
    // Gradient background
    const bg = this.add.graphics();
    for (let y = 0; y < SCREEN_HEIGHT; y++) {
      const t = y / SCREEN_HEIGHT;
      const r = Math.floor(5 + 10 * t);
      const g2 = Math.floor(5 + 15 * t);
      const b = Math.floor(20 + 40 * t);
      bg.lineStyle(1, (r << 16) | (g2 << 8) | b, 1);
      bg.lineBetween(0, y, SCREEN_WIDTH, y);
    }

    // Orbiting type gems
    const gemsGfx = this.add.graphics();
    const types = Object.entries(TYPE_COLORS);
    let angle = 0;
    this.time.addEvent({
      loop: true, delay: 16,
      callback: () => {
        angle += 0.3;
        gemsGfx.clear();
        types.forEach(([, color], i) => {
          const a = (i * (360 / types.length) + angle) * Math.PI / 180;
          const R = 200;
          const cx = SCREEN_WIDTH / 2 + R * Math.cos(a);
          const cy = SCREEN_HEIGHT / 2 + R * Math.sin(a);
          const sz = 9;
          gemsGfx.fillStyle(color, 0.75);
          gemsGfx.fillPoints([
            { x: cx, y: cy - sz }, { x: cx + sz, y: cy },
            { x: cx, y: cy + sz }, { x: cx - sz, y: cy },
          ], true);
        });
      },
    });

    // Falling particles
    const particles: { x: number; y: number; vy: number; r: number; color: number; alpha: number }[] = [];
    for (let i = 0; i < 80; i++) {
      const colorValues = Object.values(TYPE_COLORS);
      particles.push({
        x: Math.random() * SCREEN_WIDTH, y: Math.random() * SCREEN_HEIGHT,
        vy: 10 + Math.random() * 30, r: 2 + Math.floor(Math.random() * 4),
        color: colorValues[Math.floor(Math.random() * colorValues.length)],
        alpha: 0.3 + Math.random() * 0.5,
      });
    }
    const partGfx = this.add.graphics();
    this.time.addEvent({
      loop: true, delay: 16,
      callback: () => {
        partGfx.clear();
        for (const p of particles) {
          p.y += p.vy * 0.016;
          if (p.y > SCREEN_HEIGHT + 10) { p.y = -10; p.x = Math.random() * SCREEN_WIDTH; }
          partGfx.fillStyle(p.color, p.alpha);
          partGfx.fillPoints([
            { x: p.x, y: p.y - p.r }, { x: p.x + p.r, y: p.y },
            { x: p.x, y: p.y + p.r }, { x: p.x - p.r, y: p.y },
          ], true);
        }
      },
    });

    // Title text
    this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 - 110, 'POKEMON', {
      fontFamily: 'monospace', fontSize: '64px', fontStyle: 'bold', color: '#ffdc32',
      stroke: '#8b6000', strokeThickness: 4,
    }).setOrigin(0.5);

    this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 - 48, 'PALDEA', {
      fontFamily: 'monospace', fontSize: '64px', fontStyle: 'bold', color: '#50b4ff',
      stroke: '#003070', strokeThickness: 4,
    }).setOrigin(0.5);

    this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 + 20, 'The Terastallization Chronicles', {
      fontFamily: 'monospace', fontSize: '22px', color: '#b4b4dc',
    }).setOrigin(0.5);

    // Blinking hint
    const hint = this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 + 80, 'Press Z or Enter to start', {
      fontFamily: 'monospace', fontSize: '18px', color: '#c8c8c8',
    }).setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0, duration: 600, yoyo: true, repeat: -1 });

    // Controls bar
    this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT - 18,
      'Z / Enter / Space — confirm', {
        fontFamily: 'monospace', fontSize: '13px', color: '#606080',
      }).setOrigin(0.5);

    // Input
    const proceed = () => {
      const gameData = this.game.registry.get('playerTrainer');
      this.scene.start(gameData ? 'OverworldScene' : 'StarterScene');
    };
    this.input.keyboard?.addKey('Z').on('down', proceed);
    this.input.keyboard?.addKey('ENTER').on('down', proceed);
    this.input.keyboard?.addKey('SPACE').on('down', proceed);
  }
}
