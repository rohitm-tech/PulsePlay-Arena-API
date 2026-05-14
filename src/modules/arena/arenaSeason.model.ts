import mongoose, { Schema, Document } from 'mongoose';

export interface IArenaSeason extends Document {
  slug: string;
  name: string;
  startsAt: Date;
  endsAt: Date;
  active: boolean;
}

const arenaSeasonSchema = new Schema<IArenaSeason>(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    active: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const ArenaSeason = mongoose.model<IArenaSeason>('ArenaSeason', arenaSeasonSchema);
