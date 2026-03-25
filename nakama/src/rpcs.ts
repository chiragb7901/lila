import {
  MatchLabel,
  PlayerStats,
  FindMatchPayload,
  GetStatsPayload,
  LEADERBOARD_ID,
  STATS_COLLECTION,
  STATS_KEY,
} from "./types";

export const rpcFindMatch: nkruntime.RpcFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  let request: FindMatchPayload;
  try {
    request = JSON.parse(payload);
  } catch (error) {
    logger.error("Failed to parse find match payload: %v", error);
    throw new Error("Invalid payload");
  }

  const mode = request.mode || "classic";
  logger.info("Finding match for mode: %s", mode);

  try {
    const matches = nk.matchList(10, true, "", 1, 1, "");

    for (const match of matches) {
      if (match.label) {
        try {
          const label: MatchLabel = JSON.parse(match.label);
          if (label.mode === mode && label.open) {
            logger.info("Found existing open match: %s", match.matchId);
            return JSON.stringify({ matchId: match.matchId });
          }
        } catch (error) {
          logger.warn("Failed to parse match label: %v", error);
        }
      }
    }

    logger.info("No open match found, creating new match");
    const matchId = nk.matchCreate("tictactoe", { mode });
    logger.info("Created new match: %s", matchId);

    return JSON.stringify({ matchId });
  } catch (error) {
    logger.error("Error in find match: %v", error);
    throw new Error("Failed to find or create match");
  }
};

export const rpcGetLeaderboard: nkruntime.RpcFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  try {
    const records = nk.leaderboardRecordsList(LEADERBOARD_ID, undefined, 20);

    const leaderboard =
      records.records?.map((record) => {
        let stats: PlayerStats = {
          wins: 0,
          losses: 0,
          draws: 0,
          streak: 0,
          maxStreak: 0,
        };

        try {
          const statsRecords = nk.storageRead([
            { collection: STATS_COLLECTION, key: STATS_KEY, userId: record.ownerId },
          ]);
          if (statsRecords.length > 0 && statsRecords[0].value) {
            stats = statsRecords[0].value as PlayerStats;
          }
        } catch (error) {
          logger.warn("Failed to read stats for user %s: %v", record.ownerId, error);
        }

        return {
          rank: record.rank,
          userId: record.ownerId,
          username: record.username || "Unknown",
          score: record.score,
          wins: stats.wins,
          losses: stats.losses,
          draws: stats.draws,
          streak: stats.streak,
          maxStreak: stats.maxStreak,
        };
      }) || [];

    return JSON.stringify({ leaderboard });
  } catch (error) {
    logger.error("Error getting leaderboard: %v", error);
    throw new Error("Failed to get leaderboard");
  }
};

export const rpcGetStats: nkruntime.RpcFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  let request: GetStatsPayload = {};

  if (payload) {
    try {
      request = JSON.parse(payload);
    } catch (error) {
      logger.warn("Failed to parse get stats payload: %v", error);
    }
  }

  const userId = request.userId || ctx.userId || "";

  try {
    let stats: PlayerStats = {
      wins: 0,
      losses: 0,
      draws: 0,
      streak: 0,
      maxStreak: 0,
    };

    const statsRecords = nk.storageRead([
      { collection: STATS_COLLECTION, key: STATS_KEY, userId },
    ]);
    if (statsRecords.length > 0 && statsRecords[0].value) {
      stats = statsRecords[0].value as PlayerStats;
    }

    let score = 0;
    try {
      const leaderboardRecords = nk.leaderboardRecordsList(LEADERBOARD_ID, [userId], 1);
      if (leaderboardRecords.records && leaderboardRecords.records.length > 0) {
        score = leaderboardRecords.records[0].score;
      }
    } catch (error) {
      logger.warn("Failed to get leaderboard score for user %s: %v", userId, error);
    }

    return JSON.stringify({
      userId,
      wins: stats.wins,
      losses: stats.losses,
      draws: stats.draws,
      streak: stats.streak,
      maxStreak: stats.maxStreak,
      score,
    });
  } catch (error) {
    logger.error("Error getting stats: %v", error);
    throw new Error("Failed to get stats");
  }
};
