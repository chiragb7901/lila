import { useEffect, useState } from 'react';
import type { LeaderboardEntry } from '../types';
import { Leaderboard } from './Leaderboard';
import { nakamaClient } from '../nakama';
import './ResultScreen.css';

interface ResultScreenProps {
  result: 'win' | 'loss' | 'draw';
  playerMark: number;
  pointsEarned: number;
  onPlayAgain: () => void;
}

export function ResultScreen({ result, playerMark, pointsEarned, onPlayAgain }: ResultScreenProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const data = await nakamaClient.getLeaderboard();
        setLeaderboard(data.leaderboard || []);
      } catch (error) {
        console.error('Failed to fetch leaderboard:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  const getResultText = () => {
    if (result === 'win') return 'WINNER!';
    if (result === 'draw') return 'DRAW';
    return 'YOU LOST';
  };

  const getResultClass = () => {
    if (result === 'win') return 'result-win';
    if (result === 'draw') return 'result-draw';
    return 'result-loss';
  };

  const getPointsText = () => {
    if (result === 'win') return `+${pointsEarned} pts`;
    if (result === 'draw') return `+${pointsEarned} pts`;
    return `${pointsEarned} pts`;
  };

  const markClass = playerMark === 1 ? 'mark-x' : 'mark-o';

  return (
    <div className="result-screen">
      <div className="result-container">
        <div className={`result-card ${getResultClass()}`}>
          <div className={`result-mark ${markClass}`}>
            {playerMark === 1 ? 'X' : 'O'}
          </div>
          <h1 className="result-title">{getResultText()}</h1>
          <div className="result-points">{getPointsText()}</div>
        </div>

        {loading ? (
          <div className="loading-leaderboard">Loading leaderboard...</div>
        ) : leaderboard.length > 0 ? (
          <Leaderboard
            entries={leaderboard}
            currentUserId={nakamaClient.getUserId()}
          />
        ) : null}

        <button className="play-again-button" onClick={onPlayAgain}>
          Play Again
        </button>
      </div>
    </div>
  );
}
