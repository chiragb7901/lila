import { useCallback } from 'react';
import './Board.css';

interface BoardProps {
  board: number[];
  onCellClick: (position: number) => void;
  winningLine: number[] | null;
  canPlay: boolean;
}

export function Board({ board, onCellClick, winningLine, canPlay }: BoardProps) {
  const handleClick = useCallback((index: number) => {
    if (board[index] === 0 && canPlay) {
      onCellClick(index);
    }
  }, [board, canPlay, onCellClick]);

  const getCellClass = (index: number) => {
    let className = 'cell';
    if (board[index] !== 0) className += ' filled';
    if (winningLine?.includes(index)) className += ' winning';
    if (board[index] === 0 && canPlay) className += ' clickable';
    return className;
  };

  const renderMark = (value: number) => {
    if (value === 1) return <span className="mark mark-x">X</span>;
    if (value === 2) return <span className="mark mark-o">O</span>;
    return null;
  };

  return (
    <div className="board">
      {board.map((value, index) => (
        <div
          key={index}
          className={getCellClass(index)}
          onClick={() => handleClick(index)}
        >
          {renderMark(value)}
        </div>
      ))}
    </div>
  );
}
