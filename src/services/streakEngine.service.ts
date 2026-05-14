function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function prevDayKey(day: string): string {
  const t = new Date(`${day}T12:00:00.000Z`).getTime() - 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

export function nextLoginStreak(
  lastDay: string,
  currentStreak: number,
  today: Date,
  useFreeze: boolean,
  freezesLeft: number
): { streak: number; lastDay: string; freezesLeft: number; missed: boolean } {
  const t = dayKey(today);
  if (!lastDay) return { streak: 1, lastDay: t, freezesLeft, missed: false };
  if (lastDay === t) return { streak: currentStreak, lastDay: t, freezesLeft, missed: false };
  if (lastDay === prevDayKey(t)) return { streak: currentStreak + 1, lastDay: t, freezesLeft, missed: false };
  if (useFreeze && freezesLeft > 0) {
    return { streak: currentStreak + 1, lastDay: t, freezesLeft: freezesLeft - 1, missed: true };
  }
  return { streak: 1, lastDay: t, freezesLeft, missed: true };
}

export function streakMultiplier(streak: number): number {
  if (streak >= 30) return 1.35;
  if (streak >= 14) return 1.2;
  if (streak >= 7) return 1.1;
  return 1;
}

export function comebackBonusXp(missed: boolean, previousStreak: number): number {
  if (!missed || previousStreak < 3) return 0;
  return 15 + Math.min(50, previousStreak * 2);
}
