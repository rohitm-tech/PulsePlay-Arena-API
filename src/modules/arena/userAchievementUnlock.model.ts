import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IUserAchievementUnlock extends Document {
  userId: Types.ObjectId;
  seasonId: Types.ObjectId;
  achievementId: string;
  rarity: string;
  hidden: boolean;
}

const userAchievementUnlockSchema = new Schema<IUserAchievementUnlock>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    seasonId: { type: Schema.Types.ObjectId, ref: 'ArenaSeason', required: true },
    achievementId: { type: String, required: true },
    rarity: { type: String, default: 'common' },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userAchievementUnlockSchema.index({ userId: 1, seasonId: 1, achievementId: 1 }, { unique: true });

export const UserAchievementUnlock = mongoose.model<IUserAchievementUnlock>(
  'UserAchievementUnlock',
  userAchievementUnlockSchema
);
