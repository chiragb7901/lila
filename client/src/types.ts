export interface GameState {
  board: number[];
  currentTurn: string;
  phase: "waiting" | "playing" | "done";
  winner: string | null;
  winningLine: number[] | null;
  players: Record<string, { mark: number; displayName: string }>;
  deadline: number | null;
  timedMode: boolean;
  moveCount: number;
}

export interface PlayerStats {
  wins: number;
  losses: number;
  draws: number;
  streak: number;
  maxStreak: number;
  score: number;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  score: number;
  wins: number;
  losses: number;
  draws: number;
  maxStreak: number;
}
