import type {BoardState, Position} from '../../types/game';
import type { CSSProperties } from 'react';
import {Cell} from '../Cell/Cell';
import './Board.css';

interface BoardProps {
    board: BoardState;
    winningPositions: Position[];
    onCellClick: (col: number) => void;
    lastMove?: Position | null;
    lastMovePlayer?: 'player_1' | 'player_2' | null;
    onFallEnd?: () => void;
}

export function Board ({board, winningPositions, onCellClick, lastMove, lastMovePlayer, onFallEnd} : BoardProps) {
    // Responsive grid step: 60px cell + 10px gap = 70 (default), 40px cell + 10px gap = 50 (<=600px)
    const isSmall = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(max-width: 600px)').matches;
    const STEP = isSmall ? 50 : 70;
    const BASE_OFFSET = 25; // aligns disc center with cell center for both sizes

    const isWinningCell = (row: number, col: number): boolean => {
        return winningPositions.some(pos => pos[0] === row && pos[1] === col);
    };

    return (
        <div className={`board ${winningPositions.length ? 'game-over' : ''}`}>
            {lastMove && lastMovePlayer && (() => {
                type DiscStyle = CSSProperties & { ['--drop-distance']?: string; ['--start-offset']?: string };
                const discStyle: DiscStyle = {
                    left: `${BASE_OFFSET + lastMove[1] * STEP}px`,
                    top: `${BASE_OFFSET + lastMove[0] * STEP}px`,
                    ['--drop-distance']: `${BASE_OFFSET + lastMove[0] * STEP}px`,
                    ['--start-offset']: `15px`,
                    animationDuration: `${250 + lastMove[0] * 150}ms`
                };
                return (
                    <div
                        className={`falling-disc ${lastMovePlayer === 'player_1' ? 'player-1' : 'player-2'}`}
                        style={discStyle}
                        onAnimationEnd={() => onFallEnd && onFallEnd()}
                    />
                );
            })()}
            {board.map((row, rowIndex) => (
                <div key={rowIndex} className="board-row">
                    {row.map((cell, colIndex) => (
                        <Cell
                            key={`${rowIndex}-${colIndex}`}
                            value={cell}
                            position={[rowIndex, colIndex]}
                            isWinning={isWinningCell(rowIndex, colIndex)}
                            onClick={onCellClick}
                            rowIndex={rowIndex}
                            colIndex={colIndex}
                            dropping={!!lastMove && lastMove[0] === rowIndex && lastMove[1] === colIndex}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
}
