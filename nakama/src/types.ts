export const LEADERBOARD_ID = "global_wins";
export const STATS_COLLECTION = "stats";
export const STATS_KEY = "record";
export const TURN_TIMEOUT_SECONDS = 30;

export const OP_MOVE = 1;
export const OP_STATE_UPDATE = 2;
export const OP_GAME_OVER = 3;
export const OP_OPPONENT_LEFT = 4;

export type GamePhase = "waiting" | "playing" | "done";
export type GameMode = "classic" | "timed";
export type CellValue = 0 | 1 | 2;

export interface PlayerInfo {
  mark: 1 | 2;
  displayName: string;
}

export interface MatchState {
  board: CellValue[];
  players: Map<string, PlayerInfo>;
  currentTurn: string | null;
  phase: GamePhase;
  winner: string | null | "draw";
  winningLine: number[] | null;
  deadline: number | null;
  timedMode: boolean;
  turnTimeout: number;
  moveCount: number;
  createdAt: number;
  mode: GameMode;
}

export interface MatchLabel {
  mode: GameMode;
  open: boolean;
}

export interface PlayerStats {
  wins: number;
  losses: number;
  draws: number;
  streak: number;
  maxStreak: number;
}

export interface MovePayload {
  position: number;
}

export interface FindMatchPayload {
  mode: GameMode;
}

export interface GetStatsPayload {
  userId?: string;
}

export const WINNING_LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
