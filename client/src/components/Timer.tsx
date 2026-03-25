import { useEffect, useState } from 'react';
import './Timer.css';

interface TimerProps {
  deadline: number | null;
}

export function Timer({ deadline }: TimerProps) {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    if (!deadline) return;

    const updateTimer = () => {
      const remaining = Math.max(0, Math.floor(deadline - Date.now() / 1000));
      setTimeLeft(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 100);

    return () => clearInterval(interval);
  }, [deadline]);

  if (!deadline) return null;

  const isWarning = timeLeft <= 10;
  const progress = Math.min(100, (timeLeft / 30) * 100);

  return (
    <div className={`timer ${isWarning ? 'timer-warning' : ''}`}>
      <div className="timer-circle">
        <svg viewBox="0 0 100 100">
          <circle
            className="timer-bg"
            cx="50"
            cy="50"
            r="45"
          />
          <circle
            className="timer-progress"
            cx="50"
            cy="50"
            r="45"
            style={{
              strokeDasharray: `${progress * 2.827} 283`,
            }}
          />
        </svg>
        <div className="timer-value">{timeLeft}s</div>
      </div>
    </div>
  );
}
