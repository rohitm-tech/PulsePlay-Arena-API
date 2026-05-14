import type { Types } from 'mongoose';
import { Types as MongooseTypes } from 'mongoose';
import { User } from '../modules/users/user.model';
import { Leaderboard } from '../modules/leaderboard/leaderboard.model';
import { UserArenaEngagement } from '../modules/arena/userArenaEngagement.model';
import { fanRankFromLevel, prestigeTierFromLevel, xpProgressInLevel } from './progressionEngine.service';
import { createNotification } from '../modules/notifications/notification.service';
import { evaluateArenaAchievements } from './arenaAchievementEval.service';

export async function grantSeasonXp(userId: string, seasonId: Types.ObjectId, amount: number, reason: string) {
  const uid = new MongooseTypes.ObjectId(userId);
  let e = await UserArenaEngagement.findOne({ userId: uid, seasonId });
  if (!e) {
    e = await UserArenaEngagement.create({ userId: uid, seasonId });
  }
  e.seasonXp += amount;
  await User.findByIdAndUpdate(uid, { $inc: { xpPoints: amount } });
  await Leaderboard.findOneAndUpdate({ userId: uid }, { $inc: { xp: amount } }, { upsert: true });
  const prog = xpProgressInLevel(e.seasonXp);
  e.prestigeTier = prestigeTierFromLevel(prog.level);
  e.fanRank = fanRankFromLevel(prog.level);
  await e.save();
  await createNotification(userId, {
    title: 'Arena XP',
    body: `+${amount} XP — ${reason}`,
    type: 'system',
    meta: { kind: 'arena_xp', amount, reason },
  });
  await evaluateArenaAchievements(userId, seasonId);
  return prog;
}
