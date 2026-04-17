import Phaser from 'phaser';
import { SCREEN_WIDTH, SCREEN_HEIGHT, TILE_SIZE } from '../settings';
import { createPokemon } from '../models/Pokemon';
import { Trainer, TeraOrb } from '../models/Trainer';
import {
  BattleMode, makeBattleContext,
} from '../battle/BattleEngine';

// ── Map definition ─────────────────────────────────────────────────────────
const G = 0, T = 1, P = 2, W = 3, WALL = 4, TREE = 5, BUILD = 6, DOOR = 7;
const MAP: number[][] = [
  [5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],
  [5,2,2,2,2,2,6,6,6,2,2,2,2,2,2,2,2,2,2,5],
  [5,2,2,2,2,2,6,7,6,2,2,2,2,2,2,2,2,2,2,5],
  [5,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,5],
  [5,2,0,0,0,2,2,2,2,2,0,0,0,0,2,2,2,2,2,5],
  [5,2,0,0,0,2,2,2,2,2,0,1,1,0,2,2,2,2,2,5],
  [5,2,0,0,0,0,0,0,0,0,0,1,1,0,2,2,2,2,2,5],
  [5,2,0,0,0,0,0,0,0,0,0,0,0,0,2,2,2,2,2,5],
  [5,2,2,2,0,0,1,1,1,1,0,0,2,2,2,2,2,2,2,5],
  [5,2,2,2,0,0,1,1,1,1,0,0,2,2,2,3,3,3,2,5],
  [5,2,2,2,0,0,0,0,0,0,0,0,2,2,2,3,3,3,2,5],
  [5,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,2,5],
  [5,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,5],
  [5,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,5],
  [5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],
];

const TILE_COLORS: Record<number, number> = {
  [G]: 0x3c8c3c, [T]: 0x1e6e1e, [P]: 0xb4a078, [W]: 0x3c64c8,
  [WALL]: 0x505050, [TREE]: 0x1e501e, [BUILD]: 0xa07850, [DOOR]: 0x785028,
};
const COLLISION_TILES = new Set([WALL, TREE, BUILD, W]);
const ENCOUNTER_TILES = new Set([T]);
const MAP_W = MAP[0].length, MAP_H = MAP.length;

export class OverworldScene extends Phaser.Scene {
  private playerX = 4 * TILE_SIZE + TILE_SIZE / 2;
  private playerY = 6 * TILE_SIZE + TILE_SIZE / 2;
  private camX = 0; private camY = 0;
  private stepCounter = 0;
  private stepsForEncounter = 10 + Math.floor(Math.random() * 12);
  private mapGfx!: Phaser.GameObjects.Graphics;
  private playerGfx!: Phaser.GameObjects.Graphics;
  private uiGfx!: Phaser.GameObjects.Graphics;
  private statusText!: Phaser.GameObjects.Text;
  private statusTimer = 4;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;

  constructor() { super('OverworldScene'); }

  create() {
    this.mapGfx    = this.add.graphics();
    this.playerGfx = this.add.graphics();
    this.uiGfx     = this.add.graphics();

    this._bakeMap();

    this.statusText = this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT - 36,
      'Walk in tall grass for wild battles!', {
        fontFamily: 'monospace', fontSize: '14px', color: '#ffffff',
      }).setOrigin(0.5);

    this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT - 14,
      '← → ↑ ↓ / WASD — move   |   tall grass triggers battles', {
        fontFamily: 'monospace', fontSize: '13px', color: '#606060',
      }).setOrigin(0.5).setScrollFactor(0);

    this._drawPartyBar();

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = {
      W: this.input.keyboard!.addKey('W'),
      A: this.input.keyboard!.addKey('A'),
      S: this.input.keyboard!.addKey('S'),
      D: this.input.keyboard!.addKey('D'),
    };
  }

  private _bakeMap() {
    const g = this.mapGfx;
    g.clear();
    for (let row = 0; row < MAP_H; row++) {
      for (let col = 0; col < MAP_W; col++) {
        const tile = MAP[row][col];
        const color = TILE_COLORS[tile] ?? 0x646464;
        g.fillStyle(color, 1);
        g.fillRect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        g.lineStyle(1, Math.max(0, color - 0x0f0f0f), 0.5);
        g.strokeRect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        if (tile === TREE) {
          g.fillStyle(0x145a14, 1);
          g.fillCircle(col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE / 2 - 2);
        }
        if (tile === T) {
          g.lineStyle(2, 0x28a028, 1);
          g.lineBetween(col*TILE_SIZE+8, row*TILE_SIZE+TILE_SIZE, col*TILE_SIZE+14, row*TILE_SIZE+4);
          g.lineBetween(col*TILE_SIZE+18, row*TILE_SIZE+TILE_SIZE, col*TILE_SIZE+22, row*TILE_SIZE+6);
        }
        if (tile === BUILD) {
          g.fillStyle(0xc8dcff, 1);
          g.fillRect(col*TILE_SIZE+4, row*TILE_SIZE+4, 10, 10);
        }
        if (tile === DOOR) {
          g.fillStyle(0xc89650, 1);
          g.fillRect(col*TILE_SIZE+2, row*TILE_SIZE+2, TILE_SIZE-4, TILE_SIZE-4);
          g.lineStyle(2, 0xffc850, 1);
          g.strokeRect(col*TILE_SIZE+2, row*TILE_SIZE+2, TILE_SIZE-4, TILE_SIZE-4);
        }
      }
    }
  }

  update(time: number, delta: number) {
    const dt = delta / 1000;
    const speed = 160;

    let dx = 0, dy = 0;
    if (this.cursors.left.isDown  || this.keys.A.isDown) dx = -1;
    if (this.cursors.right.isDown || this.keys.D.isDown) dx =  1;
    if (this.cursors.up.isDown    || this.keys.W.isDown) dy = -1;
    if (this.cursors.down.isDown  || this.keys.S.isDown) dy =  1;

    const moving = dx !== 0 || dy !== 0;

    if (moving) {
      const newX = this.playerX + dx * speed * dt;
      const newY = this.playerY + dy * speed * dt;

      if (!this._collidesAt(newX, this.playerY)) this.playerX = newX;
      if (!this._collidesAt(this.playerX, newY)) this.playerY = newY;

      // Clamp to map
      this.playerX = Math.max(TILE_SIZE, Math.min(this.playerX, (MAP_W-1) * TILE_SIZE));
      this.playerY = Math.max(TILE_SIZE, Math.min(this.playerY, (MAP_H-1) * TILE_SIZE));

      // Encounter check in tall grass
      const tile = this._tileAt(this.playerX, this.playerY);
      if (ENCOUNTER_TILES.has(tile)) {
        this.stepCounter += Math.abs(dx) * speed * dt + Math.abs(dy) * speed * dt;
        if (this.stepCounter >= this.stepsForEncounter * TILE_SIZE) {
          this.stepCounter = 0;
          this.stepsForEncounter = 10 + Math.floor(Math.random() * 12);
          this._triggerWildBattle();
          return;
        }
      }
    }

    // Camera smooth follow
    const goalX = this.playerX - SCREEN_WIDTH / 2;
    const goalY = this.playerY - SCREEN_HEIGHT / 2;
    this.camX += (goalX - this.camX) * 0.12;
    this.camY += (goalY - this.camY) * 0.12;
    this.camX = Math.max(0, Math.min(this.camX, MAP_W * TILE_SIZE - SCREEN_WIDTH));
    this.camY = Math.max(0, Math.min(this.camY, MAP_H * TILE_SIZE - SCREEN_HEIGHT));

    // Move map/player graphics with camera
    this.mapGfx.setPosition(-this.camX, -this.camY);

    // Draw player
    const pg = this.playerGfx;
    pg.clear();
    const sx = this.playerX - this.camX;
    const sy = this.playerY - this.camY;
    pg.fillStyle(0xc86432, 1);
    pg.fillRoundedRect(sx - TILE_SIZE/2 + 4, sy - TILE_SIZE/2 + 4, TILE_SIZE-8, TILE_SIZE-8, 4);
    pg.fillStyle(0xf0be8c, 1);
    pg.fillRoundedRect(sx - 8, sy - TILE_SIZE/2 - 6, 16, 14, 6);

    // Status text
    if (this.statusTimer > 0) {
      this.statusTimer -= dt;
      this.statusText.setAlpha(Math.min(1, this.statusTimer));
    }

    // Tall grass indicator
    const inGrass = ENCOUNTER_TILES.has(this._tileAt(this.playerX, this.playerY));
    if (inGrass) {
      this.statusText.setText('⚡ Tall Grass!').setAlpha(1);
      this.statusTimer = 0.5;
    }

    this._drawPartyBar();
  }

  private _tileAt(wx: number, wy: number): number {
    const col = Math.floor(wx / TILE_SIZE);
    const row = Math.floor(wy / TILE_SIZE);
    if (row < 0 || row >= MAP_H || col < 0 || col >= MAP_W) return WALL;
    return MAP[row][col];
  }

  private _collidesAt(wx: number, wy: number): boolean {
    const margin = 6;
    const corners = [
      [wx - TILE_SIZE/2 + margin, wy - TILE_SIZE/2 + margin],
      [wx + TILE_SIZE/2 - margin, wy - TILE_SIZE/2 + margin],
      [wx - TILE_SIZE/2 + margin, wy + TILE_SIZE/2 - margin],
      [wx + TILE_SIZE/2 - margin, wy + TILE_SIZE/2 - margin],
    ];
    return corners.some(([cx, cy]) => COLLISION_TILES.has(this._tileAt(cx, cy)));
  }

  private _drawPartyBar() {
    const trainer = this.game.registry.get('playerTrainer') as Trainer | undefined;
    if (!trainer) return;

    this.children.list
      .filter(c => c.getData('partyBar'))
      .forEach(c => c.destroy());

    const x = SCREEN_WIDTH - 200, y = 10;
    trainer.party.slice(0, 6).forEach((pokemon, i) => {
      const r = new Phaser.Geom.Rectangle(x, y + i * 30, 185, 26);
      const bg = this.add.graphics().setData('partyBar', true);
      bg.fillStyle(0x0a0a1e, 0.75); bg.fillRoundedRect(r.x, r.y, r.width, r.height, 4);
      bg.lineStyle(1, 0x5050a0, 1); bg.strokeRoundedRect(r.x, r.y, r.width, r.height, 4);

      this.add.text(r.x + 6, r.y + 5, `${pokemon.name} Lv${pokemon.level}`, {
        fontFamily: 'monospace', fontSize: '13px', color: '#ffffff',
      }).setData('partyBar', true);

      // HP bar
      const ratio = pokemon.currentHp / pokemon.maxHp;
      const barX = r.x + 120, barY = r.y + 9, barW = 55, barH = 8;
      const hpG = this.add.graphics().setData('partyBar', true);
      hpG.fillStyle(0x323232, 1); hpG.fillRoundedRect(barX, barY, barW, barH, 2);
      const hpColor = ratio > 0.5 ? 0x50c850 : ratio > 0.2 ? 0xf0b41e : 0xdc3c3c;
      hpG.fillStyle(hpColor, 1); hpG.fillRoundedRect(barX, barY, Math.max(0, barW * ratio), barH, 2);
    });
  }

  private _triggerWildBattle() {
    const speciesData  = this.game.registry.get('speciesData')  as Record<string, any>;
    const moveSpecs    = this.game.registry.get('moveSpecs')    as Record<string, any>;
    const encounters   = this.game.registry.get('wildEncounters') as any;
    const playerTrainer = this.game.registry.get('playerTrainer') as Trainer;

    const area = encounters?.['route_1']?.grass as any[] ?? [];
    if (!area.length) return;

    const totalWeight = area.reduce((s: number, e: any) => s + e.weight, 0);
    let rnd = Math.random() * totalWeight;
    const entry = area.find((e: any) => { rnd -= e.weight; return rnd <= 0; }) ?? area[0];

    const species = speciesData[String(entry.species_id)];
    if (!species) return;

    const level = entry.min_level + Math.floor(Math.random() * (entry.max_level - entry.min_level + 1));
    const wildPokemon = createPokemon(species, level, moveSpecs);
    const wildTrainer = new Trainer('Wild', [wildPokemon], new TeraOrb(false));

    const ctx = makeBattleContext(
      BattleMode.Wild,
      playerTrainer.party,
      [wildPokemon],
      playerTrainer,
      wildTrainer,
    );
    this.game.registry.set('battleContext', ctx);
    this.scene.start('BattleScene');
  }
}
