import { LEADERBOARD_ID } from "./types";
import {
  matchInit,
  matchJoinAttempt,
  matchJoin,
  matchLeave,
  matchLoop,
  matchSignal,
  matchTerminate,
} from "./match_handler";
import { rpcFindMatch, rpcGetLeaderboard, rpcGetStats } from "./rpcs";

// Declared as function (not const) so it's hoisted as a global in Nakama's runtime
function InitModule(
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  initializer: nkruntime.Initializer
) {
  logger.info("Initializing Tic-Tac-Toe server module");

  try {
    nk.leaderboardCreate(
      LEADERBOARD_ID,
      false,
      nkruntime.SortOrder.DESCENDING,
      nkruntime.Operator.BEST,
      null,
      null,
      true
    );
    logger.info("Leaderboard created: %s", LEADERBOARD_ID);
  } catch (error) {
    logger.warn("Leaderboard already exists or error creating: %v", error);
  }

  initializer.registerRpc("find_match", rpcFindMatch);
  initializer.registerRpc("get_leaderboard", rpcGetLeaderboard);
  initializer.registerRpc("get_stats", rpcGetStats);

  initializer.registerMatch("tictactoe", {
    matchInit,
    matchJoinAttempt,
    matchJoin,
    matchLeave,
    matchLoop,
    matchSignal,
    matchTerminate,
  });

  logger.info("Tic-Tac-Toe server module initialized successfully");
}
