export interface MoveSpec {
  id: string;
  name: string;
  type: string;
  category: 'Physical' | 'Special' | 'Status';
  power: number;
  accuracy: number;   // 0 = always hits
  pp: number;
  priority: number;
  effect: string | null;
  effect_chance: number;
  target: string;
}

export class MoveInstance {
  spec: MoveSpec;
  currentPP: number;

  constructor(spec: MoveSpec) {
    this.spec = spec;
    this.currentPP = spec.pp;
  }

  get name() { return this.spec.name; }
  get type() { return this.spec.type; }
  get isUsable() { return this.currentPP > 0; }

  use() {
    if (this.currentPP > 0) this.currentPP--;
  }

  restore(amount?: number) {
    this.currentPP = amount == null
      ? this.spec.pp
      : Math.min(this.spec.pp, this.currentPP + amount);
  }
}
