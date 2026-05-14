import mongoose, { Schema, Document, Types } from 'mongoose';

export type MissionCadence = 'daily' | 'weekly' | 'seasonal';

export interface IUserMission extends Document {
  userId: Types.ObjectId;
  seasonId: Types.ObjectId;
  key: string;
  title: string;
  description: string;
  cadence: MissionCadence;
  target: number;
  progress: number;
  xpReward: number;
  coinReward: number;
  completed: boolean;
  expiresAt: Date;
}

const userMissionSchema = new Schema<IUserMission>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    seasonId: { type: Schema.Types.ObjectId, ref: 'ArenaSeason', required: true },
    key: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    cadence: { type: String, enum: ['daily', 'weekly', 'seasonal'], required: true },
    target: { type: Number, required: true },
    progress: { type: Number, default: 0 },
    xpReward: { type: Number, default: 25 },
    coinReward: { type: Number, default: 5 },
    completed: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

userMissionSchema.index({ userId: 1, seasonId: 1, key: 1 }, { unique: true });

export const UserMission = mongoose.model<IUserMission>('UserMission', userMissionSchema);
