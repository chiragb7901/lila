import { useEffect, useState } from 'react';
import './MatchmakingScreen.css';

interface MatchmakingScreenProps {
  onCancel: () => void;
}

export function MatchmakingScreen({ onCancel }: MatchmakingScreenProps) {
  const [elapsed, setElapsed] = useState(0);
  const [dots, setDots] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);

    const dotsTimer = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '' : prev + '.'));
    }, 500);

    return () => {
      clearInterval(timer);
      clearInterval(dotsTimer);
    };
  }, []);

  return (
    <div className="matchmaking-screen">
      <div className="matchmaking-card">
        <div className="spinner">
          <div className="spinner-ring"></div>
          <div className="spinner-ring"></div>
          <div className="spinner-ring"></div>
        </div>
        <h2 className="matchmaking-title">
          Finding a random player{dots}
        </h2>
        <p className="matchmaking-subtitle">
          It usually takes {elapsed < 5 ? 'a few' : elapsed} seconds
        </p>
        <button className="cancel-button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
