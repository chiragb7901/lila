import { useState, useEffect, useCallback, useRef } from 'react';
import type { Match, MatchData } from '@heroiclabs/nakama-js';
import { nakamaClient, OP_STATE_UPDATE, OP_OPPONENT_LEFT } from './nakama';
import type { GameState } from './types';
import { NicknameScreen } from './components/NicknameScreen';
import { MatchmakingScreen } from './components/MatchmakingScreen';
import { GameScreen } from './components/GameScreen';
import { ResultScreen } from './components/ResultScreen';
import './App.css';

type AppState = 'nickname' | 'menu' | 'matchmaking' | 'game' | 'result';

interface GameResult {
  result: 'win' | 'loss' | 'draw';
  playerMark: number;
  pointsEarned: number;
}

function App() {
  const [state, setState] = useState<AppState>('nickname');
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentMatch, setCurrentMatch] = useState<Match | null>(null);
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [error, setError] = useState<string>('');

  const matchIdRef = useRef<string | null>(null);
  const currentMatchRef = useRef<Match | null>(null);
  const isMatchmakingRef = useRef(false);

  const handleNicknameSubmit = async (nickname: string) => {
    try {
      await nakamaClient.authenticate(nickname);
      await nakamaClient.connect();
      setState('menu');
    } catch (error) {
      console.error('Authentication failed:', error);
      throw error;
    }
  };

  const handleModeSelect = (mode: 'classic' | 'timed') => {
    setState('matchmaking');
    startMatchmaking(mode);
  };

  const startMatchmaking = async (mode: 'classic' | 'timed') => {
    if (isMatchmakingRef.current) return;
    isMatchmakingRef.current = true;

    try {
      const matchId = await nakamaClient.findMatch(mode);
      matchIdRef.current = matchId;

      if (!isMatchmakingRef.current) {
        await nakamaClient.leaveMatch(matchId);
        return;
      }

      const match = await nakamaClient.joinMatch(matchId);
      setCurrentMatch(match);
      currentMatchRef.current = match;
      setState('game');
    } catch (error) {
      console.error('Matchmaking failed:', error);
      setError('Failed to find match. Please try again.');
      setState('menu');
    } finally {
      isMatchmakingRef.current = false;
    }
  };

  const handleCancelMatchmaking = () => {
    isMatchmakingRef.current = false;
    if (matchIdRef.current) {
      nakamaClient.leaveMatch(matchIdRef.current);
      matchIdRef.current = null;
    }
    setState('menu');
  };

  const handleMove = useCallback((position: number) => {
    if (currentMatch && gameState?.phase === 'playing') {
      nakamaClient.sendMove(currentMatch.match_id, position);
    }
  }, [currentMatch, gameState]);

  const handleLeaveMatch = async () => {
    if (currentMatch) {
      await nakamaClient.leaveMatch(currentMatch.match_id);
      setCurrentMatch(null);
      setGameState(null);
      setState('menu');
    }
  };

  const handlePlayAgain = () => {
    setGameResult(null);
    setGameState(null);
    setCurrentMatch(null);
    setState('menu');
  };

  useEffect(() => {
    const socket = nakamaClient.socket;
    if (!socket) return;

    const handleMatchData = (matchData: MatchData) => {
      try {
        const decoder = new TextDecoder();
        const data = JSON.parse(decoder.decode(matchData.data));

        if (matchData.op_code === OP_STATE_UPDATE) {
          setGameState(data);

          // If game just ended, compute result and transition
          if (data.phase === 'done') {
            const myId = nakamaClient.getUserId();
            const myMark = data.players[myId]?.mark || 1;
            const timedMode = data.timedMode || false;

            let result: 'win' | 'loss' | 'draw' = 'draw';
            let pointsEarned = 100; // draw default

            if (data.winner === myId) {
              result = 'win';
              pointsEarned = timedMode ? 250 : 200;
            } else if (data.winner && data.winner !== 'draw' && data.winner !== myId) {
              result = 'loss';
              pointsEarned = 50;
            }

            setGameResult({
              result,
              playerMark: myMark,
              pointsEarned,
            });

            setTimeout(() => {
              setState('result');
            }, 2000);
          }
        } else if (matchData.op_code === OP_OPPONENT_LEFT) {
          const myId = nakamaClient.getUserId();
          if (data.winner === myId) {
            setGameResult({
              result: 'win',
              playerMark: 1,
              pointsEarned: 200,
            });
            setTimeout(() => setState('result'), 1500);
          } else {
            setError('Opponent left the game');
            setTimeout(() => {
              if (currentMatchRef.current) {
                nakamaClient.leaveMatch(currentMatchRef.current.match_id);
                currentMatchRef.current = null;
              }
              setCurrentMatch(null);
              setGameState(null);
              setState('menu');
            }, 2000);
          }
        }
      } catch (error) {
        console.error('Failed to parse match data:', error);
      }
    };

    const handleDisconnect = () => {
      console.log('Disconnected from server');
      setError('Connection lost. Please refresh the page.');
    };

    socket.onmatchdata = handleMatchData;
    socket.ondisconnect = handleDisconnect;

    return () => {
      if (socket.onmatchdata === handleMatchData) {
        socket.onmatchdata = () => {};
      }
      if (socket.ondisconnect === handleDisconnect) {
        socket.ondisconnect = () => {};
      }
    };
  }, []);

  return (
    <div className="app">
      {error && (
        <div className="error-toast" onClick={() => setError('')}>
          {error}
        </div>
      )}

      {state === 'nickname' && (
        <NicknameScreen onSubmit={handleNicknameSubmit} />
      )}

      {state === 'menu' && (
        <div className="menu-screen">
          <div className="menu-card">
            <h1 className="menu-title">Tic-Tac-Toe</h1>
            <p className="menu-subtitle">Choose your game mode</p>
            <div className="menu-buttons">
              <button
                className="mode-button classic"
                onClick={() => handleModeSelect('classic')}
              >
                <div className="mode-icon">♟️</div>
                <div className="mode-name">Classic Mode</div>
                <div className="mode-description">No time limit</div>
              </button>
              <button
                className="mode-button timed"
                onClick={() => handleModeSelect('timed')}
              >
                <div className="mode-icon">⏱️</div>
                <div className="mode-name">Timed Mode</div>
                <div className="mode-description">30 seconds per turn</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {state === 'matchmaking' && (
        <MatchmakingScreen onCancel={handleCancelMatchmaking} />
      )}

      {state === 'game' && gameState && (
        <GameScreen
          gameState={gameState}
          currentUserId={nakamaClient.getUserId()}
          onMove={handleMove}
          onLeave={handleLeaveMatch}
        />
      )}

      {state === 'result' && gameResult && (
        <ResultScreen
          result={gameResult.result}
          playerMark={gameResult.playerMark}
          pointsEarned={gameResult.pointsEarned}
          onPlayAgain={handlePlayAgain}
        />
      )}
    </div>
  );
}

export default App;
