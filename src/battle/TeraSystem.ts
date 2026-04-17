import { Pokemon } from '../models/Pokemon';
import { MoveSpec } from '../models/Move';
import { TeraOrb } from '../models/Trainer';

export function calcStab(pokemon: Pokemon, move: MoveSpec): number {
  const moveType      = move.type;
  const originalTypes = pokemon.species.types;
  const teraType      = pokemon.teraType;

  if (pokemon.isTerastallized) {
    const matchesTera     = moveType === teraType;
    const matchesOriginal = originalTypes.includes(moveType);
    if (matchesTera && matchesOriginal) return 2.0;
    if (matchesTera || matchesOriginal)  return 1.5;
    return 1.0;
  }
  return originalTypes.includes(moveType) ? 1.5 : 1.0;
}

export function canTerastallize(orb: TeraOrb, battleTeraUsed: boolean): boolean {
  return orb.charged && !battleTeraUsed;
}

export function applyTera(pokemon: Pokemon, orb: TeraOrb, onUsed?: () => void) {
  pokemon.terastallize();
  orb.use();
  onUsed?.();
}
