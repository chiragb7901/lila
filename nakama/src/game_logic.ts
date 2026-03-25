import {
  MatchState,
  PlayerInfo,
  MovePayload,
  CellValue,
  WINNING_LINES,
  OP_MOVE,
  OP_STATE_UPDATE,
  OP_GAME_OVER,
  OP_OPPONENT_LEFT,
} from "./types";
import { updateLeaderboardAndStats, updateLeaderboardAndStatsForDraw } from "./leaderboard";

export function checkWin(
  board: CellValue[],
  mark: 1 | 2
): { isWin: boolean; line: number[] | null } {
  for (const line of WINNING_LINES) {
    if (board[line[0]] === mark && board[line[1]] === mark && board[line[2]] === mark) {
      return { isWin: true, line };
    }
  }
  return { isWin: false, line: null };
}

export function getOpponentUserId(state: MatchState, userId: string): string | null {
  for (const [id] of state.players.entries()) {
    if (id !== userId) {
      return id;
    }
  }
  return null;
}

export function broadcastState(
  dispatcher: nkruntime.MatchDispatcher,
  state: MatchState,
  logger: nkruntime.Logger
): void {
  const playersObj: { [key: string]: PlayerInfo } = {};
  for (const [userId, playerInfo] of state.players.entries()) {
    playersObj[userId] = playerInfo;
  }

  const stateData = {
    board: state.board,
    currentTurn: state.currentTurn,
    phase: state.phase,
    winner: state.winner,
    winningLine: state.winningLine,
    players: playersObj,
    deadline: state.deadline,
    timedMode: state.timedMode,
    moveCount: state.moveCount,
  };

  dispatcher.broadcastMessage(OP_STATE_UPDATE, JSON.stringify(stateData), null, null, true);
  logger.debug("State broadcasted to all players");
}

export function broadcastGameOver(
  dispatcher: nkruntime.MatchDispatcher,
  state: MatchState,
  logger: nkruntime.Logger
): void {
  const gameOverData = {
    winner: state.winner,
    winningLine: state.winningLine,
    phase: state.phase,
  };

  dispatcher.broadcastMessage(OP_GAME_OVER, JSON.stringify(gameOverData), null, null, true);
  logger.info("Game over message broadcasted");
}

export function broadcastOpponentLeft(
  dispatcher: nkruntime.MatchDispatcher,
  state: MatchState,
  logger: nkruntime.Logger
): void {
  const data = {
    winner: state.winner,
    reason: "opponent_left",
  };

  dispatcher.broadcastMessage(OP_OPPONENT_LEFT, JSON.stringify(data), null, null, true);
  logger.info("Opponent left message broadcasted");
}

export function handleMove(
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  state: MatchState,
  message: nkruntime.MatchMessage
): MatchState {
  const userId = message.sender.userId;

  if (state.phase !== "playing") {
    logger.warn("Move rejected: game not in playing phase (user: %s)", userId);
    return state;
  }

  if (state.currentTurn !== userId) {
    logger.warn("Move rejected: not player's turn (user: %s)", userId);
    return state;
  }

  let movePayload: MovePayload;
  try {
    movePayload = JSON.parse(nk.binaryToString(message.data));
  } catch (error) {
    logger.error("Failed to parse move data: %v", error);
    return state;
  }

  const position = movePayload.position;

  if (position < 0 || position > 8) {
    logger.warn("Move rejected: invalid position %d (user: %s)", position, userId);
    return state;
  }

  if (state.board[position] !== 0) {
    logger.warn("Move rejected: cell %d already occupied (user: %s)", position, userId);
    return state;
  }

  const playerInfo = state.players.get(userId);
  if (!playerInfo) {
    logger.error("Player not found in match: %s", userId);
    return state;
  }

  state.board[position] = playerInfo.mark as CellValue;
  state.moveCount++;
  logger.info("Move applied: player %s (%d) -> position %d", userId, playerInfo.mark, position);

  const winResult = checkWin(state.board, playerInfo.mark);
  if (winResult.isWin) {
    state.phase = "done";
    state.winner = userId;
    state.winningLine = winResult.line;
    logger.info("Player %s wins! Winning line: %v", userId, winResult.line);

    const loser = getOpponentUserId(state, userId);
    if (loser) {
      updateLeaderboardAndStats(nk, logger, state, userId, loser);
    }

    broadcastState(dispatcher, state, logger);
    broadcastGameOver(dispatcher, state, logger);
    return state;
  }

  if (state.moveCount === 9) {
    state.phase = "done";
    state.winner = "draw";
    logger.info("Game ended in a draw");

    updateLeaderboardAndStatsForDraw(nk, logger, state);

    broadcastState(dispatcher, state, logger);
    broadcastGameOver(dispatcher, state, logger);
    return state;
  }

  state.currentTurn = getOpponentUserId(state, userId);
  logger.info("Turn switched to player: %s", state.currentTurn);

  if (state.timedMode) {
    state.deadline = Math.floor(Date.now() / 1000) + state.turnTimeout;
    logger.info("Deadline reset to: %d", state.deadline);
  }

  broadcastState(dispatcher, state, logger);
  return state;
}
