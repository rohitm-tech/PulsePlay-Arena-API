import type { Types } from 'mongoose';
import { grantSeasonXp } from './arenaXpGrant.service';
import { UserArenaEngagement } from '../modules/arena/userArenaEngagement.model';
import { UserMission } from '../modules/arena/userMission.model';

export async function bumpMissionProgress(
  userId: string,
  seasonId: Types.ObjectId,
  keyPrefix: string,
  amount = 1
): Promise<void> {
  const escaped = keyPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const missions = await UserMission.find({
    userId,
    seasonId,
    key: new RegExp(`^${escaped}`),
    completed: false,
    expiresAt: { $gt: new Date() },
  });
  for (const m of missions) {
    m.progress = Math.min(m.target, m.progress + amount);
    if (m.progress >= m.target) {
      m.completed = true;
      await grantSeasonXp(userId, seasonId, m.xpReward, `Mission: ${m.title}`);
      await UserArenaEngagement.findOneAndUpdate({ userId, seasonId }, { $inc: { coins: m.coinReward } });
    }
    await m.save();
  }
}
