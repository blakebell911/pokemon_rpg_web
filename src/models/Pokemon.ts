import { PokemonSpeciesData } from './PokemonSpecies';
import { MoveInstance, MoveSpec } from './Move';

export type StatusCondition = 'burn' | 'poison' | 'paralysis' | 'sleep' | 'freeze' | null;

const STAT_NAMES = ['hp', 'attack', 'defense', 'sp_attack', 'sp_defense', 'speed'] as const;
type StatName = typeof STAT_NAMES[number];

const STAGE_MULT: Record<number, number> = {
  [-6]: 2/8, [-5]: 2/7, [-4]: 2/6, [-3]: 2/5, [-2]: 2/4, [-1]: 2/3,
  [0]: 1.0,
  [1]: 3/2,  [2]: 4/2,  [3]: 5/2,  [4]: 6/2,  [5]: 7/2,  [6]: 8/2,
};

export class Pokemon {
  species: PokemonSpeciesData;
  nickname: string;
  level: number;
  ivs: Record<StatName, number>;
  evs: Record<StatName, number>;
  moves: MoveInstance[];
  status: StatusCondition = null;
  teraType: string;
  isTerastallized = false;
  statStages: Record<StatName, number>;
  sleepTurns = 0;
  volatileStatuses: string[] = [];
  private _currentHp: number;

  constructor(species: PokemonSpeciesData, level: number, moves: MoveInstance[], teraType?: string, ivs?: Partial<Record<StatName, number>>) {
    this.species  = species;
    this.nickname = species.name;
    this.level    = level;
    this.moves    = moves;
    this.teraType = teraType ?? species.default_tera_type;
    this.ivs = { hp:31, attack:31, defense:31, sp_attack:31, sp_defense:31, speed:31, ...ivs } as Record<StatName, number>;
    this.evs = { hp:0,  attack:0,  defense:0,  sp_attack:0,  sp_defense:0,  speed:0  };
    this.statStages = { hp:0, attack:0, defense:0, sp_attack:0, sp_defense:0, speed:0 };
    this._currentHp = this.maxHp;
  }

  // ── Stat calc ─────────────────────────────────────────────────────────

  private calcStat(name: StatName): number {
    const base = this.species.base_stats[name];
    const iv   = this.ivs[name];
    const ev   = this.evs[name];
    if (name === 'hp') {
      return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * this.level) / 100) + this.level + 10;
    }
    return Math.floor(Math.floor((2 * base + iv + Math.floor(ev / 4)) * this.level / 100) + 5);
  }

  get maxHp(): number { return this.calcStat('hp'); }

  get currentHp(): number { return this._currentHp; }
  set currentHp(v: number) { this._currentHp = Math.max(0, Math.min(v, this.maxHp)); }

  effectiveStat(name: StatName): number {
    const base  = this.calcStat(name);
    if (name === 'hp') return base;
    const stage = this.statStages[name] ?? 0;
    let mult    = STAGE_MULT[stage] ?? 1.0;
    if (name === 'attack'  && this.status === 'burn')      mult *= 0.5;
    if (name === 'speed'   && this.status === 'paralysis') mult *= 0.5;
    return Math.max(1, Math.floor(base * mult));
  }

  rawStat(name: StatName): number { return this.calcStat(name); }

  // ── Types ─────────────────────────────────────────────────────────────

  get types(): string[] {
    return this.isTerastallized ? [this.teraType] : [...this.species.types];
  }

  // ── HP helpers ────────────────────────────────────────────────────────

  takeDamage(amount: number): number {
    const actual = Math.min(amount, this._currentHp);
    this._currentHp -= actual;
    return actual;
  }

  heal(amount: number) {
    this._currentHp = Math.min(this.maxHp, this._currentHp + amount);
  }

  get isFainted(): boolean { return this._currentHp <= 0; }

  // ── Tera ──────────────────────────────────────────────────────────────

  terastallize() { this.isTerastallized = true; }
  unTera()       { this.isTerastallized = false; }

  // ── Battle reset ──────────────────────────────────────────────────────

  resetBattleState() {
    for (const s of STAT_NAMES) this.statStages[s] = 0;
    this.volatileStatuses = [];
    this.sleepTurns = 0;
    this.isTerastallized = false;
  }

  get name(): string { return this.nickname || this.species.name; }
}

// ── Factory ───────────────────────────────────────────────────────────────────

export function createPokemon(
  species: PokemonSpeciesData,
  level: number,
  moveSpecs: Record<string, MoveSpec>,
  moveIds?: string[],
  teraType?: string,
): Pokemon {
  if (!moveIds) {
    const learned = species.learnset
      .filter(e => e.level <= level)
      .map(e => e.move_id);
    moveIds = learned.length >= 4 ? learned.slice(-4) : (learned.length ? learned : ['tackle']);
  }
  const moves = moveIds
    .map(id => moveSpecs[id])
    .filter(Boolean)
    .map(spec => new MoveInstance(spec));

  return new Pokemon(species, level, moves, teraType, undefined);
}
