import type { Types } from 'mongoose';
import { UserAchievementUnlock } from '../modules/arena/userAchievementUnlock.model';
import { UserArenaEngagement } from '../modules/arena/userArenaEngagement.model';
import { TournamentPrediction } from '../modules/arena/tournamentPrediction.model';
import { ARENA_ACHIEVEMENTS, achievementDef } from './arenaAchievementCatalog.service';
import { createNotification } from '../modules/notifications/notification.service';

async function unlock(userId: string, seasonId: Types.ObjectId, achievementId: string) {
  const def = achievementDef(achievementId);
  if (!def) return;
  const exists = await UserAchievementUnlock.findOne({ userId, seasonId, achievementId });
  if (exists) return;
  await UserAchievementUnlock.create({
    userId,
    seasonId,
    achievementId,
    rarity: def.rarity,
    hidden: Boolean(def.hidden),
  });
  await createNotification(userId, {
    title: 'Achievement unlocked',
    body: `${def.title} — ${def.description}`,
    type: 'system',
    meta: { kind: 'arena_achievement', achievementId },
  });
}

export async function evaluateArenaAchievements(userId: string, seasonId: Types.ObjectId): Promise<void> {
  const e = await UserArenaEngagement.findOne({ userId, seasonId });
  if (!e) return;

  if (e.loginStreak >= 7) await unlock(userId, seasonId, 'streak_7');

  const correctPreds = await TournamentPrediction.countDocuments({
    userId,
    seasonId,
    status: 'resolved',
    correct: true,
  });
  if (correctPreds >= 10) await unlock(userId, seasonId, 'predict_10');

  const loyalty = await TournamentPrediction.countDocuments({
    userId,
    seasonId,
    category: 'team_loyalty',
  });
  if (loyalty >= 5) await unlock(userId, seasonId, 'team_loyalist');

  const longCorrect = await TournamentPrediction.countDocuments({
    userId,
    seasonId,
    category: 'tournament_long',
    status: 'resolved',
    correct: true,
  });
  if (longCorrect >= 3) await unlock(userId, seasonId, 'tournament_prophet');

  const claimed = (e.claimedFreeMilestones?.length ?? 0) + (e.claimedPremiumMilestones?.length ?? 0);
  if (claimed >= 5) await unlock(userId, seasonId, 'pass_5');

  void ARENA_ACHIEVEMENTS;
}

export async function unlockAchievementById(userId: string, seasonId: Types.ObjectId, achievementId: string) {
  await unlock(userId, seasonId, achievementId);
}
