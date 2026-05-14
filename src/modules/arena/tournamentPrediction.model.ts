import mongoose, { Schema, Document, Types } from 'mongoose';

export type PredictionCategory =
  | 'match_result'
  | 'tournament_long'
  | 'playoff'
  | 'player_prop'
  | 'team_loyalty';

export type PredictionStatus = 'open' | 'locked' | 'resolved';

export interface ITournamentPrediction extends Document {
  userId: Types.ObjectId;
  seasonId: Types.ObjectId;
  category: PredictionCategory;
  matchId?: string;
  subjectType: 'match' | 'team' | 'player' | 'tournament';
  subjectId: string;
  pick: string;
  confidence: number;
  status: PredictionStatus;
  correct?: boolean;
  xpAwarded: number;
}

const tournamentPredictionSchema = new Schema<ITournamentPrediction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seasonId: { type: Schema.Types.ObjectId, ref: 'ArenaSeason', required: true, index: true },
    category: {
      type: String,
      enum: ['match_result', 'tournament_long', 'playoff', 'player_prop', 'team_loyalty'],
      required: true,
    },
    matchId: { type: String, index: true },
    subjectType: { type: String, enum: ['match', 'team', 'player', 'tournament'], required: true },
    subjectId: { type: String, required: true },
    pick: { type: String, required: true },
    confidence: { type: Number, min: 1, max: 5, default: 3 },
    status: { type: String, enum: ['open', 'locked', 'resolved'], default: 'open' },
    correct: { type: Boolean },
    xpAwarded: { type: Number, default: 0 },
  },
  { timestamps: true }
);

tournamentPredictionSchema.index({ userId: 1, seasonId: 1, category: 1, subjectId: 1 });

export const TournamentPrediction = mongoose.model<ITournamentPrediction>(
  'TournamentPrediction',
  tournamentPredictionSchema
);
