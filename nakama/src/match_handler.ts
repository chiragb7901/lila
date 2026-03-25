import {
  MatchState,
  MatchLabel,
  GameMode,
  OP_MOVE,
  TURN_TIMEOUT_SECONDS,
} from "./types";
import {
  broadcastState,
  broadcastGameOver,
  broadcastOpponentLeft,
  handleMove,
} from "./game_logic";
import { updateLeaderboardAndStats } from "./leaderboard";

export const matchInit: nkruntime.MatchInitFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  params: { [key: string]: string }
): { state: MatchState; tickRate: number; label: string } {
  const mode: GameMode = (params.mode as GameMode) || "classic";
  const timedMode = mode === "timed";

  const state: MatchState = {
    board: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    players: new Map(),
    currentTurn: null,
    phase: "waiting",
    winner: null,
    winningLine: null,
    deadline: null,
    timedMode,
    turnTimeout: TURN_TIMEOUT_SECONDS,
    moveCount: 0,
    createdAt: Math.floor(Date.now() / 1000),
    mode,
  };

  const label: MatchLabel = { mode, open: true };
  logger.info("Match initialized in mode: %s", mode);

  return {
    state,
    tickRate: 1,
    label: JSON.stringify(label),
  };
};

export const matchJoinAttempt: nkruntime.MatchJoinAttemptFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  presence: nkruntime.Presence,
  metadata: { [key: string]: any }
): { state: MatchState; accept: boolean; rejectMessage?: string } | null {
  if (state.players.size >= 2) {
    logger.warn("Match is full, rejecting player: %s", presence.userId);
    return { state, accept: false, rejectMessage: "Match is full" };
  }

  if (state.phase === "playing" || state.phase === "done") {
    logger.warn("Match already in progress, rejecting player: %s", presence.userId);
    return { state, accept: false, rejectMessage: "Match is already in progress" };
  }

  if (state.players.has(presence.userId)) {
    logger.warn("Player already in match: %s", presence.userId);
    return { state, accept: false, rejectMessage: "You are already in this match" };
  }

  logger.info("Player join accepted: %s", presence.userId);
  return { state, accept: true };
};

export const matchJoin: nkruntime.MatchJoinFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  presences: nkruntime.Presence[]
): { state: MatchState } | null {
  for (const presence of presences) {
    logger.info("Player joined: %s (%s)", presence.userId, presence.username);

    const mark = state.players.size === 0 ? 1 : 2;
    state.players.set(presence.userId, {
      mark: mark as 1 | 2,
      displayName: presence.username,
    });

    if (state.players.size === 2) {
      state.phase = "playing";

      for (const [userId, playerInfo] of state.players.entries()) {
        if (playerInfo.mark === 1) {
          state.currentTurn = userId;
          logger.info("Game starting, X player (%s) goes first", userId);
          break;
        }
      }

      if (state.timedMode) {
        state.deadline = Math.floor(Date.now() / 1000) + state.turnTimeout;
      }

      const label: MatchLabel = { mode: state.mode, open: false };
      dispatcher.matchLabelUpdate(JSON.stringify(label));
      logger.info("Match is now full and playing");
    }
  }

  broadcastState(dispatcher, state, logger);
  return { state };
};

export const matchLeave: nkruntime.MatchLeaveFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  presences: nkruntime.Presence[]
): { state: MatchState } | null {
  for (const presence of presences) {
    logger.info("Player leaving: %s", presence.userId);

    if (state.phase === "playing") {
      const leavingPlayer = state.players.get(presence.userId);
      if (leavingPlayer) {
        for (const [userId] of state.players.entries()) {
          if (userId !== presence.userId) {
            state.winner = userId;
            state.phase = "done";
            logger.info("Player %s forfeited, player %s wins", presence.userId, userId);

            updateLeaderboardAndStats(nk, logger, state, userId, presence.userId);
            broadcastOpponentLeft(dispatcher, state, logger);
            broadcastState(dispatcher, state, logger);
            break;
          }
        }
      }
    } else if (state.phase === "waiting") {
      state.players.delete(presence.userId);
      logger.info("Player left during waiting phase, removed from match");
    }
  }

  return { state };
};

export const matchLoop: nkruntime.MatchLoopFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  messages: nkruntime.MatchMessage[]
): { state: MatchState } | null {
  for (const message of messages) {
    if (message.opCode === OP_MOVE) {
      state = handleMove(ctx, logger, nk, dispatcher, state, message);
    }
  }

  if (state.timedMode && state.phase === "playing" && state.deadline !== null) {
    const now = Math.floor(Date.now() / 1000);
    if (now >= state.deadline && state.currentTurn !== null) {
      logger.info("Turn timeout! Player %s forfeits", state.currentTurn);

      const forfeitPlayer = state.currentTurn;
      for (const [userId] of state.players.entries()) {
        if (userId !== forfeitPlayer) {
          state.winner = userId;
          state.phase = "done";
          logger.info("Player %s wins by timeout", userId);

          updateLeaderboardAndStats(nk, logger, state, userId, forfeitPlayer);
          broadcastState(dispatcher, state, logger);
          broadcastGameOver(dispatcher, state, logger);
          break;
        }
      }
    }
  }

  return { state };
};

export const matchSignal: nkruntime.MatchSignalFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  data: string
): { state: MatchState } | null {
  if (data === "terminate") {
    logger.info("Terminating match via signal");
    return null;
  }
  return { state };
};

export const matchTerminate: nkruntime.MatchTerminateFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  graceSeconds: number
): { state: MatchState } | null {
  logger.info("Match terminating, grace period: %d seconds", graceSeconds);
  return { state };
};
