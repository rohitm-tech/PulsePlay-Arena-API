export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ArenaAchievementDef {
  id: string;
  title: string;
  description: string;
  rarity: AchievementRarity;
  hidden?: boolean;
}

export const ARENA_ACHIEVEMENTS: ArenaAchievementDef[] = [
  { id: 'streak_7', title: 'Week of fire', description: '7-day login streak.', rarity: 'rare' },
  { id: 'predict_10', title: 'Sharp predictor', description: '10 correct tournament predictions.', rarity: 'epic' },
  { id: 'team_loyalist', title: 'Team loyalist', description: '5 loyalty-category picks for your favorite team.', rarity: 'rare' },
  { id: 'tournament_prophet', title: 'Tournament prophet', description: 'Resolve 3 long-range tournament predictions correctly.', rarity: 'legendary', hidden: true },
  { id: 'comeback_king', title: 'Comeback king', description: 'Return after a broken streak with a comeback bonus.', rarity: 'common' },
  { id: 'pass_5', title: 'Pass climber', description: 'Claim 5 tournament pass milestones.', rarity: 'common' },
];

export function achievementDef(id: string): ArenaAchievementDef | undefined {
  return ARENA_ACHIEVEMENTS.find((a) => a.id === id);
}
