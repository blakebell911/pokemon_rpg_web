import { Pokemon } from '../models/Pokemon';
import { MoveSpec } from '../models/Move';
import { TeraOrb } from '../models/Trainer';
import { getEffectiveness } from './TypeChart';
import { calcStab, canTerastallize } from './TeraSystem';

export interface AIAction {
  type: 'move' | 'tera_move';
  moveIndex: number;
}

export function chooseAction(
  enemy: Pokemon,
  player: Pokemon,
  teraOrb: TeraOrb,
  battleTeraUsed: boolean,
): AIAction {
  const usable = enemy.moves
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => m.isUsable);

  if (usable.length === 0) return { type: 'move', moveIndex: 0 };

  const hpRatio   = enemy.currentHp / enemy.maxHp;
  const shouldTera = canTerastallize(teraOrb, battleTeraUsed)
    && hpRatio < 0.55
    && teraImprovesMatchup(enemy, player);

  const bestIdx = usable.reduce((best, { m, i }) => {
    const score = scoreMove(enemy, player, m.spec, shouldTera);
    return score > best.score ? { score, i } : best;
  }, { score: -Infinity, i: usable[0].i }).i;

  return { type: shouldTera ? 'tera_move' : 'move', moveIndex: bestIdx };
}

function scoreMove(attacker: Pokemon, defender: Pokemon, spec: MoveSpec, tera: boolean): number {
  if (spec.category === 'Status') return 20;
  const origTera = attacker.isTerastallized;
  if (tera) attacker.isTerastallized = true;
  const stab = calcStab(attacker, spec);
  if (tera) attacker.isTerastallized = origTera;
  const eff = getEffectiveness(spec.type, defender.types);
  return spec.power * stab * eff;
}

function teraImprovesMatchup(enemy: Pokemon, player: Pokemon): boolean {
  const teraEff = getEffectiveness(enemy.teraType, player.types);
  const bestOrig = Math.max(...enemy.species.types.map(t => getEffectiveness(t, player.types)));
  return teraEff > bestOrig || teraEff >= 2.0;
}
