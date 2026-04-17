import { Pokemon, StatusCondition } from '../models/Pokemon';

export function applyStatus(pokemon: Pokemon, status: StatusCondition): boolean {
  if (pokemon.status !== null || !status) return false;
  if (status === 'burn'      && pokemon.types.includes('Fire'))     return false;
  if (status === 'poison'    && (pokemon.types.includes('Poison') || pokemon.types.includes('Steel'))) return false;
  if (status === 'paralysis' && pokemon.types.includes('Electric')) return false;
  if (status === 'freeze'    && pokemon.types.includes('Ice'))      return false;
  pokemon.status = status;
  if (status === 'sleep') pokemon.sleepTurns = 1 + Math.floor(Math.random() * 3);
  return true;
}

export function tickStatus(pokemon: Pokemon): string[] {
  const msgs: string[] = [];
  if (pokemon.isFainted) return msgs;
  if (pokemon.status === 'burn') {
    const dmg = Math.max(1, Math.floor(pokemon.maxHp / 16));
    pokemon.takeDamage(dmg);
    msgs.push(`${pokemon.name} is hurt by its burn!`);
  } else if (pokemon.status === 'poison') {
    const dmg = Math.max(1, Math.floor(pokemon.maxHp / 8));
    pokemon.takeDamage(dmg);
    msgs.push(`${pokemon.name} is hurt by poison!`);
  }
  return msgs;
}

export function checkSleepWake(pokemon: Pokemon): [boolean, string | null] {
  if (pokemon.status !== 'sleep') return [false, null];
  pokemon.sleepTurns--;
  if (pokemon.sleepTurns <= 0) {
    pokemon.status = null;
    return [false, `${pokemon.name} woke up!`];
  }
  return [true, `${pokemon.name} is fast asleep!`];
}

export function checkFreezeThaw(pokemon: Pokemon): [boolean, string | null] {
  if (pokemon.status !== 'freeze') return [false, null];
  if (Math.random() < 0.2) {
    pokemon.status = null;
    return [false, `${pokemon.name} thawed out!`];
  }
  return [true, `${pokemon.name} is frozen solid!`];
}

export function checkParalysisSkip(pokemon: Pokemon): [boolean, string | null] {
  if (pokemon.status !== 'paralysis') return [false, null];
  if (Math.random() < 0.25) return [true, `${pokemon.name} is paralyzed and can't move!`];
  return [false, null];
}
