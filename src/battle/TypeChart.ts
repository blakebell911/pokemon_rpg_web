let chart: Record<string, Record<string, number>> = {};

export function loadTypeChart(data: Record<string, Record<string, number>>) {
  chart = data;
}

export function getEffectiveness(moveType: string, defenderTypes: string[]): number {
  const row = chart[moveType] ?? {};
  return defenderTypes.reduce((mult, t) => mult * (row[t] ?? 1.0), 1.0);
}

export function effectivenessLabel(mult: number): string {
  if (mult === 0)   return "It had no effect!";
  if (mult >= 4)    return "It's super effective!!";
  if (mult >= 2)    return "It's super effective!";
  if (mult <= 0.25) return "It's not very effective...";
  if (mult < 1)     return "It's not very effective...";
  return "";
}
