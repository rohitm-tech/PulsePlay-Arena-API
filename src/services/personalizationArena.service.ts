import { Types } from 'mongoose';
import { geminiService } from './geminiService';
import { User } from '../modules/users/user.model';
import { UserArenaEngagement } from '../modules/arena/userArenaEngagement.model';

export interface PersonalizationPack {
  headline: string;
  missionsIdea: string[];
  predictionIdeas: string[];
  reminder: string;
}

export async function buildPersonalizationPack(userId: string, seasonId: Types.ObjectId): Promise<PersonalizationPack> {
  const uid = new Types.ObjectId(userId);
  const user = await User.findById(uid).lean();
  const engagement = await UserArenaEngagement.findOne({ userId: uid, seasonId }).lean();
  const team = user?.favoriteTeam ?? 'your favorite team';
  const streak = engagement?.loginStreak ?? 0;
  const hour = new Date().getUTCHours();

  if (!geminiService.isConfigured()) {
    return {
      headline: `Keep climbing — ${team} nights reward consistency.`,
      missionsIdea: ['Submit one prediction before the next match.', `Cheer ${team} with a loyalty pick.`],
      predictionIdeas: ['Match winner', 'Top batter from your side', 'Powerplay runs lean'],
      reminder: hour >= 12 && hour < 20 ? 'Prime time: lock picks before lineups firm up.' : 'Set a reminder before the toss.',
    };
  }

  const schema = {
    headline: 'string',
    missionsIdea: ['string'],
    predictionIdeas: ['string'],
    reminder: 'string',
  };

  const prompt = `You personalize a cricket tournament engagement app (PulsePlay Arena).
User favorite team: ${team}. Login streak: ${streak}. Season XP: ${engagement?.seasonXp ?? 0}.
Return JSON only with short copy (max 8 words per string in arrays), encouraging but not spammy.`;

  try {
    return await geminiService.generateJSON<PersonalizationPack>(prompt, schema);
  } catch {
    return {
      headline: 'Stay on the board — small daily moves compound.',
      missionsIdea: ['One prediction today', 'Check Arena after work'],
      predictionIdeas: ['Match result', 'Player milestone'],
      reminder: 'Pick deadlines sneak up — set a calendar ping.',
    };
  }
}
