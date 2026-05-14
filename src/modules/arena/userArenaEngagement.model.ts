import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IUserArenaEngagement extends Document {
  userId: Types.ObjectId;
  seasonId: Types.ObjectId;
  /** XP earned this season (separate from lifetime User.xpPoints). */
  seasonXp: number;
  prestigeTier: number;
  fanRank: string;
  loginStreak: number;
  predictionStreak: number;
  participationStreak: number;
  streakFreezesRemaining: number;
  lastLoginDay: string;
  lastPredictionDay: string;
  lastParticipationDay: string;
  /** Tournament pass tier index (0-based milestones). */
  passTier: number;
  passPremium: boolean;
  claimedFreeMilestones: number[];
  claimedPremiumMilestones: number[];
  coins: number;
  equippedTitle?: string;
  equippedFrame?: string;
  inventoryItemIds: string[];
  predictionAccuracy: { correct: number; total: number };
}

const userArenaEngagementSchema = new Schema<IUserArenaEngagement>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    seasonId: { type: Schema.Types.ObjectId, ref: 'ArenaSeason', required: true },
    seasonXp: { type: Number, default: 0 },
    prestigeTier: { type: Number, default: 0 },
    fanRank: { type: String, default: 'Rookie' },
    loginStreak: { type: Number, default: 0 },
    predictionStreak: { type: Number, default: 0 },
    participationStreak: { type: Number, default: 0 },
    streakFreezesRemaining: { type: Number, default: 1 },
    lastLoginDay: { type: String, default: '' },
    lastPredictionDay: { type: String, default: '' },
    lastParticipationDay: { type: String, default: '' },
    passTier: { type: Number, default: 0 },
    passPremium: { type: Boolean, default: false },
    claimedFreeMilestones: { type: [Number], default: [] },
    claimedPremiumMilestones: { type: [Number], default: [] },
    coins: { type: Number, default: 0 },
    equippedTitle: { type: String },
    equippedFrame: { type: String },
    inventoryItemIds: { type: [String], default: [] },
    predictionAccuracy: {
      type: { correct: { type: Number, default: 0 }, total: { type: Number, default: 0 } },
      default: () => ({ correct: 0, total: 0 }),
    },
  },
  { timestamps: true }
);

userArenaEngagementSchema.index({ userId: 1, seasonId: 1 }, { unique: true });
userArenaEngagementSchema.index({ seasonId: 1, seasonXp: -1 });
userArenaEngagementSchema.index({ seasonId: 1, loginStreak: -1 });
userArenaEngagementSchema.index({ seasonId: 1, 'predictionAccuracy.correct': -1 });

export const UserArenaEngagement = mongoose.model<IUserArenaEngagement>(
  'UserArenaEngagement',
  userArenaEngagementSchema
);
