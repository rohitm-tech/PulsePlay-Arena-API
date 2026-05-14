import type { Types } from 'mongoose';
import { Types as MongooseTypes } from 'mongoose';
import { TournamentPrediction, type PredictionCategory } from '../modules/arena/tournamentPrediction.model';
import { getOrCreateEngagement } from './arenaEngagement.service';
import { grantSeasonXp } from './arenaXpGrant.service';
import { bumpMissionProgress } from './arenaMissionProgress.service';
import { nextLoginStreak, streakMultiplier } from './streakEngine.service';

export async function submitTournamentPrediction(
  userId: string,
  seasonId: Types.ObjectId,
  input: {
    category: PredictionCategory;
    matchId?: string;
    subjectType: 'match' | 'team' | 'player' | 'tournament';
    subjectId: string;
    pick: string;
    confidence: number;
  }
) {
  const uid = new MongooseTypes.ObjectId(userId);
  const pred = await TournamentPrediction.create({
    userId: uid,
    seasonId,
    category: input.category,
    matchId: input.matchId,
    subjectType: input.subjectType,
    subjectId: input.subjectId,
    pick: input.pick,
    confidence: Math.min(5, Math.max(1, input.confidence)),
  });

  const e = await getOrCreateEngagement(userId, seasonId);
  const { streak, lastDay } = nextLoginStreak(e.lastPredictionDay, e.predictionStreak, new Date(), false, 0);
  e.predictionStreak = streak;
  e.lastPredictionDay = lastDay;
  await e.save();

  const mult = streakMultiplier(streak);
  const bonusXp = Math.round((10 + pred.confidence * 5) * mult);
  await grantSeasonXp(userId, seasonId, bonusXp, 'Prediction submitted');
  await bumpMissionProgress(userId, seasonId, 'daily_predict_', 1);
  return pred;
}
