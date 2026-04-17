import { Pokemon } from '../models/Pokemon';
import { MoveSpec } from '../models/Move';
import { getEffectiveness } from './TypeChart';
import { calcStab } from './TeraSystem';

export function calculateDamage(
  attacker: Pokemon,
  defender: Pokemon,
  move: MoveSpec,
  isCritical = false,
  randFactor?: number,
): number {
  if (move.category === 'Status') return 0;

  let atk: number, def: number;
  if (move.category === 'Physical') {
    atk = attacker.effectiveStat('attack');
    def = defender.effectiveStat('defense');
    if (isCritical) {
      atk = Math.max(atk, attacker.rawStat('attack'));
      def = Math.min(def, defender.rawStat('defense'));
    }
  } else {
    atk = attacker.effectiveStat('sp_attack');
    def = defender.effectiveStat('sp_defense');
    if (isCritical) {
      atk = Math.max(atk, attacker.rawStat('sp_attack'));
      def = Math.min(def, defender.rawStat('sp_defense'));
    }
  }

  const levelFactor = (2 * attacker.level / 5) + 2;
  const base = Math.floor((levelFactor * move.power * atk / def) / 50) + 2;

  const crit = isCritical ? 1.5 : 1.0;
  const rand = randFactor ?? (0.85 + Math.random() * 0.15);
  const stab = calcStab(attacker, move);
  const teff = getEffectiveness(move.type, defender.types);
  const burn = (attacker.status === 'burn' && move.category === 'Physical') ? 0.5 : 1.0;

  const dmg = Math.floor(base * crit * rand * stab * teff * burn);
  return teff === 0 ? 0 : Math.max(1, dmg);
}

export function rollCritical(): boolean {
  return Math.random() < (1 / 24);
}

export function accuracyCheck(moveAccuracy: number, accStage = 0, evaStage = 0): boolean {
  if (moveAccuracy === 0) return true;
  const stage = Math.max(-6, Math.min(6, accStage - evaStage));
  const stageMult: Record<number, number> = {
    [-6]: 3/9, [-5]: 3/8, [-4]: 3/7, [-3]: 3/6, [-2]: 3/5, [-1]: 3/4,
    [0]: 1.0,
    [1]: 4/3,  [2]: 5/3,  [3]: 6/3,  [4]: 7/3,  [5]: 8/3,  [6]: 9/3,
  };
  const effective = Math.floor(moveAccuracy * (stageMult[stage] ?? 1.0));
  return Math.floor(Math.random() * 100) + 1 <= effective;
}
