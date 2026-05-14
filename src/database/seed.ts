import mongoose, { Types } from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../modules/users/user.model';
import { Leaderboard } from '../modules/leaderboard/leaderboard.model';
import { Notification } from '../modules/notifications/notification.model';
import type { UserRole } from '../modules/users/user.model';
import { ArenaSeason } from '../modules/arena/arenaSeason.model';
import { UserArenaEngagement } from '../modules/arena/userArenaEngagement.model';
import { UserMission } from '../modules/arena/userMission.model';
import { UserAchievementUnlock } from '../modules/arena/userAchievementUnlock.model';
import { TournamentPrediction } from '../modules/arena/tournamentPrediction.model';
import { Poll } from '../modules/polls/poll.model';
import { ChatMessage } from '../modules/chat/chat.model';
import { ChatReport } from '../modules/chat/chatReport.model';
import { fanRankFromLevel, levelFromSeasonXp, prestigeTierFromLevel } from '../services/progressionEngine.service';
import { achievementDef } from '../services/arenaAchievementCatalog.service';

dotenv.config();

/** Synthetic match id — not from CricAPI; safe to wipe/reseed. */
const SEED_SYNTHETIC_MATCH_ID = '__seed__';

const SEED_SEASON_SLUG = 'ipl-arena-2026';

type SeedUser = {
  email: string;
  name: string;
  password: string;
  role?: UserRole;
  favoriteTeam?: string;
  favoritePlayers?: string[];
  xpPoints: number;
  correctPredictions: number;
  streak: number;
  badges: string[];
};

const DEMO_NOTIFICATION_TITLE = 'PulsePlay demo notification';

/** Demo users + leaderboard stats (does not seed live matches, CricAPI cache, or AI payloads). */
const SEED_USERS: SeedUser[] = [
  {
    email: 'admin@pulseplay.local',
    name: 'Pulse Admin',
    password: 'Admin12345!',
    role: 'admin',
    favoriteTeam: 'IND',
    xpPoints: 5200,
    correctPredictions: 28,
    streak: 9,
    badges: ['founder'],
  },
  {
    email: 'fan@pulseplay.local',
    name: 'Super Fan',
    password: 'Fan12345!',
    favoriteTeam: 'RCB',
    xpPoints: 120,
    correctPredictions: 4,
    streak: 1,
    badges: ['early'],
  },
  {
    email: 'nova@pulseplay.local',
    name: 'Nova Patel',
    password: 'Demo12345!',
    favoriteTeam: 'MI',
    xpPoints: 12480,
    correctPredictions: 52,
    streak: 14,
    badges: ['early'],
    favoritePlayers: ['Rohit Sharma', 'Jasprit Bumrah'],
  },
  {
    email: 'eli@pulseplay.local',
    name: 'Eli Carter',
    password: 'Demo12345!',
    favoriteTeam: 'CSK',
    xpPoints: 9820,
    correctPredictions: 41,
    streak: 11,
    badges: [],
  },
  {
    email: 'mei@pulseplay.local',
    name: 'Mei Tan',
    password: 'Demo12345!',
    favoriteTeam: 'KKR',
    xpPoints: 7650,
    correctPredictions: 33,
    streak: 8,
    badges: ['early'],
  },
  {
    email: 'rohan@pulseplay.local',
    name: 'Rohan Iyer',
    password: 'Demo12345!',
    favoriteTeam: 'RCB',
    xpPoints: 5410,
    correctPredictions: 24,
    streak: 6,
    badges: [],
  },
  {
    email: 'sofia@pulseplay.local',
    name: 'Sofia Martins',
    password: 'Demo12345!',
    favoriteTeam: 'DC',
    xpPoints: 4180,
    correctPredictions: 19,
    streak: 5,
    badges: [],
  },
  {
    email: 'jamal@pulseplay.local',
    name: 'Jamal Brooks',
    password: 'Demo12345!',
    favoriteTeam: 'SRH',
    xpPoints: 3290,
    correctPredictions: 15,
    streak: 4,
    badges: [],
  },
  {
    email: 'yuki@pulseplay.local',
    name: 'Yuki Sato',
    password: 'Demo12345!',
    favoriteTeam: 'LSG',
    xpPoints: 2180,
    correctPredictions: 11,
    streak: 3,
    badges: [],
  },
  {
    email: 'alex@pulseplay.local',
    name: 'Alex Morgan',
    password: 'Demo12345!',
    favoriteTeam: 'GT',
    xpPoints: 1560,
    correctPredictions: 8,
    streak: 2,
    badges: [],
  },
  {
    email: 'priya@pulseplay.local',
    name: 'Priya Nair',
    password: 'Demo12345!',
    favoriteTeam: 'RR',
    xpPoints: 890,
    correctPredictions: 5,
    streak: 2,
    badges: [],
  },
  {
    email: 'chris@pulseplay.local',
    name: 'Chris Lee',
    password: 'Demo12345!',
    favoriteTeam: 'PBKS',
    xpPoints: 420,
    correctPredictions: 2,
    streak: 1,
    badges: [],
  },
  {
    email: 'taylor@pulseplay.local',
    name: 'Taylor Kim',
    password: 'Demo12345!',
    favoriteTeam: 'MI',
    xpPoints: 180,
    correctPredictions: 1,
    streak: 1,
    badges: [],
  },
  {
    email: 'sam@pulseplay.local',
    name: 'Sam Rivera',
    password: 'Demo12345!',
    favoriteTeam: 'CSK',
    xpPoints: 45,
    correctPredictions: 0,
    streak: 0,
    badges: [],
  },
];

/** Arena season XP / streaks keyed by email (no external APIs). */
const SEED_ARENA_ENGAGEMENT: Record<
  string,
  {
    seasonXp: number;
    loginStreak: number;
    predictionStreak: number;
    participationStreak: number;
    coins: number;
    passPremium?: boolean;
    claimedFree?: number[];
    claimedPremium?: number[];
    equippedTitle?: string;
    inventoryItemIds?: string[];
    predictionAccuracy?: { correct: number; total: number };
  }
> = {
  'admin@pulseplay.local': {
    seasonXp: 3200,
    loginStreak: 12,
    predictionStreak: 5,
    participationStreak: 10,
    coins: 420,
    passPremium: true,
    claimedFree: [0, 1, 2],
    claimedPremium: [0],
    equippedTitle: 'Groundskeeper',
    inventoryItemIds: ['frame_neon', 'badge_seed'],
    predictionAccuracy: { correct: 14, total: 18 },
  },
  'fan@pulseplay.local': {
    seasonXp: 80,
    loginStreak: 2,
    predictionStreak: 1,
    participationStreak: 2,
    coins: 35,
    claimedFree: [0],
    predictionAccuracy: { correct: 1, total: 3 },
  },
  'nova@pulseplay.local': {
    seasonXp: 8900,
    loginStreak: 21,
    predictionStreak: 9,
    participationStreak: 18,
    coins: 980,
    passPremium: true,
    claimedFree: [0, 1, 2, 3, 4, 5],
    claimedPremium: [0, 1, 2],
    equippedTitle: 'Prophet',
    inventoryItemIds: ['frame_gold', 'title_oracle'],
    predictionAccuracy: { correct: 42, total: 55 },
  },
  'eli@pulseplay.local': {
    seasonXp: 4100,
    loginStreak: 11,
    predictionStreak: 4,
    participationStreak: 11,
    coins: 310,
    claimedFree: [0, 1, 2],
    predictionAccuracy: { correct: 22, total: 30 },
  },
  'mei@pulseplay.local': {
    seasonXp: 2800,
    loginStreak: 8,
    predictionStreak: 3,
    participationStreak: 8,
    coins: 210,
    claimedFree: [0, 1],
    predictionAccuracy: { correct: 15, total: 22 },
  },
};

function defaultArenaForEmail(email: string, xp: number) {
  const tier = Math.max(0, Math.min(8, Math.floor(xp / 1500)));
  return {
    seasonXp: Math.min(12_000, Math.floor(xp * 0.35)),
    loginStreak: Math.max(1, Math.min(14, tier + 1)),
    predictionStreak: Math.max(0, tier),
    participationStreak: Math.max(1, tier + 1),
    coins: 40 + tier * 15,
    claimedFree: tier >= 2 ? [0, 1] : [0],
    predictionAccuracy: {
      correct: Math.max(0, Math.floor(xp / 400)),
      total: Math.max(1, Math.floor(xp / 300)),
    },
  };
}

async function syncLeaderboard(
  userId: Types.ObjectId,
  row: { xp: number; correctPredictions: number; streak: number }
): Promise<void> {
  await Leaderboard.findOneAndUpdate(
    { userId },
    { $set: { userId, xp: row.xp, correctPredictions: row.correctPredictions, streak: row.streak } },
    { upsert: true }
  );
}

async function upsertSeedUser(row: SeedUser): Promise<void> {
  const existing = await User.findOne({ email: row.email });
  const stats = {
    name: row.name,
    favoriteTeam: row.favoriteTeam,
    favoritePlayers: row.favoritePlayers ?? [],
    xpPoints: row.xpPoints,
    correctPredictions: row.correctPredictions,
    streak: row.streak,
    badges: row.badges,
    role: row.role ?? 'user',
  };

  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      {
        $set: {
          ...stats,
        },
      }
    );
    await syncLeaderboard(existing._id, {
      xp: row.xpPoints,
      correctPredictions: row.correctPredictions,
      streak: row.streak,
    });
    console.log('Updated user + leaderboard:', row.email);
    return;
  }

  const created = await User.create({
    email: row.email,
    password: row.password,
    ...stats,
  });
  await syncLeaderboard(created._id, {
    xp: row.xpPoints,
    correctPredictions: row.correctPredictions,
    streak: row.streak,
  });
  console.log('Created user + leaderboard:', row.email, row.role === 'admin' ? '(admin)' : '');
}

/** Cross-follow seed accounts so leaderboards / social achievements have realistic counts. */
async function wireDemoFollows(): Promise<void> {
  const emails = SEED_USERS.map((u) => u.email);
  const users = await User.find({ email: { $in: emails } }).select('_id email').lean();
  if (users.length < 2) return;
  const ids = users.map((u) => u._id as Types.ObjectId);
  for (const u of users) {
    const others = ids.filter((id) => !id.equals(u._id)).slice(0, 10);
    await User.updateOne({ _id: u._id }, { $set: { followingIds: others } });
  }
  console.log('Linked demo follows between seed users (up to 10 each).');
}

async function seedDemoNotifications(): Promise<void> {
  const exists = await Notification.exists({ title: DEMO_NOTIFICATION_TITLE });
  if (exists) return;
  const emails = SEED_USERS.map((u) => u.email);
  const recipients = await User.find({ email: { $in: emails } })
    .sort({ xpPoints: -1 })
    .limit(4)
    .select('_id')
    .lean();
  for (const r of recipients) {
    await Notification.create({
      userId: r._id,
      title: DEMO_NOTIFICATION_TITLE,
      body: 'Sample system notification from the database seed — polls, streaks, and XP sync here.',
      type: 'system',
      read: false,
    });
  }
  console.log('Seeded sample notifications for top XP demo users.');
}

async function seedArenaSeason(): Promise<Types.ObjectId> {
  const startsAt = new Date();
  const endsAt = new Date(startsAt.getTime() + 150 * 24 * 60 * 60 * 1000);
  let season = await ArenaSeason.findOne({ slug: SEED_SEASON_SLUG });
  if (!season) {
    season = await ArenaSeason.create({
      slug: SEED_SEASON_SLUG,
      name: 'Arena Season 2026 (Seed)',
      startsAt,
      endsAt,
      active: true,
    });
  } else {
    season.name = 'Arena Season 2026 (Seed)';
    season.startsAt = startsAt;
    season.endsAt = endsAt;
    season.active = true;
    await season.save();
  }
  await ArenaSeason.updateMany({ _id: { $ne: season._id } }, { $set: { active: false } });
  console.log('Arena season:', SEED_SEASON_SLUG, season._id.toString());
  return season._id as Types.ObjectId;
}

async function seedArenaEngagements(seasonId: Types.ObjectId): Promise<Map<string, Types.ObjectId>> {
  const emailToId = new Map<string, Types.ObjectId>();
  const users = await User.find({ email: { $in: SEED_USERS.map((u) => u.email) } })
    .select('_id email xpPoints')
    .lean();
  for (const u of users) {
    emailToId.set(String(u.email).toLowerCase(), u._id as Types.ObjectId);
  }

  const today = new Date().toISOString().slice(0, 10);
  for (const row of SEED_USERS) {
    const userId = emailToId.get(row.email.toLowerCase());
    if (!userId) continue;
    const custom = SEED_ARENA_ENGAGEMENT[row.email] ?? defaultArenaForEmail(row.email, row.xpPoints);
    const level = levelFromSeasonXp(custom.seasonXp);
    await UserArenaEngagement.findOneAndUpdate(
      { userId, seasonId },
      {
        $set: {
          userId,
          seasonId,
          seasonXp: custom.seasonXp,
          prestigeTier: prestigeTierFromLevel(level),
          fanRank: fanRankFromLevel(level),
          loginStreak: custom.loginStreak,
          predictionStreak: custom.predictionStreak,
          participationStreak: custom.participationStreak,
          streakFreezesRemaining: 1,
          lastLoginDay: today,
          lastPredictionDay: today,
          lastParticipationDay: today,
          passTier: Math.min(8, Math.floor(custom.seasonXp / 500)),
          passPremium: Boolean(custom.passPremium),
          claimedFreeMilestones: custom.claimedFree ?? [],
          claimedPremiumMilestones: custom.claimedPremium ?? [],
          coins: custom.coins,
          equippedTitle: custom.equippedTitle,
          equippedFrame: undefined,
          inventoryItemIds: custom.inventoryItemIds ?? [],
          predictionAccuracy: custom.predictionAccuracy ?? { correct: 0, total: 0 },
        },
      },
      { upsert: true }
    );
  }
  console.log('Upserted UserArenaEngagement for seed users.');
  return emailToId;
}

async function seedArenaMissions(seasonId: Types.ObjectId, emailToId: Map<string, Types.ObjectId>): Promise<void> {
  const far = new Date('2099-12-31T23:59:59.000Z');
  const missionUsers = ['admin@pulseplay.local', 'fan@pulseplay.local', 'nova@pulseplay.local'];
  for (const email of missionUsers) {
    const userId = emailToId.get(email.toLowerCase());
    if (!userId) continue;
    await UserMission.findOneAndUpdate(
      { userId, seasonId, key: 'seed_mission_checkin' },
      {
        $set: {
          userId,
          seasonId,
          key: 'seed_mission_checkin',
          title: '[Seed] Arena check-in',
          description: 'Static seed mission for UI demos.',
          cadence: 'daily',
          target: 1,
          progress: email === 'fan@pulseplay.local' ? 0 : 1,
          xpReward: 20,
          coinReward: 8,
          completed: email !== 'fan@pulseplay.local',
          expiresAt: far,
        },
      },
      { upsert: true }
    );
    await UserMission.findOneAndUpdate(
      { userId, seasonId, key: 'seed_mission_weekly' },
      {
        $set: {
          userId,
          seasonId,
          key: 'seed_mission_weekly',
          title: '[Seed] Weekly grind',
          description: 'Complete 3 predictions (demo progress).',
          cadence: 'weekly',
          target: 3,
          progress: email === 'nova@pulseplay.local' ? 3 : email === 'admin@pulseplay.local' ? 2 : 0,
          xpReward: 60,
          coinReward: 20,
          completed: email === 'nova@pulseplay.local',
          expiresAt: far,
        },
      },
      { upsert: true }
    );
  }
  console.log('Upserted seed UserMission rows.');
}

async function seedArenaAchievementUnlocks(seasonId: Types.ObjectId, emailToId: Map<string, Types.ObjectId>): Promise<void> {
  const rows: { email: string; ids: string[] }[] = [
    { email: 'admin@pulseplay.local', ids: ['streak_7', 'pass_5', 'comeback_king'] },
    {
      email: 'nova@pulseplay.local',
      ids: ['predict_10', 'team_loyalist', 'streak_7', 'pass_5', 'tournament_prophet'],
    },
    { email: 'fan@pulseplay.local', ids: ['comeback_king'] },
  ];
  for (const row of rows) {
    const userId = emailToId.get(row.email.toLowerCase());
    if (!userId) continue;
    for (const achievementId of row.ids) {
      const def = achievementDef(achievementId);
      if (!def) continue;
      await UserAchievementUnlock.findOneAndUpdate(
        { userId, seasonId, achievementId },
        {
          $setOnInsert: {
            userId,
            seasonId,
            achievementId,
            rarity: def.rarity,
            hidden: Boolean(def.hidden),
          },
        },
        { upsert: true }
      );
    }
  }
  console.log('Upserted UserAchievementUnlock seed rows.');
}

async function seedTournamentPredictions(seasonId: Types.ObjectId, emailToId: Map<string, Types.ObjectId>): Promise<void> {
  await TournamentPrediction.deleteMany({ matchId: SEED_SYNTHETIC_MATCH_ID });

  type P = {
    category: 'match_result' | 'tournament_long' | 'playoff' | 'player_prop' | 'team_loyalty';
    subjectType: 'match' | 'team' | 'player' | 'tournament';
    subjectId: string;
    pick: string;
    confidence: number;
    status: 'open' | 'locked' | 'resolved';
    correct?: boolean;
  };

  const novaId = emailToId.get('nova@pulseplay.local');
  if (novaId) {
    const resolvedCorrect: P[] = Array.from({ length: 12 }, (_, i) => ({
      category: 'match_result' as const,
      subjectType: 'match' as const,
      subjectId: `seed-subj-${i}`,
      pick: i % 2 === 0 ? 'Home' : 'Away',
      confidence: 3 + (i % 3),
      status: 'resolved' as const,
      correct: i !== 7,
    }));
    for (const p of resolvedCorrect) {
      await TournamentPrediction.create({
        userId: novaId,
        seasonId,
        category: p.category,
        matchId: SEED_SYNTHETIC_MATCH_ID,
        subjectType: p.subjectType,
        subjectId: p.subjectId,
        pick: p.pick,
        confidence: p.confidence,
        status: p.status,
        correct: p.correct,
        xpAwarded: p.correct ? 20 : 0,
      });
    }
    for (let i = 0; i < 5; i++) {
      await TournamentPrediction.create({
        userId: novaId,
        seasonId,
        category: 'team_loyalty',
        matchId: SEED_SYNTHETIC_MATCH_ID,
        subjectType: 'team',
        subjectId: `loyal-${i}`,
        pick: 'Back the core XI',
        confidence: 3,
        status: 'open',
      });
    }
    for (let i = 0; i < 3; i++) {
      await TournamentPrediction.create({
        userId: novaId,
        seasonId,
        category: 'tournament_long',
        matchId: SEED_SYNTHETIC_MATCH_ID,
        subjectType: 'tournament',
        subjectId: `nova-long-${i}`,
        pick: 'Top-four lock',
        confidence: 5,
        status: 'resolved',
        correct: true,
        xpAwarded: 40,
      });
    }
  }

  const adminId = emailToId.get('admin@pulseplay.local');
  if (adminId) {
    for (let i = 0; i < 3; i++) {
      await TournamentPrediction.create({
        userId: adminId,
        seasonId,
        category: 'tournament_long',
        matchId: SEED_SYNTHETIC_MATCH_ID,
        subjectType: 'tournament',
        subjectId: `seed-ipl-outcome-${i}`,
        pick: 'Top 4: MI, CSK, RCB, KKR',
        confidence: 4,
        status: 'resolved',
        correct: true,
        xpAwarded: 30,
      });
    }
    await TournamentPrediction.create({
      userId: adminId,
      seasonId,
      category: 'team_loyalty',
      matchId: SEED_SYNTHETIC_MATCH_ID,
      subjectType: 'team',
      subjectId: 'IND',
      pick: 'Win the toss',
      confidence: 2,
      status: 'open',
    });
  }

  const fanId = emailToId.get('fan@pulseplay.local');
  if (fanId) {
    await TournamentPrediction.create({
      userId: fanId,
      seasonId,
      category: 'player_prop',
      matchId: SEED_SYNTHETIC_MATCH_ID,
      subjectType: 'player',
      subjectId: 'seed-player-1',
      pick: 'Fifty in match',
      confidence: 3,
      status: 'open',
    });
  }

  console.log('Seeded TournamentPrediction rows on synthetic match id.');
}

async function seedDemoPolls(emailToId: Map<string, Types.ObjectId>): Promise<void> {
  await Poll.deleteMany({ matchId: SEED_SYNTHETIC_MATCH_ID });
  const adminId = emailToId.get('admin@pulseplay.local');
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const poll1 = await Poll.create({
    question: '[Seed] Who wins the demo fixture?',
    options: ['Team A', 'Team B', 'Too close to call'],
    matchId: SEED_SYNTHETIC_MATCH_ID,
    expiresAt: expires,
    status: 'open',
    createdBy: adminId,
    votes: [],
  });
  const voters = ['nova@pulseplay.local', 'eli@pulseplay.local', 'mei@pulseplay.local', 'fan@pulseplay.local'];
  const voteOpts = ['Team A', 'Team B', 'Team A', 'Too close to call'];
  for (let i = 0; i < voters.length; i++) {
    const uid = emailToId.get(voters[i].toLowerCase());
    if (!uid) continue;
    poll1.votes.push({ userId: uid, option: voteOpts[i] ?? 'Team A' });
  }
  await poll1.save();

  await Poll.create({
    question: '[Seed] Powerplay runs (closed demo)',
    options: ['Under 45', '45-55', 'Over 55'],
    matchId: SEED_SYNTHETIC_MATCH_ID,
    expiresAt: new Date(Date.now() - 86400000),
    correctAnswer: '45-55',
    status: 'closed',
    createdBy: adminId,
    votes: [],
  });

  console.log('Seeded Poll rows for synthetic match.');
}

async function seedDemoChat(emailToId: Map<string, Types.ObjectId>): Promise<void> {
  await ChatMessage.deleteMany({ matchId: SEED_SYNTHETIC_MATCH_ID });
  const novaId = emailToId.get('nova@pulseplay.local');
  const adminId = emailToId.get('admin@pulseplay.local');
  const fanId = emailToId.get('fan@pulseplay.local');
  const room = 'match';
  const lines: { userId: Types.ObjectId; userName: string; text: string }[] = [];
  if (novaId) lines.push({ userId: novaId, userName: 'Nova Patel', text: '[Seed] What a start — Arena dashboard looking sharp.' });
  if (adminId) lines.push({ userId: adminId, userName: 'Pulse Admin', text: '[Seed] Remember: synthetic match only — no CricAPI.' });
  if (fanId) lines.push({ userId: fanId, userName: 'Super Fan', text: '[Seed] Locked my prediction. Fingers crossed!' });
  for (const l of lines) {
    await ChatMessage.create({
      matchId: SEED_SYNTHETIC_MATCH_ID,
      room,
      userId: l.userId,
      userName: l.userName,
      text: l.text,
      reactions: [{ emoji: '🔥', userIds: fanId ? [fanId] : [] }],
    });
  }
  console.log('Seeded ChatMessage rows for synthetic match.');
}

async function seedDemoChatReport(emailToId: Map<string, Types.ObjectId>): Promise<void> {
  const exists = await ChatReport.exists({ matchId: SEED_SYNTHETIC_MATCH_ID, reason: '[Seed] demo report' });
  if (exists) return;
  const msg = await ChatMessage.findOne({ matchId: SEED_SYNTHETIC_MATCH_ID }).sort({ createdAt: -1 }).select('_id').lean();
  const reporterId = emailToId.get('fan@pulseplay.local');
  if (!msg?._id || !reporterId) return;
  await ChatReport.create({
    reporterId,
    messageId: msg._id,
    matchId: SEED_SYNTHETIC_MATCH_ID,
    room: 'match',
    reason: '[Seed] demo report',
  });
  console.log('Seeded ChatReport (demo).');
}

async function seedArenaStyleNotifications(emailToId: Map<string, Types.ObjectId>): Promise<void> {
  const marker = 'Arena seed: streak reminder';
  if (await Notification.exists({ title: marker })) return;
  const nova = emailToId.get('nova@pulseplay.local');
  const admin = emailToId.get('admin@pulseplay.local');
  if (nova) {
    await Notification.create({
      userId: nova,
      title: marker,
      body: 'You are on a hot prediction streak — claim your pass milestone.',
      type: 'arena',
      read: false,
      meta: { kind: 'arena_streak' },
    });
  }
  if (admin) {
    await Notification.create({
      userId: admin,
      title: 'Arena seed: XP milestone',
      body: 'Season XP crossed a new band — check the Arena hub.',
      type: 'arena',
      read: true,
      meta: { kind: 'arena_xp' },
    });
  }
  console.log('Seeded arena-style notifications (if absent).');
}

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pulseplay';
  await mongoose.connect(uri);

  for (const row of SEED_USERS) {
    await upsertSeedUser(row);
  }

  await wireDemoFollows();
  await seedDemoNotifications();

  const seasonId = await seedArenaSeason();
  const emailToId = await seedArenaEngagements(seasonId);
  await seedArenaMissions(seasonId, emailToId);
  await seedArenaAchievementUnlocks(seasonId, emailToId);
  await seedTournamentPredictions(seasonId, emailToId);
  await seedDemoPolls(emailToId);
  await seedDemoChat(emailToId);
  await seedDemoChatReport(emailToId);
  await seedArenaStyleNotifications(emailToId);

  console.log('');
  console.log('Credentials: admin → Admin12345! · fan → Fan12345! · others → Demo12345!');
  console.log(
    'Seeded: users, leaderboard, follows, notifications, arena season/engagement/missions/achievements/predictions, polls, chat, chat report. Skipped: CricAPI caches, live snapshots, Gemini payloads.'
  );

  await mongoose.disconnect();
  console.log('Seed complete');
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
