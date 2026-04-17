import { Pokemon } from '../models/Pokemon';
import { MoveInstance } from '../models/Move';
import { calculateDamage, rollCritical, accuracyCheck } from './DamageCalc';
import { getEffectiveness, effectivenessLabel } from './TypeChart';
import { applyStatus } from './StatusEffects';

export function executeMove(attacker: Pokemon, defender: Pokemon, move: MoveInstance): string[] {
  const logs: string[] = [];
  const spec = move.spec;
  move.use();
  logs.push(`${attacker.name} used ${spec.name}!`);

  if (!accuracyCheck(spec.accuracy)) {
    logs.push(`${attacker.name}'s attack missed!`);
    return logs;
  }

  if (spec.category === 'Status') {
    logs.push(...applyStatusMove(attacker, defender, move));
    return logs;
  }

  const isCrit = rollCritical();
  const dmg    = calculateDamage(attacker, defender, spec, isCrit);
  const teff   = getEffectiveness(spec.type, defender.types);

  if (teff === 0) {
    logs.push(`It had no effect on ${defender.name}!`);
    return logs;
  }

  const actual = defender.takeDamage(dmg);
  const effMsg = effectivenessLabel(teff);
  if (effMsg) logs.push(effMsg);
  if (isCrit) logs.push('A critical hit!');

  // Secondary effects
  if (spec.effect && spec.effect_chance > 0) {
    if (Math.random() * 100 < spec.effect_chance) {
      logs.push(...applySecondaryEffect(attacker, defender, spec.effect));
    }
  }

  // Drain
  if (spec.effect === 'drain') {
    attacker.heal(Math.floor(actual / 2));
    logs.push(`${attacker.name} restored some HP!`);
  }

  return logs;
}

function applyStatusMove(attacker: Pokemon, defender: Pokemon, move: MoveInstance): string[] {
  const logs: string[] = [];
  const effect = move.spec.effect;
  if (!effect) return logs;

  const statusMap: Record<string, any> = { burn: 'burn', poison: 'poison', paralysis: 'paralysis', sleep: 'sleep', freeze: 'freeze' };
  if (statusMap[effect]) {
    if (applyStatus(defender, statusMap[effect])) logs.push(`${defender.name} was ${statusVerb(statusMap[effect])}!`);
    else logs.push("It didn't work!");
  } else {
    logs.push(...applyStatChange(attacker, defender, effect));
  }
  return logs;
}

function applySecondaryEffect(attacker: Pokemon, defender: Pokemon, effect: string): string[] {
  const statusMap: Record<string, any> = { burn: 'burn', poison: 'poison', paralysis: 'paralysis', sleep: 'sleep', freeze: 'freeze' };
  if (statusMap[effect]) {
    if (applyStatus(defender, statusMap[effect])) return [`${defender.name} was ${statusVerb(statusMap[effect])}!`];
  } else if (effect === 'flinch') {
    if (!defender.volatileStatuses.includes('flinch')) defender.volatileStatuses.push('flinch');
  } else {
    return applyStatChange(attacker, defender, effect);
  }
  return [];
}

function applyStatChange(attacker: Pokemon, defender: Pokemon, effect: string): string[] {
  const logs: string[] = [];
  const changes: [Pokemon, string, number][] = [];
  if (effect === 'lower_atk')       changes.push([defender, 'attack', -1]);
  if (effect === 'lower_def')       changes.push([defender, 'defense', -1]);
  if (effect === 'lower_spdef')     changes.push([defender, 'sp_defense', -1]);
  if (effect === 'lower_defenses')  { changes.push([attacker, 'defense', -1]); changes.push([attacker, 'sp_defense', -1]); }
  if (effect === 'raise_spd')       changes.push([attacker, 'speed', +1]);
  if (effect === 'raise_spatk')     changes.push([attacker, 'sp_attack', +1]);

  for (const [mon, stat, delta] of changes) {
    const stages = mon.statStages as any;
    const cur = stages[stat] ?? 0;
    const next = Math.max(-6, Math.min(6, cur + delta));
    stages[stat] = next;
    if (next === cur) logs.push(`${mon.name}'s ${stat.replace('_',' ')} won't go ${delta > 0 ? 'higher' : 'lower'}!`);
    else logs.push(`${mon.name}'s ${stat.replace('_',' ')} ${delta > 0 ? 'rose' : 'fell'}!`);
  }
  return logs;
}

function statusVerb(s: string): string {
  return { burn: 'burned', poison: 'poisoned', paralysis: 'paralyzed', sleep: 'put to sleep', freeze: 'frozen' }[s] ?? s;
}
