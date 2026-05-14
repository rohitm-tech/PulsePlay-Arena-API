import { Response, Router } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { asyncHandler } from '../../utils/asyncHandler';
import { authMiddleware, AuthRequest } from '../../middleware/auth.middleware';
import { ensureDefaultSeason } from '../../services/arenaSeason.service';
import { ensureMissionsForUser } from '../../services/arenaMission.service';
import { getEngagementSummary, getOrCreateEngagement, recordArenaHeartbeat } from '../../services/arenaEngagement.service';
import { UserMission } from './userMission.model';
import { UserAchievementUnlock } from './userAchievementUnlock.model';
import { ARENA_ACHIEVEMENTS } from '../../services/arenaAchievementCatalog.service';
import { submitTournamentPrediction } from '../../services/tournamentPredictionArena.service';
import { TournamentPrediction } from './tournamentPrediction.model';
import { claimPassMilestone } from '../../services/arenaPass.service';
import { buildPersonalizationPack } from '../../services/personalizationArena.service';
import { predictionAnalyticsForUser } from '../../services/predictionAnalytics.service';
import { UserArenaEngagement } from './userArenaEngagement.model';
import { User } from '../users/user.model';
const router = Router();

router.get(
  '/summary',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const season = await ensureDefaultSeason();
    const seasonId = season._id;
    const userId = req.auth!.sub;
    await ensureMissionsForUser(userId, seasonId);
    const { engagement, progression } = await getEngagementSummary(userId, seasonId);
    const missions = await UserMission.find({
      userId,
      seasonId,
      expiresAt: { $gt: new Date() },
    })
      .sort({ cadence: 1, expiresAt: 1 })
      .lean();
    const unlocks = await UserAchievementUnlock.find({ userId, seasonId }).lean();
    const achievements = ARENA_ACHIEVEMENTS.map((a) => ({
      ...a,
      unlocked: unlocks.some((u) => u.achievementId === a.id),
      unlockedAt: (unlocks.find((u) => u.achievementId === a.id) as { createdAt?: Date })?.createdAt,
    }));
    const maxMilestone = Math.min(12, Math.floor(engagement.seasonXp / 400) + 1);
    const user = await User.findById(userId).lean();
    res.json({
      success: true,
      data: {
        season: { id: seasonId.toString(), name: season.name, endsAt: season.endsAt },
        engagement,
        progression,
        missions,
        achievements,
        pass: {
          maxMilestone,
          premium: engagement.passPremium,
          claimedFree: engagement.claimedFreeMilestones,
          claimedPremium: engagement.claimedPremiumMilestones,
        },
        profile: {
          favoriteTeam: user?.favoriteTeam,
          lifetimeXp: user?.xpPoints,
          correctPredictions: user?.correctPredictions,
        },
      },
    });
  })
);

router.post(
  '/heartbeat',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const season = await ensureDefaultSeason();
    const useFreeze = Boolean((req.body as { useFreeze?: boolean })?.useFreeze);
    const summary = await recordArenaHeartbeat(req.auth!.sub, season._id, useFreeze);
    res.json({ success: true, data: summary });
  })
);

const predictionBody = z.object({
  category: z.enum(['match_result', 'tournament_long', 'playoff', 'player_prop', 'team_loyalty']),
  matchId: z.string().optional(),
  subjectType: z.enum(['match', 'team', 'player', 'tournament']),
  subjectId: z.string().min(1),
  pick: z.string().min(1),
  confidence: z.number().min(1).max(5).optional(),
});

router.post(
  '/predictions',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const season = await ensureDefaultSeason();
    const body = predictionBody.parse(req.body);
    const pred = await submitTournamentPrediction(req.auth!.sub, season._id, {
      ...body,
      confidence: body.confidence ?? 3,
    });
    res.status(201).json({ success: true, data: pred });
  })
);

router.get(
  '/predictions',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const season = await ensureDefaultSeason();
    const uid = new Types.ObjectId(req.auth!.sub);
    const rows = await TournamentPrediction.find({ userId: uid, seasonId: season._id })
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();
    res.json({ success: true, data: rows });
  })
);

router.get(
  '/predictions/analytics',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const season = await ensureDefaultSeason();
    const analytics = await predictionAnalyticsForUser(req.auth!.sub, season._id);
    res.json({ success: true, data: analytics });
  })
);

router.post(
  '/pass/claim',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const season = await ensureDefaultSeason();
    const body = z
      .object({
        milestoneIndex: z.number().int().min(0).max(20),
        track: z.enum(['free', 'premium']),
      })
      .parse(req.body);
    const out = await claimPassMilestone(req.auth!.sub, season._id, body.milestoneIndex, body.track);
    res.json({ success: true, data: out });
  })
);

router.post(
  '/pass/premium',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const season = await ensureDefaultSeason();
    const e = await getOrCreateEngagement(req.auth!.sub, season._id);
    e.passPremium = true;
    await e.save();
    res.json({ success: true, data: e });
  })
);

router.get(
  '/personalization',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const season = await ensureDefaultSeason();
    const pack = await buildPersonalizationPack(req.auth!.sub, season._id);
    res.json({ success: true, data: pack });
  })
);

router.get(
  '/leaderboard/:kind',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    void req;
    const season = await ensureDefaultSeason();
    const kind = req.params.kind;
    let q = UserArenaEngagement.find({ seasonId: season._id });
    if (kind === 'streak') q = q.sort({ loginStreak: -1, seasonXp: -1 });
    else if (kind === 'predictions') q = q.sort({ 'predictionAccuracy.correct': -1, seasonXp: -1 });
    else q = q.sort({ seasonXp: -1 });
    const rows = await q.limit(50).populate('userId', 'name avatar favoriteTeam xpPoints').lean();
    res.json({ success: true, data: rows, kind });
  })
);

export default router;
