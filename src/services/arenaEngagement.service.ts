import type { Types } from 'mongoose';
import { User } from '../modules/users/user.model';
import { Leaderboard } from '../modules/leaderboard/leaderboard.model';
import { UserArenaEngagement } from '../modules/arena/userArenaEngagement.model';
import {
  fanRankFromLevel,
  prestigeTierFromLevel,
  xpProgressInLevel,
} from './progressionEngine.service';
import { comebackBonusXp, nextLoginStreak, streakMultiplier } from './streakEngine.service';
import { createNotification } from '../modules/notifications/notification.service';
import { evaluateArenaAchievements, unlockAchievementById } from './arenaAchievementEval.service';
import { bumpMissionProgress } from './arenaMissionProgress.service';

export async function getOrCreateEngagement(userId: string, seasonId: Types.ObjectId) {
  let doc = await UserArenaEngagement.findOne({ userId, seasonId });
  if (!doc) {
    doc = await UserArenaEngagement.create({
      userId,
      seasonId,
    });
  }
  return doc;
}

export async function getEngagementSummary(userId: string, seasonId: Types.ObjectId) {
  const e = await getOrCreateEngagement(userId, seasonId);
  const prog = xpProgressInLevel(e.seasonXp);
  const prestige = prestigeTierFromLevel(prog.level);
  const rank = fanRankFromLevel(prog.level);
  if (e.prestigeTier !== prestige || e.fanRank !== rank) {
    e.prestigeTier = prestige;
    e.fanRank = rank;
    await e.save();
  }
  return { engagement: e, progression: prog };
}

export async function recordArenaHeartbeat(userId: string, seasonId: Types.ObjectId, useFreeze = false) {
  const e = await getOrCreateEngagement(userId, seasonId);
  const prevStreak = e.loginStreak;
  const { streak, lastDay, freezesLeft, missed } = nextLoginStreak(
    e.lastLoginDay,
    e.loginStreak,
    new Date(),
    useFreeze,
    e.streakFreezesRemaining
  );
  const bonus = comebackBonusXp(missed, prevStreak);
  e.loginStreak = streak;
  e.lastLoginDay = lastDay;
  e.streakFreezesRemaining = freezesLeft;
  if (bonus > 0) {
    e.seasonXp += bonus;
    await User.findByIdAndUpdate(userId, { $inc: { xpPoints: bonus } });
    await Leaderboard.findOneAndUpdate({ userId }, { $inc: { xp: bonus } }, { upsert: true });
    await createNotification(userId, {
      title: 'Comeback bonus',
      body: `You earned ${bonus} XP for returning to the Arena.`,
      type: 'system',
      meta: { kind: 'arena_comeback', xp: bonus },
    });
    await unlockAchievementById(userId, seasonId, 'comeback_king');
  }
  const mult = streakMultiplier(streak);
  const tinyXp = Math.round(5 * mult);
  e.seasonXp += tinyXp;
  const part = nextLoginStreak(e.lastParticipationDay, e.participationStreak, new Date(), false, 0);
  e.participationStreak = part.streak;
  e.lastParticipationDay = part.lastDay;
  await User.findByIdAndUpdate(userId, { $inc: { xpPoints: tinyXp }, $set: { streak } });
  await Leaderboard.findOneAndUpdate({ userId }, { $set: { streak }, $inc: { xp: tinyXp } }, { upsert: true });

  const prog = xpProgressInLevel(e.seasonXp);
  e.prestigeTier = prestigeTierFromLevel(prog.level);
  e.fanRank = fanRankFromLevel(prog.level);
  await e.save();

  await evaluateArenaAchievements(userId, seasonId);
  await bumpMissionProgress(userId, seasonId, 'daily_login_', 1);
  return getEngagementSummary(userId, seasonId);
}
