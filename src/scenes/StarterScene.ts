import Phaser from 'phaser';
import { SCREEN_WIDTH, SCREEN_HEIGHT, TYPE_COLORS, TYPE_COLORS_CSS } from '../settings';
import { drawTeraCrown } from '../effects/TeraCrown';
import { TeraParticleSystem } from '../effects/TeraParticles';
import { createPokemon } from '../models/Pokemon';
import { Trainer, TeraOrb } from '../models/Trainer';

const STARTERS = [
  { id: '906', name: 'Sprigatito', type: 'Grass', desc: ['The Grass Cat Pokémon', 'Full of curiosity. Its fur absorbs', 'sunlight to produce energy.'] },
  { id: '909', name: 'Fuecoco',    type: 'Fire',  desc: ['The Fire Croc Pokémon', 'Absorbs external heat through its', 'belly and converts it to fire.'] },
  { id: '912', name: 'Quaxly',     type: 'Water', desc: ['The Duckling Pokémon', 'Its slicked-back hair is coated', 'with a gel that repels water.'] },
];

export class StarterScene extends Phaser.Scene {
  private selected = 1;
  private confirmed = false;
  private confirmTimer = 0;
  private crownGfx!: Phaser.GameObjects.Graphics;
  private particleGfx!: Phaser.GameObjects.Graphics;
  private particleSystems: TeraParticleSystem[] = [];
  private cards: Phaser.GameObjects.Container[] = [];
  private selectionBox!: Phaser.GameObjects.Graphics;
  private confirmText!: Phaser.GameObjects.Text;

  constructor() { super('StarterScene'); }

  create() {
    // Background
    const bg = this.add.graphics();
    for (let y = 0; y < SCREEN_HEIGHT; y++) {
      const t = y / SCREEN_HEIGHT;
      const r = Math.floor(10 + 20 * t), g2 = Math.floor(10 + 20 * t), b = Math.floor(30 + 50 * t);
      bg.lineStyle(1, (r << 16) | (g2 << 8) | b, 1);
      bg.lineBetween(0, y, SCREEN_WIDTH, y);
    }

    this.add.text(SCREEN_WIDTH / 2, 40, 'Choose your starter Pokémon!', {
      fontFamily: 'monospace', fontSize: '28px', fontStyle: 'bold', color: '#ffdc32',
    }).setOrigin(0.5);

    // Cards
    this.selectionBox = this.add.graphics();
    this.crownGfx     = this.add.graphics();
    this.particleGfx  = this.add.graphics();

    for (let i = 0; i < 3; i++) {
      this.particleSystems.push(new TeraParticleSystem());
      this._createCard(i);
    }

    // Hint
    this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT - 28,
      '← → / A D — choose starter     Z / Enter — confirm', {
        fontFamily: 'monospace', fontSize: '13px', color: '#a0a0c8',
      }).setOrigin(0.5);

    this.confirmText = this.add.text(SCREEN_WIDTH / 2, SCREEN_HEIGHT - 40, '', {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffdc32',
    }).setOrigin(0.5).setVisible(false);

    // Input
    this.input.keyboard?.addKey('LEFT').on('down',  () => { if (!this.confirmed) { this.selected = (this.selected + 2) % 3; this._refreshCards(); } });
    this.input.keyboard?.addKey('RIGHT').on('down', () => { if (!this.confirmed) { this.selected = (this.selected + 1) % 3; this._refreshCards(); } });
    this.input.keyboard?.addKey('A').on('down',     () => { if (!this.confirmed) { this.selected = (this.selected + 2) % 3; this._refreshCards(); } });
    this.input.keyboard?.addKey('D').on('down',     () => { if (!this.confirmed) { this.selected = (this.selected + 1) % 3; this._refreshCards(); } });
    const confirm = () => { if (!this.confirmed) this._confirmStarter(); };
    this.input.keyboard?.addKey('Z').on('down', confirm);
    this.input.keyboard?.addKey('ENTER').on('down', confirm);
    this.input.keyboard?.addKey('SPACE').on('down', confirm);

    this._refreshCards();
  }

  private _createCard(i: number) {
    const starter = STARTERS[i];
    const cx = SCREEN_WIDTH / 2 + (i - 1) * 320;
    const cardW = 280, cardH = 380;
    const cardX = cx - cardW / 2, cardY = SCREEN_HEIGHT / 2 - cardH / 2;

    const color = TYPE_COLORS[starter.type] ?? 0x808080;
    const cssColor = TYPE_COLORS_CSS[starter.type] ?? '#808080';

    const container = this.add.container(cx, SCREEN_HEIGHT / 2);
    this.cards.push(container);

    // Card background (drawn freshly in _refreshCards)
  }

  private _refreshCards() {
    this.selectionBox.clear();
    this.crownGfx.clear();

    for (let i = 0; i < 3; i++) {
      const starter = STARTERS[i];
      const isSelected = i === this.selected;
      const cx = SCREEN_WIDTH / 2 + (i - 1) * 320;
      const cardW = 280, cardH = 380;
      const cardX = cx - cardW / 2;
      const cardY = SCREEN_HEIGHT / 2 - cardH / 2 - (isSelected ? 8 : 0);

      const color = TYPE_COLORS[starter.type] ?? 0x808080;
      const alpha = isSelected ? 0.9 : 0.55;

      // Card fill
      this.selectionBox.fillStyle(Math.floor(color / 3), alpha);
      this.selectionBox.fillRoundedRect(cardX, cardY, cardW, cardH, 12);

      // Card border
      this.selectionBox.lineStyle(isSelected ? 3 : 1, isSelected ? color : 0x646478, 1);
      this.selectionBox.strokeRoundedRect(cardX, cardY, cardW, cardH, 12);

      // Pokemon circle
      this.selectionBox.fillStyle(color, 1);
      this.selectionBox.fillCircle(cx, cardY + 140, 72);
      this.selectionBox.lineStyle(3, 0xffffff, 0.8);
      this.selectionBox.strokeCircle(cx, cardY + 140, 72);

      // Letter
      // (text added via this.add.text separately — but we rebuild them each time)

      // Type badge
      this.selectionBox.fillStyle(color, 1);
      this.selectionBox.fillRoundedRect(cx - 40, cardY + 258, 80, 22, 5);

      // Tera crown for selected
      if (isSelected) {
        drawTeraCrown(this.crownGfx, cx, cardY + 68, starter.type, 0.9);
      }
    }

    // Recreate text (destroy old ones first)
    this.children.list
      .filter(c => c.getData('cardText'))
      .forEach(c => c.destroy());

    for (let i = 0; i < 3; i++) {
      const starter = STARTERS[i];
      const isSelected = i === this.selected;
      const cx = SCREEN_WIDTH / 2 + (i - 1) * 320;
      const cardH = 380;
      const cardY = SCREEN_HEIGHT / 2 - cardH / 2 - (isSelected ? 8 : 0);
      const color = isSelected ? '#ffffff' : '#b4b4b4';

      this.add.text(cx, cardY + 140, starter.name[0], {
        fontFamily: 'monospace', fontSize: '40px', fontStyle: 'bold', color: '#ffffff',
      }).setOrigin(0.5).setData('cardText', true);

      this.add.text(cx, cardY + 224, starter.name, {
        fontFamily: 'monospace', fontSize: '20px', fontStyle: 'bold', color,
      }).setOrigin(0.5).setData('cardText', true);

      this.add.text(cx, cardY + 262, starter.type, {
        fontFamily: 'monospace', fontSize: '13px', color: '#ffffff',
      }).setOrigin(0.5).setData('cardText', true);

      starter.desc.forEach((line, j) => {
        this.add.text(cx - 120, cardY + 292 + j * 20, line, {
          fontFamily: 'monospace', fontSize: '12px', color: isSelected ? '#ffffff' : '#c8c8c8',
        }).setData('cardText', true);
      });
    }
  }

  private _confirmStarter() {
    const starter = STARTERS[this.selected];
    const speciesData = this.game.registry.get('speciesData') as Record<string, any>;
    const moveSpecs   = this.game.registry.get('moveSpecs')   as Record<string, any>;

    const species = speciesData[starter.id];
    if (!species) return;

    const pokemon  = createPokemon(species, 5, moveSpecs);
    const trainer  = new Trainer('Florian', [pokemon], new TeraOrb(true));
    this.game.registry.set('playerTrainer', trainer);

    // Activate particles
    const cx = SCREEN_WIDTH / 2 + (this.selected - 1) * 320;
    this.particleSystems[this.selected].activate(cx, SCREEN_HEIGHT / 2, starter.type);

    this.confirmed = true;
    this.confirmTimer = 1.4;

    this.confirmText.setText(`You chose ${starter.name}!`).setVisible(true);
  }

  update(time: number, delta: number) {
    const dt = delta / 1000;
    const pGfx = this.particleGfx;

    pGfx.clear();
    for (let i = 0; i < 3; i++) {
      const cx = SCREEN_WIDTH / 2 + (i - 1) * 320;
      this.particleSystems[i].update(dt, cx, SCREEN_HEIGHT / 2);
    }
    // Draw all particle systems (they draw to absolute coords)
    for (const ps of this.particleSystems) {
      ps.draw(pGfx);
    }

    if (this.confirmed) {
      this.confirmTimer -= dt;
      if (this.confirmTimer <= 0) {
        this.scene.start('OverworldScene');
      }
    }
  }
}
