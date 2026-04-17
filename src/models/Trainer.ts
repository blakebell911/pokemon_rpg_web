import { Pokemon } from './Pokemon';

export class TeraOrb {
  charged: boolean;
  constructor(charged = true) { this.charged = charged; }
  use()      { this.charged = false; }
  recharge() { this.charged = true; }
}

export class Trainer {
  name: string;
  party: Pokemon[];
  teraOrb: TeraOrb;
  money: number;

  constructor(name: string, party: Pokemon[] = [], teraOrb = new TeraOrb(), money = 1000) {
    this.name   = name;
    this.party  = party;
    this.teraOrb = teraOrb;
    this.money  = money;
  }

  get activePokemon(): Pokemon | null {
    return this.party.find(p => !p.isFainted) ?? null;
  }

  get hasUsablePokemon(): boolean {
    return this.party.some(p => !p.isFainted);
  }
}
