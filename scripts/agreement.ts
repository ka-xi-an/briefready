export const LABELS = ["C", "U", "M"];

export function agreement(pairs: [string, string][]) {
  const share = (side: 0 | 1, label: string) => pairs.filter((p) => p[side] === label).length / pairs.length;
  const observed = pairs.filter(([a, b]) => a === b).length / pairs.length;
  const chance = LABELS.reduce((sum, l) => sum + share(0, l) * share(1, l), 0);
  return { observed, kappa: chance === 1 ? 1 : (observed - chance) / (1 - chance) };
}
