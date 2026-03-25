import type { GameState } from '../types';
import { Board } from './Board';
import { Timer } from './Timer';
import './GameScreen.css';

interface GameScreenProps {
  gameState: GameState;
  currentUserId: string;
  onMove: (position: number) => void;
  onLeave: () => void;
}

export function GameScreen({ gameState, currentUserId, onMove, onLeave }: GameScreenProps) {
  const playerEntries = Object.entries(gameState.players);
  const currentPlayer = playerEntries.find(([id]) => id === currentUserId);
  const opponent = playerEntries.find(([id]) => id !== currentUserId);

  const currentPlayerMark = currentPlayer?.[1].mark;
  const isMyTurn = gameState.currentTurn === currentUserId;
  const canPlay = isMyTurn && gameState.phase === 'playing';

  const getCurrentTurnMark = () => {
    const turnPlayer = gameState.players[gameState.currentTurn];
    return turnPlayer?.mark === 1 ? 'X' : 'O';
  };

  const getMarkClass = (mark: number | undefined) => {
    return mark === 1 ? 'mark-x' : 'mark-o';
  };

  return (
    <div className="game-screen">
      <div className="game-container">
        <div className="players-bar">
          <div className={`player-info ${isMyTurn ? 'active' : ''}`}>
            <div className="player-name">
              {currentPlayer?.[1].displayName || 'You'}
              <span className="you-badge">(you)</span>
            </div>
            <div className={`player-mark ${getMarkClass(currentPlayerMark)}`}>
              {currentPlayerMark === 1 ? 'X' : 'O'}
            </div>
          </div>

          {opponent ? (
            <div className={`player-info ${!isMyTurn && gameState.phase === 'playing' ? 'active' : ''}`}>
              <div className="player-name">{opponent[1].displayName}</div>
              <div className={`player-mark ${getMarkClass(opponent[1].mark)}`}>
                {opponent[1].mark === 1 ? 'X' : 'O'}
              </div>
            </div>
          ) : (
            <div className="player-info waiting">
              <div className="player-name">Waiting for opponent...</div>
            </div>
          )}
        </div>

        {gameState.phase === 'playing' && (
          <div className="turn-indicator">
            <span className={`turn-mark ${getCurrentTurnMark() === 'X' ? 'mark-x' : 'mark-o'}`}>
              {getCurrentTurnMark()}
            </span>
            <span className="turn-text">
              {isMyTurn ? "Your Turn" : "Opponent's Turn"}
            </span>
          </div>
        )}

        {gameState.phase === 'waiting' && (
          <div className="waiting-message">
            Waiting for opponent to join...
          </div>
        )}

        <Board
          board={gameState.board}
          onCellClick={onMove}
          winningLine={gameState.winningLine}
          canPlay={canPlay}
        />

        {gameState.timedMode && gameState.phase === 'playing' && (
          <Timer deadline={gameState.deadline} />
        )}

        <button className="leave-button" onClick={onLeave}>
          Leave Room
        </button>
      </div>
    </div>
  );
}
