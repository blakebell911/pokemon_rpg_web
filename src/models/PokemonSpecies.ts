export interface LearnsetEntry {
  level: number;
  move_id: string;
}

export interface BaseStats {
  hp: number;
  attack: number;
  defense: number;
  sp_attack: number;
  sp_defense: number;
  speed: number;
}

export interface PokemonSpeciesData {
  dex_id: number;
  name: string;
  types: string[];
  base_stats: BaseStats;
  default_tera_type: string;
  learnset: LearnsetEntry[];
  abilities: string[];
  hidden_ability: string | null;
  catch_rate: number;
  base_exp: number;
  evolves_to?: number;
  evolve_level?: number;
}
