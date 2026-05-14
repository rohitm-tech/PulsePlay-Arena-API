/** Minimum season XP to reach each level (level 1 starts at 0). */
const LEVEL_MIN_XP = [0, 100, 250, 500, 900, 1500, 2400, 3800, 5800, 8500, 12_000];

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level <= LEVEL_MIN_XP.length) return LEVEL_MIN_XP[level - 1] ?? 0;
  const top = LEVEL_MIN_XP[LEVEL_MIN_XP.length - 1] ?? 12_000;
  return top + (level - LEVEL_MIN_XP.length) * 2500;
}

export function levelFromSeasonXp(seasonXp: number): number {
  for (let L = 99; L >= 1; L--) {
    if (seasonXp >= xpForLevel(L)) return L;
  }
  return 1;
}

export function xpProgressInLevel(seasonXp: number): { level: number; current: number; next: number; pct: number } {
  const level = levelFromSeasonXp(seasonXp);
  const curFloor = xpForLevel(level);
  const nextFloor = xpForLevel(level + 1);
  const span = Math.max(1, nextFloor - curFloor);
  const current = seasonXp - curFloor;
  const pct = Math.min(100, Math.round((current / span) * 100));
  return { level, current, next: nextFloor, pct };
}

export function prestigeTierFromLevel(level: number): number {
  if (level >= 40) return 4;
  if (level >= 25) return 3;
  if (level >= 15) return 2;
  if (level >= 8) return 1;
  return 0;
}

export function fanRankFromLevel(level: number): string {
  if (level >= 35) return 'Legend';
  if (level >= 25) return 'Veteran';
  if (level >= 15) return 'All-Star';
  if (level >= 8) return 'Starter+';
  return 'Rookie';
}

export function passMilestoneRewards(tierIndex: number): { coins: number; xpBoost: number; cosmeticId?: string } {
  const baseCoins = 20 + tierIndex * 10;
  return { coins: baseCoins, xpBoost: tierIndex % 3 === 0 ? 1.1 : 1 };
}
