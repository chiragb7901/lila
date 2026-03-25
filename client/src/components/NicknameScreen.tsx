import { useState } from 'react';
import type { FormEvent } from 'react';
import './NicknameScreen.css';

interface NicknameScreenProps {
  onSubmit: (nickname: string) => Promise<void>;
}

export function NicknameScreen({ onSubmit }: NicknameScreenProps) {
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!nickname.trim()) {
      setError('Please enter a nickname');
      return;
    }

    if (nickname.trim().length < 2) {
      setError('Nickname must be at least 2 characters');
      return;
    }

    if (nickname.trim().length > 20) {
      setError('Nickname must be less than 20 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onSubmit(nickname.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect');
      setLoading(false);
    }
  };

  return (
    <div className="nickname-screen">
      <div className="nickname-card">
        <h1 className="nickname-title">Who are you?</h1>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            className="nickname-input"
            placeholder="Enter your nickname"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            disabled={loading}
            maxLength={20}
            autoFocus
          />
          {error && <div className="error-message">{error}</div>}
          <button
            type="submit"
            className="continue-button"
            disabled={loading}
          >
            {loading ? 'Connecting...' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}
