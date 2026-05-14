import type { Types } from 'mongoose';
import { ApiError } from '../utils/apiError';
import { getOrCreateEngagement } from './arenaEngagement.service';
import { passMilestoneRewards } from './progressionEngine.service';
import { grantSeasonXp } from './arenaXpGrant.service';
import { evaluateArenaAchievements } from './arenaAchievementEval.service';

export async function claimPassMilestone(
  userId: string,
  seasonId: Types.ObjectId,
  milestoneIndex: number,
  track: 'free' | 'premium'
) {
  const e = await getOrCreateEngagement(userId, seasonId);
  const requiredXp = milestoneIndex * 400;
  if (e.seasonXp < requiredXp) throw new ApiError(400, 'Season XP too low for this milestone');
  if (track === 'premium' && !e.passPremium) throw new ApiError(403, 'Premium track not unlocked');
  const arr = track === 'free' ? e.claimedFreeMilestones : e.claimedPremiumMilestones;
  if (arr.includes(milestoneIndex)) throw new ApiError(400, 'Already claimed');
  const rewards = passMilestoneRewards(milestoneIndex);
  arr.push(milestoneIndex);
  e.coins += rewards.coins * (track === 'premium' ? 2 : 1);
  await e.save();
  const xpGrant = track === 'premium' ? 40 : 20;
  await grantSeasonXp(userId, seasonId, xpGrant, `Tournament pass (${track})`);
  await evaluateArenaAchievements(userId, seasonId);
  return { engagement: e, rewards };
}
