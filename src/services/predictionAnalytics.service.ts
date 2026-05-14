import type { Types } from 'mongoose';
import { Types as MongooseTypes } from 'mongoose';
import { TournamentPrediction } from '../modules/arena/tournamentPrediction.model';

export async function predictionAnalyticsForUser(userId: string, seasonId: Types.ObjectId) {
  const uid = new MongooseTypes.ObjectId(userId);
  const preds = await TournamentPrediction.find({ userId: uid, seasonId }).lean();
  const byCat: Record<string, number> = {};
  for (const p of preds) {
    byCat[p.category] = (byCat[p.category] ?? 0) + 1;
  }
  const resolved = preds.filter((p) => p.status === 'resolved');
  const correct = resolved.filter((p) => p.correct).length;
  const avgConfidence =
    preds.length === 0 ? 0 : preds.reduce((s, p) => s + (p.confidence ?? 0), 0) / preds.length;
  return {
    total: preds.length,
    resolved: resolved.length,
    correct,
    accuracyPct: resolved.length ? Math.round((correct / resolved.length) * 100) : null,
    byCategory: byCat,
    avgConfidence: Math.round(avgConfidence * 10) / 10,
  };
}
