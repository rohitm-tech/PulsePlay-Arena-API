import type { Types } from 'mongoose';
import { UserMission } from '../modules/arena/userMission.model';

function endOfUtcDay(d: Date): Date {
  const x = new Date(d);
  x.setUTCHours(23, 59, 59, 999);
  return x;
}

function endOfUtcWeek(d: Date): Date {
  const x = new Date(d);
  const day = x.getUTCDay();
  const add = (7 - day) % 7;
  x.setUTCDate(x.getUTCDate() + add);
  x.setUTCHours(23, 59, 59, 999);
  return x;
}

export async function ensureMissionsForUser(userId: string, seasonId: Types.ObjectId): Promise<void> {
  const now = new Date();
  const dayKey = now.toISOString().slice(0, 10);

  const dailySpecs = [
    {
      key: `daily_login_${dayKey}`,
      title: 'Daily check-in',
      description: 'Open Arena today.',
      target: 1,
      xpReward: 15,
      coinReward: 5,
    },
    {
      key: `daily_predict_${dayKey}`,
      title: 'Make a call',
      description: 'Submit one tournament prediction.',
      target: 1,
      xpReward: 25,
      coinReward: 10,
    },
  ];

  for (const spec of dailySpecs) {
    await UserMission.findOneAndUpdate(
      { userId, seasonId, key: spec.key },
      {
        $setOnInsert: {
          userId,
          seasonId,
          key: spec.key,
          title: spec.title,
          description: spec.description,
          cadence: 'daily',
          target: spec.target,
          progress: 0,
          xpReward: spec.xpReward,
          coinReward: spec.coinReward,
          completed: false,
          expiresAt: endOfUtcDay(now),
        },
      },
      { upsert: true }
    );
  }

  const weekKey = `${now.getUTCFullYear()}-W${String(Math.ceil((now.getUTCDate() + 6 - now.getUTCDay()) / 7)).padStart(2, '0')}`;
  await UserMission.findOneAndUpdate(
    { userId, seasonId, key: `weekly_streak_${weekKey}` },
    {
      $setOnInsert: {
        userId,
        seasonId,
        key: `weekly_streak_${weekKey}`,
        title: 'Streak warrior',
        description: 'Maintain any 5-day streak this week (login or predictions).',
        cadence: 'weekly',
        target: 5,
        progress: 0,
        xpReward: 80,
        coinReward: 25,
        completed: false,
        expiresAt: endOfUtcWeek(now),
      },
    },
    { upsert: true }
  );
}
