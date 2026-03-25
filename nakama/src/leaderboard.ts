import {
  MatchState,
  PlayerStats,
  LEADERBOARD_ID,
  STATS_COLLECTION,
  STATS_KEY,
} from "./types";

export function updateLeaderboardAndStats(
  nk: nkruntime.Nakama,
  logger: nkruntime.Logger,
  state: MatchState,
  winnerId: string,
  loserId: string
): void {
  const pointsForWin = state.timedMode ? 250 : 200;
  const pointsForLoss = 50;

  try {
    nk.leaderboardRecordWrite(LEADERBOARD_ID, winnerId, undefined, pointsForWin, 0, {});
    updatePlayerStats(nk, logger, winnerId, "win");
    logger.info("Winner %s awarded %d points", winnerId, pointsForWin);
  } catch (error) {
    logger.error("Failed to update winner leaderboard: %v", error);
  }

  try {
    nk.leaderboardRecordWrite(LEADERBOARD_ID, loserId, undefined, pointsForLoss, 0, {});
    updatePlayerStats(nk, logger, loserId, "loss");
    logger.info("Loser %s awarded %d points", loserId, pointsForLoss);
  } catch (error) {
    logger.error("Failed to update loser leaderboard: %v", error);
  }
}

export function updateLeaderboardAndStatsForDraw(
  nk: nkruntime.Nakama,
  logger: nkruntime.Logger,
  state: MatchState
): void {
  const pointsForDraw = 100;

  for (const [userId] of state.players.entries()) {
    try {
      nk.leaderboardRecordWrite(LEADERBOARD_ID, userId, undefined, pointsForDraw, 0, {});
      updatePlayerStats(nk, logger, userId, "draw");
      logger.info("Player %s awarded %d points for draw", userId, pointsForDraw);
    } catch (error) {
      logger.error("Failed to update player leaderboard for draw: %v", error);
    }
  }
}

function updatePlayerStats(
  nk: nkruntime.Nakama,
  logger: nkruntime.Logger,
  userId: string,
  result: "win" | "loss" | "draw"
): void {
  try {
    const records = nk.storageRead([
      { collection: STATS_COLLECTION, key: STATS_KEY, userId },
    ]);

    let stats: PlayerStats;
    if (records.length > 0 && records[0].value) {
      stats = records[0].value as PlayerStats;
    } else {
      stats = { wins: 0, losses: 0, draws: 0, streak: 0, maxStreak: 0 };
    }

    if (result === "win") {
      stats.wins++;
      stats.streak++;
      if (stats.streak > stats.maxStreak) {
        stats.maxStreak = stats.streak;
      }
    } else if (result === "loss") {
      stats.losses++;
      stats.streak = 0;
    } else {
      stats.draws++;
      stats.streak = 0;
    }

    nk.storageWrite([
      {
        collection: STATS_COLLECTION,
        key: STATS_KEY,
        userId,
        value: stats,
        permissionRead: 1,
        permissionWrite: 0,
      },
    ]);

    logger.info("Stats updated for player %s: %v", userId, stats);
  } catch (error) {
    logger.error("Failed to update player stats: %v", error);
  }
}
