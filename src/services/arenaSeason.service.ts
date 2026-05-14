import { ArenaSeason, type IArenaSeason } from '../modules/arena/arenaSeason.model';
import type { Document, Types } from 'mongoose';

const DEFAULT_SLUG = 'ipl-arena-2026';

export async function ensureDefaultSeason(): Promise<IArenaSeason & Document> {
  let season = await ArenaSeason.findOne({ active: true });
  if (season) return season;
  if (!season) {
    const now = new Date();
    const end = new Date(now.getTime() + 120 * 24 * 60 * 60 * 1000);
    await ArenaSeason.findOneAndUpdate(
      { slug: DEFAULT_SLUG },
      {
        $setOnInsert: {
          slug: DEFAULT_SLUG,
          name: 'Arena Season 2026',
          startsAt: now,
          endsAt: end,
        },
        $set: { active: true },
      },
      { upsert: true, new: true }
    );
    season = await ArenaSeason.findOne({ slug: DEFAULT_SLUG });
  }
  if (!season) throw new Error('Arena season bootstrap failed');
  await ArenaSeason.updateMany({ _id: { $ne: season._id } }, { $set: { active: false } });
  return season;
}

export function seasonIdString(season: { _id: Types.ObjectId }): string {
  return season._id.toString();
}
