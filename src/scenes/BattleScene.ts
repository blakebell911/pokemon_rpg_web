import Phaser from 'phaser';
import { SCREEN_WIDTH, SCREEN_HEIGHT, TYPE_COLORS, TYPE_COLORS_CSS,
         ENEMY_CENTER, PLAYER_CENTER, ENEMY_HUD, PLAYER_HUD, MOVE_MENU, DIALOGUE } from '../settings';
import {
  BattleContext, BattleResult, getActivePlayer, getActiveEnemy,
  battleStart, playerMove, playerFlee, needsSwitch,
} from '../battle/BattleEngine';
import { canTerastallize } from '../battle/TeraSystem';
import { drawTeraCrown } from '../effects/TeraCrown';
import { TeraParticleSystem } from '../effects/TeraParticles';
import { Trainer } from '../models/Trainer';

type Phase = 'intro' | 'player_turn' | 'animating' | 'game_over';

export class BattleScene extends Phaser.Scene {
  private ctx!: BattleContext;
  private phase: Phase = 'intro';

  // Graphics layers
  private bgGfx!: Phaser.GameObjects.Graphics;
  private spriteGfx!: Phaser.GameObjects.Graphics;
  private hudGfx!: Phaser.GameObjects.Graphics;
  private moveGfx!: Phaser.GameObjects.Graphics;
  private dialogueGfx!: Phaser.GameObjects.Graphics;
  private crownGfx!: Phaser.GameObjects.Graphics;
  private particleGfx!: Phaser.GameObjects.Graphics;

  // Dialogue
  private _dialogueQueue: string[] = [];
  private _currentMsg = '';
  private _displayedChars = 0;
  private _charTimer = 0;
  private readonly CHARS_PER_SEC = 40;
  private _msgDone = false;

  // Move menu
  private selectedMove = 0;
  private teraToggle = false;

  // Particles
  private playerParticles!: TeraParticleSystem;
  private enemyParticles!: TeraParticleSystem;

  // HP bar animation
  private playerHPDisplay = 1.0;
  private enemyHPDisplay  = 1.0;

  constructor() { super('BattleScene'); }

  create() {
    this.ctx = this.game.registry.get('battleContext') as BattleContext;

    this.bgGfx      = this.add.graphics();
    this.spriteGfx  = this.add.graphics();
    this.crownGfx   = this.add.graphics();
    this.particleGfx = this.add.graphics();
    this.hudGfx     = this.add.graphics();
    this.moveGfx    = this.add.graphics();
    this.dialogueGfx = this.add.graphics();

    this.playerParticles = new TeraParticleSystem();
    this.enemyParticles  = new TeraParticleSystem();

    this._drawBackground();

    // Start battle
    const msgs = battleStart(this.ctx);
    this._enqueueMessages(msgs);
    this.phase = 'intro';

    // Keys
    const kb = this.input.keyboard!;
    kb.addKey('Z').on('down',     () => this._onConfirm());
    kb.addKey('ENTER').on('down', () => this._onConfirm());
    kb.addKey('SPACE').on('down', () => this._onConfirm());
    kb.addKey('UP').on('down',    () => this._moveNav(0, -1));
    kb.addKey('DOWN').on('down',  () => this._moveNav(0, 1));
    kb.addKey('LEFT').on('down',  () => this._moveNav(-1, 0));
    kb.addKey('RIGHT').on('down', () => this._moveNav(1, 0));
    kb.addKey('W').on('down',     () => this._moveNav(0, -1));
    kb.addKey('S').on('down',     () => this._moveNav(0, 1));
    kb.addKey('A').on('down',     () => this._moveNav(-1, 0));
    kb.addKey('D').on('down',     () => this._moveNav(1, 0));
    kb.addKey('T').on('down',     () => this._toggleTera());
    kb.addKey('X').on('down',     () => this._onFlee());
    kb.addKey('ESC').on('down',   () => this._onFlee());
  }

  private _drawBackground() {
    const g = this.bgGfx;
    const hw = SCREEN_HEIGHT / 2;
    for (let y = 0; y < hw; y++) {
      const t = y / hw;
      const r = Math.floor(30 + 50*t), gg = Math.floor(30 + 60*t), b = Math.floor(80 + 80*t);
      g.lineStyle(1, (r<<16)|(gg<<8)|b, 1); g.lineBetween(0, y, SCREEN_WIDTH, y);
    }
    for (let y = hw; y < SCREEN_HEIGHT; y++) {
      const t = (y-hw) / hw;
      const r = Math.floor(40+30*t), gg = Math.floor(60+20*t), b = Math.floor(30+10*t);
      g.lineStyle(1, (r<<16)|(gg<<8)|b, 1); g.lineBetween(0, y, SCREEN_WIDTH, y);
    }
  }

  update(time: number, delta: number) {
    const dt = delta / 1000;

    // Animate dialogue
    if (this._currentMsg && !this._msgDone) {
      this._charTimer += dt;
      const chars = Math.floor(this._charTimer * this.CHARS_PER_SEC);
      this._displayedChars = Math.min(chars, this._currentMsg.length);
      if (this._displayedChars >= this._currentMsg.length) this._msgDone = true;
    }

    // HP bar animation
    const player = getActivePlayer(this.ctx);
    const enemy  = getActiveEnemy(this.ctx);
    const targetP = player.currentHp / player.maxHp;
    const targetE = enemy.currentHp  / enemy.maxHp;
    this.playerHPDisplay += (targetP - this.playerHPDisplay) * Math.min(1, 2 * dt);
    this.enemyHPDisplay  += (targetE - this.enemyHPDisplay)  * Math.min(1, 2 * dt);

    // Particles
    this.playerParticles.update(dt, PLAYER_CENTER.x, PLAYER_CENTER.y - 80);
    this.enemyParticles.update(dt,  ENEMY_CENTER.x,  ENEMY_CENTER.y  - 80);

    // Auto-advance dialogue when done and no queue
    if (this._msgDone && !this._dialogueQueue.length && (this.phase === 'animating' || this.phase === 'intro')) {
      if (this.ctx.result !== BattleResult.Ongoing) {
        this.phase = 'game_over';
      } else if (needsSwitch(this.ctx)) {
        this._autoSwitch();
      } else {
        this._enterPlayerTurn();
      }
    }

    // Draw everything
    this._redraw();
  }

  // ── Drawing ───────────────────────────────────────────────────────────────

  private _redraw() {
    const player = getActivePlayer(this.ctx);
    const enemy  = getActiveEnemy(this.ctx);

    // Sprites
    this.spriteGfx.clear();
    this._drawPokemonSprite(this.spriteGfx, enemy,  ENEMY_CENTER.x,  ENEMY_CENTER.y,  false);
    this._drawPokemonSprite(this.spriteGfx, player, PLAYER_CENTER.x, PLAYER_CENTER.y, true);

    // Tera crowns
    this.crownGfx.clear();
    if (enemy.isTerastallized)  drawTeraCrown(this.crownGfx, ENEMY_CENTER.x,  ENEMY_CENTER.y  - 90, enemy.teraType,  0.75);
    if (player.isTerastallized) drawTeraCrown(this.crownGfx, PLAYER_CENTER.x, PLAYER_CENTER.y - 70, player.teraType, 0.8);

    // Particles
    this.particleGfx.clear();
    this.playerParticles.draw(this.particleGfx);
    this.enemyParticles.draw(this.particleGfx);

    // HUDs
    this.hudGfx.clear();
    this._clearTextLayer('hudText');
    this._drawHUD(this.hudGfx, enemy,  ENEMY_HUD,  false);
    this._drawHUD(this.hudGfx, player, PLAYER_HUD, true);

    // Move menu or dialogue
    this.moveGfx.clear();
    this._clearTextLayer('moveText');
    this.dialogueGfx.clear();
    this._clearTextLayer('dlgText');

    if (this.phase === 'player_turn') {
      this._drawMoveMenu();
    } else {
      this._drawDialogue();
    }

    // Game over overlay
    if (this.phase === 'game_over') {
      this._drawGameOver();
    }
  }

  private _drawPokemonSprite(g: Phaser.GameObjects.Graphics, pokemon: any, cx: number, cy: number, isBack: boolean) {
    if (!pokemon || pokemon.isFainted) return;

    const color = TYPE_COLORS[pokemon.species.types[0]] ?? 0x808080;
    let drawColor = color;

    // Tera tint
    if (pokemon.isTerastallized) {
      const tc = TYPE_COLORS[pokemon.teraType] ?? 0xffffff;
      // Blend toward tera type
      const r = Math.min(255, (color >> 16 & 0xff) + ((tc >> 16 & 0xff) - (color >> 16 & 0xff)) * 0.6 | 0);
      const gg = Math.min(255, (color >> 8 & 0xff) + ((tc >> 8 & 0xff) - (color >> 8 & 0xff)) * 0.6 | 0);
      const b = Math.min(255, (color & 0xff) + ((tc & 0xff) - (color & 0xff)) * 0.6 | 0);
      drawColor = (r << 16) | (gg << 8) | b;
    }

    const radius = isBack ? 55 : 70;
    g.fillStyle(drawColor, 1);
    g.fillCircle(cx, cy, radius);
    g.lineStyle(3, 0xffffff, pokemon.isTerastallized ? 0.9 : 0.4);
    g.strokeCircle(cx, cy, radius);

    // Initial letter
    this.add.text(cx, cy, pokemon.name[0], {
      fontFamily: 'monospace', fontSize: isBack ? '44px' : '54px',
      fontStyle: 'bold', color: '#ffffff',
    }).setOrigin(0.5).setData('hudText', true);

    // Shadow
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(cx, cy + radius + 4, radius * 1.5, 18);
  }

  private _drawHUD(g: Phaser.GameObjects.Graphics, pokemon: any, hud: typeof ENEMY_HUD, isPlayer: boolean) {
    const { x, y, w, h } = hud;
    g.fillStyle(0x0a0a1e, 0.85); g.fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(2, 0xffffff, 0.6); g.strokeRoundedRect(x, y, w, h, 8);

    // Name
    this.add.text(x + 10, y + 8, pokemon.name, {
      fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold', color: '#ffffff',
    }).setData('hudText', true);

    // Level
    this.add.text(x + w - 50, y + 10, `Lv${pokemon.level}`, {
      fontFamily: 'monospace', fontSize: '13px', color: '#c8c8c8',
    }).setData('hudText', true);

    // Type badges
    let tx = x + 10 + pokemon.name.length * 10;
    for (const t of pokemon.types) {
      const tc = TYPE_COLORS[t] ?? 0x808080;
      g.fillStyle(tc, 1); g.fillRoundedRect(tx, y + 10, 64, 18, 4);
      g.lineStyle(1, 0xffffff, 0.5); g.strokeRoundedRect(tx, y + 10, 64, 18, 4);
      this.add.text(tx + 32, y + 18, t.slice(0, 6), {
        fontFamily: 'monospace', fontSize: '12px', color: '#ffffff',
      }).setOrigin(0.5).setData('hudText', true);
      tx += 70;
    }

    // HP bar
    const barX = x + 28, barY = y + 34, barW = w - 80, barH = 10;
    g.fillStyle(0x323232, 1); g.fillRoundedRect(barX, barY, barW, barH, 4);
    const ratio = isPlayer ? this.playerHPDisplay : this.enemyHPDisplay;
    const hpColor = ratio > 0.5 ? 0x50c850 : ratio > 0.2 ? 0xf0b41e : 0xdc3c3c;
    const fillW = Math.max(0, barW * ratio);
    g.fillStyle(hpColor, 1); g.fillRoundedRect(barX, barY, fillW, barH, 4);
    g.lineStyle(1, 0x000000, 0.5); g.strokeRoundedRect(barX, barY, barW, barH, 4);
    this.add.text(x + 10, y + 32, 'HP', {
      fontFamily: 'monospace', fontSize: '12px', color: '#b4b4b4',
    }).setData('hudText', true);

    if (isPlayer) {
      this.add.text(barX, y + 50, `${pokemon.currentHp}/${pokemon.maxHp}`, {
        fontFamily: 'monospace', fontSize: '13px', color: '#ffffff',
      }).setData('hudText', true);
    }

    // Status
    if (pokemon.status) {
      const sc: Record<string, number> = { burn: 0xff501e, poison: 0xa040c8,
        paralysis: 0xf0c800, sleep: 0x6464b4, freeze: 0x64c8f0 };
      const sc2 = sc[pokemon.status] ?? 0x808080;
      g.fillStyle(sc2, 1); g.fillRoundedRect(x + w - 70, y + 42, 58, 18, 4);
      this.add.text(x + w - 41, y + 50, pokemon.status.slice(0,3).toUpperCase(), {
        fontFamily: 'monospace', fontSize: '12px', color: '#ffffff',
      }).setOrigin(0.5).setData('hudText', true);
    }

    // Tera indicator
    if (pokemon.isTerastallized) {
      const tc = TYPE_COLORS[pokemon.teraType] ?? 0xffffff;
      g.fillStyle(tc, 1); g.fillCircle(x + w - 18, y + 14, 12);
      g.lineStyle(2, 0xffffff, 1); g.strokeCircle(x + w - 18, y + 14, 12);
      this.add.text(x + w - 18, y + 13, 'T', {
        fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#ffffff',
      }).setOrigin(0.5).setData('hudText', true);
    }
  }

  private _drawMoveMenu() {
    const player = getActivePlayer(this.ctx);
    const g = this.moveGfx;
    const { x, y, w, h } = MOVE_MENU;
    const halfW = w / 2, halfH = h / 2;

    player.moves.slice(0, 4).forEach((move, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const mx = x + col * halfW, my = y + row * halfH;
      const mw = halfW - 2, mh = halfH - 2;
      const color = TYPE_COLORS[move.type] ?? 0x646464;
      const isSelected = i === this.selectedMove;

      g.fillStyle(isSelected ? color : (color & 0x7f7f7f), isSelected ? 0.85 : 0.6);
      g.fillRoundedRect(mx, my, mw, mh, 6);
      g.lineStyle(isSelected ? 3 : 1, isSelected ? 0xffffff : 0xb4b4b4, 1);
      g.strokeRoundedRect(mx, my, mw, mh, 6);

      this.add.text(mx + 10, my + 8, move.name, {
        fontFamily: 'monospace', fontSize: '17px', fontStyle: 'bold', color: '#ffffff',
      }).setData('moveText', true);
      this.add.text(mx + 10, my + mh - 22, `PP ${move.currentPP}/${move.spec.pp}`, {
        fontFamily: 'monospace', fontSize: '13px', color: '#dcdcdc',
      }).setData('moveText', true);
      this.add.text(mx + mw - 10, my + mh - 22, move.type, {
        fontFamily: 'monospace', fontSize: '13px', color: '#dcdcdc',
      }).setOrigin(1, 0).setData('moveText', true);
    });

    // Tera button
    const teraAvail = canTerastallize(this.ctx.playerTrainer.teraOrb, this.ctx.playerTeraUsed);
    if (teraAvail) {
      const tx = x + w - 124, ty = y + 4;
      const tc = this.teraToggle ? 0x50c8ff : 0x286496;
      g.fillStyle(tc, 1); g.fillRoundedRect(tx, ty, 120, 38, 6);
      g.lineStyle(2, 0xffffff, 0.9); g.strokeRoundedRect(tx, ty, 120, 38, 6);
      this.add.text(tx + 60, ty + 18, this.teraToggle ? 'TERA ✓ [T]' : 'TERA [T]', {
        fontFamily: 'monospace', fontSize: '13px', color: '#ffffff',
      }).setOrigin(0.5).setData('moveText', true);
    }

    // Hint
    this.add.text(x + w / 2, y + h - 8, '↑↓←→/WASD — select   Z/Enter — use   T — Tera   X/Esc — flee', {
      fontFamily: 'monospace', fontSize: '12px', color: '#a0a0c0',
    }).setOrigin(0.5, 1).setData('moveText', true);
  }

  private _drawDialogue() {
    const { x, y, w, h } = DIALOGUE;
    const g = this.dialogueGfx;
    g.fillStyle(0x0a0a1e, 0.88); g.fillRoundedRect(x, y, w, h, 6);
    g.lineStyle(2, 0xffffff, 0.6); g.strokeRoundedRect(x, y, w, h, 6);

    const displayed = this._currentMsg.slice(0, this._displayedChars);
    const lines = this._wrapText(displayed, 100);
    lines.forEach((line, i) => {
      this.add.text(x + 16, y + 16 + i * 26, line, {
        fontFamily: 'monospace', fontSize: '18px', color: '#ffffff',
      }).setData('dlgText', true);
    });

    // Advance arrow + hint
    if (this._msgDone) {
      const blink = Math.floor(Date.now() / 500) % 2;
      if (blink) {
        this.add.text(x + w - 24, y + h - 24, '▼', {
          fontFamily: 'monospace', fontSize: '16px', color: '#ffffff',
        }).setOrigin(0.5).setData('dlgText', true);
      }
      this.add.text(x + 16, y + h - 18, 'Z / Enter — advance', {
        fontFamily: 'monospace', fontSize: '12px', color: '#808090',
      }).setData('dlgText', true);
    }
  }

  private _drawGameOver() {
    const g = this.dialogueGfx;
    g.fillStyle(0x000000, 0.65);
    g.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    const won = this.ctx.result === BattleResult.PlayerWin;
    this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 - 30, won ? 'You won!' : 'You lost...', {
      fontFamily: 'monospace', fontSize: '48px', fontStyle: 'bold',
      color: won ? '#50dc50' : '#dc5050',
    }).setOrigin(0.5).setData('dlgText', true);

    this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 + 36, 'Press Z or Enter to continue', {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffffff',
    }).setOrigin(0.5).setData('dlgText', true);
  }

  // ── Input handlers ────────────────────────────────────────────────────────

  private _onConfirm() {
    if (this.phase === 'game_over') {
      this.scene.start('OverworldScene');
      return;
    }
    if (this.phase === 'animating' || this.phase === 'intro') {
      if (!this._msgDone) {
        this._displayedChars = this._currentMsg.length;
        this._msgDone = true;
      } else {
        this._advanceMessage();
      }
      return;
    }
    if (this.phase === 'player_turn') {
      this._executeMove();
    }
  }

  private _onFlee() {
    if (this.phase === 'player_turn') {
      const logs = playerFlee(this.ctx);
      this._enqueueMessages(logs);
      this.phase = 'animating';
      if (this.ctx.result === BattleResult.Fled) {
        this.time.delayedCall(800, () => this.scene.start('OverworldScene'));
      }
    }
  }

  private _moveNav(dcol: number, drow: number) {
    if (this.phase !== 'player_turn') return;
    if (dcol !== 0) this.selectedMove = Math.max(0, Math.min(3, this.selectedMove + dcol));
    if (drow !== 0) this.selectedMove = Math.max(0, Math.min(3, this.selectedMove + drow * 2));
  }

  private _toggleTera() {
    if (this.phase !== 'player_turn') return;
    const teraAvail = canTerastallize(this.ctx.playerTrainer.teraOrb, this.ctx.playerTeraUsed);
    if (teraAvail) this.teraToggle = !this.teraToggle;
  }

  private _executeMove() {
    const player = getActivePlayer(this.ctx);
    const move   = player.moves[this.selectedMove];
    if (!move?.isUsable) return;

    // Tera activation particles
    if (this.teraToggle && !this.ctx.playerTeraUsed) {
      this.playerParticles.activate(PLAYER_CENTER.x, PLAYER_CENTER.y - 80, player.teraType);
    }

    const logs = playerMove(this.ctx, this.selectedMove, this.teraToggle);
    this.teraToggle = false;
    this._enqueueMessages(logs);
    this.phase = 'animating';
  }

  private _autoSwitch() {
    const idx = this.ctx.playerParty.findIndex(p => !p.isFainted);
    if (idx >= 0) {
      const old = getActivePlayer(this.ctx);
      old.resetBattleState();
      this.ctx.activePlayerIdx = idx;
      this._enqueueMessages([`Come back, ${old.name}!`, `Go! ${getActivePlayer(this.ctx).name}!`]);
      this.phase = 'animating';
    }
  }

  private _enterPlayerTurn() {
    this.phase = 'player_turn';
    this.selectedMove = 0;
    this.teraToggle = false;
  }

  // ── Dialogue helpers ──────────────────────────────────────────────────────

  private _enqueueMessages(msgs: string[]) {
    this._dialogueQueue.push(...msgs);
    if (!this._currentMsg) this._advanceMessage();
  }

  private _advanceMessage() {
    if (this._dialogueQueue.length) {
      this._currentMsg = this._dialogueQueue.shift()!;
      this._displayedChars = 0;
      this._charTimer = 0;
      this._msgDone = false;
    } else {
      this._currentMsg = '';
      this._msgDone = true;
    }
  }

  private _wrapText(text: string, maxChars: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const w of words) {
      const test = (line + ' ' + w).trim();
      if (test.length <= maxChars) { line = test; }
      else { if (line) lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    return lines;
  }

  private _clearTextLayer(tag: string) {
    this.children.list
      .filter(c => c.getData(tag))
      .forEach(c => c.destroy());
  }
}
