import type { LeaderboardEntry } from '../types';
import './Leaderboard.css';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  currentUserId: string;
}

export function Leaderboard({ entries, currentUserId }: LeaderboardProps) {
  return (
    <div className="leaderboard">
      <h3 className="leaderboard-title">Top Players</h3>
      <div className="leaderboard-list">
        {entries.map((entry, index) => (
          <div
            key={entry.userId}
            className={`leaderboard-row ${entry.userId === currentUserId ? 'current-player' : ''}`}
          >
            <div className="lb-rank">#{index + 1}</div>
            <div className="lb-player-info">
              <div className="lb-player-name">{entry.username}</div>
              <div className="lb-player-stats">
                {entry.wins}W / {entry.losses}L / {entry.draws}D
                {entry.maxStreak > 0 && <span className="streak"> | {entry.maxStreak} streak</span>}
              </div>
            </div>
            <div className="lb-score">{entry.score}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
