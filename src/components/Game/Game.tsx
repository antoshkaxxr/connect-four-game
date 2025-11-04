import { useState, useEffect } from 'react';
import type {GameState, GameMode, AIDifficulty, Position} from '../../types/game';
import {
    makeMove,
    checkWinner,
    checkDraw,
    getInitialGameState,
    COLS
} from '../../utils/gameLogic';
import { getAIMove } from '../../utils/ai';
import {Board} from '../Board/Board';
import {Status} from '../Status/Status';
import {GameModeSelector} from '../GameModeSelector/GameModeSelector';
import './Game.css';

const snapshotState = (s: GameState): GameState => ({
    ...s,
    board: s.board.map(row => [...row]),
    winningPositions: s.winningPositions.map((p: Position) => [p[0], p[1]] as Position),
    scores: s.scores ? { ...s.scores } : undefined
});

export function Game() {
    const [gameState, setGameState] = useState<GameState>(getInitialGameState());
    const [isAIThinking, setIsAIThinking] = useState(false);
    const [hydrated, setHydrated] = useState(false);
    const [undoStack, setUndoStack] = useState<GameState[]>([]);
    const [redoStack, setRedoStack] = useState<GameState[]>([]);
    const [skipNextAI, setSkipNextAI] = useState(false);

    useEffect(() => {
        const isPlayer = (v: unknown): v is 'player_1' | 'player_2' => v === 'player_1' || v === 'player_2';
        const isPlayerOrNull = (v: unknown): v is GameState['winner'] => v === null || isPlayer(v);
        const isGameMode = (v: unknown): v is GameMode => v === 'pvp' || v === 'pve';
        const isAIDiff = (v: unknown): v is AIDifficulty => v === 'easy' || v === 'medium' || v === 'hard';
        const isPositions = (v: unknown): v is Position[] => Array.isArray(v) && v.every(p => Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number');
        try {
            const rawGame = localStorage.getItem('c4_game_v1');
            if (rawGame) {
                const saved = JSON.parse(rawGame) as Partial<GameState> | unknown;
                if (saved && typeof saved === 'object') {
                    const s = saved as Partial<GameState>;
                    const savedBoard = Array.isArray(s.board) ? s.board : undefined;
                    const savedCurrent = s.currentPlayer;
                    const savedWinner = s.winner;
                    const savedWinPos = s.winningPositions;
                    const savedGameMode = s.gameMode;
                    const savedDifficulty = s.aiDifficulty;
                    const savedScores = s.scores;
                    setGameState(prev => ({
                        ...prev,
                        board: (savedBoard as GameState['board']) ?? prev.board,
                        currentPlayer: isPlayer(savedCurrent) ? savedCurrent : prev.currentPlayer,
                        winner: isPlayerOrNull(savedWinner) ? savedWinner : prev.winner,
                        winningPositions: isPositions(savedWinPos) ? savedWinPos : prev.winningPositions,
                        isDraw: Boolean(s.isDraw),
                        gameOver: Boolean(s.gameOver),
                        gameMode: isGameMode(savedGameMode) ? savedGameMode : 'pvp',
                        aiDifficulty: isAIDiff(savedDifficulty) ? savedDifficulty : prev.aiDifficulty,
                        scores: savedScores || prev.scores,
                        lastMove: null,
                        lastMovePlayer: null
                    }));
                }
            } else {
                const rawScores = localStorage.getItem('c4_scores');
                if (rawScores) {
                    const parsed = JSON.parse(rawScores) as { player_1: number; player_2: number };
                    setGameState(prev => ({ ...prev, scores: parsed }));
                }
            }
        } catch (e) {
            console.warn('Failed to restore saved state', e);
        }
        setHydrated(true);
    }, []);

    useEffect(() => {
        if (!hydrated) return;
        try {
            const toSave = {
                board: gameState.board,
                currentPlayer: gameState.currentPlayer,
                winner: gameState.winner,
                winningPositions: gameState.winningPositions,
                isDraw: gameState.isDraw,
                gameOver: gameState.gameOver,
                gameMode: gameState.gameMode,
                aiDifficulty: gameState.aiDifficulty,
                scores: gameState.scores,
            };
            localStorage.setItem('c4_game_v1', JSON.stringify(toSave));
            if (gameState.scores) {
                localStorage.setItem('c4_scores', JSON.stringify(gameState.scores));
            }
        } catch (e) {
            console.warn('Failed to persist state', e);
        }
    }, [
        hydrated,
        gameState.board,
        gameState.currentPlayer,
        gameState.winner,
        gameState.winningPositions,
        gameState.isDraw,
        gameState.gameOver,
        gameState.gameMode,
        gameState.aiDifficulty,
        gameState.scores
    ]);

    const handleFallEnd = () => {
        setGameState(prev => ({
            ...prev,
            lastMove: null,
            lastMovePlayer: null
        }));
    };

    useEffect(() => {
        if (
            gameState.gameMode === 'pve' &&
            gameState.currentPlayer === 'player_2' &&
            !gameState.gameOver &&
            !isAIThinking &&
            gameState.lastMove === null &&
            !skipNextAI
        ) {
            console.log('AI starting to think...');
            setIsAIThinking(true);

            const timeout = setTimeout(() => {
                console.log('AI making move...');
                const base = gameState;
                const aiCol = getAIMove(base.board, base.aiDifficulty, 'player_2');
                console.log('AI chose column:', aiCol);

                let result = makeMove(base.board, aiCol, 'player_2');
                let usedCol = aiCol;

                if (!result) {
                    console.warn('AI primary move failed, trying fallback columns');
                    for (let col = 0; col < COLS; col++) {
                        if (base.board[0][col] === null) {
                            const tryRes = makeMove(base.board, col, 'player_2');
                            if (tryRes) {
                                result = tryRes;
                                usedCol = col;
                                console.log('AI fallback chose column:', col);
                                break;
                            }
                        }
                    }
                }

                if (result) {
                    const { newBoard, row } = result;
                    const winningPositions = checkWinner(newBoard, row, usedCol, 'player_2');
                    const isDraw = !winningPositions && checkDraw(newBoard);

                    setUndoStack(prevStack => [...prevStack, snapshotState(base)]);
                    setRedoStack([]);
                    setGameState(prev => ({
                        ...prev,
                        board: newBoard,
                        currentPlayer: (winningPositions || isDraw ? 'player_2' : 'player_1') as 'player_1' | 'player_2',
                        winner: winningPositions ? 'player_2' : null,
                        winningPositions: winningPositions || [],
                        isDraw: isDraw,
                        gameOver: !!winningPositions || isDraw,
                        lastMove: [row, usedCol],
                        lastMovePlayer: 'player_2',
                        scores: winningPositions
                            ? { 
                                player_1: prev.scores?.player_1 ?? 0,
                                player_2: (prev.scores?.player_2 ?? 0) + 1
                              }
                            : prev.scores
                    }));
                } else {
                    const isDrawNow = checkDraw(base.board);
                    if (isDrawNow) {
                        console.log('AI detected draw: no available moves');
                        setGameState(prev => ({ ...prev, isDraw: true, gameOver: true }));
                    }
                }

                console.log('AI finished thinking');
                setIsAIThinking(false);
            }, 500);

            return () => clearTimeout(timeout);
        }
    }, [gameState, isAIThinking, skipNextAI]);

    const handleMove = (col: number) => {
        if (gameState.gameOver) return;

    const result = makeMove(gameState.board, col, gameState.currentPlayer);
        if (!result) return;

        const { newBoard, row } = result;
        const winningPositions = checkWinner(newBoard, row, col, gameState.currentPlayer);
        const isDraw = !winningPositions && checkDraw(newBoard);

        setUndoStack(prevStack => [...prevStack, snapshotState(gameState)]);
        setRedoStack([]);
        setGameState(prev => ({
            ...prev,
            board: newBoard,
            currentPlayer: winningPositions || isDraw ? prev.currentPlayer :
                (prev.currentPlayer === 'player_1' ? 'player_2' : 'player_1'),
            winner: winningPositions ? prev.currentPlayer : null,
            winningPositions: winningPositions || [],
            isDraw: isDraw,
            gameOver: !!winningPositions || isDraw,
            lastMove: [row, col],
            lastMovePlayer: prev.currentPlayer,
            scores: winningPositions
                ? {
                    player_1: prev.currentPlayer === 'player_1' ? (prev.scores?.player_1 ?? 0) + 1 : (prev.scores?.player_1 ?? 0),
                    player_2: prev.currentPlayer === 'player_2' ? (prev.scores?.player_2 ?? 0) + 1 : (prev.scores?.player_2 ?? 0)
                  }
                : prev.scores
        }));
        setSkipNextAI(false);
    };

    const handleUndo = () => {
        if (gameState.gameOver) return;
        if (undoStack.length === 0) return;
        const prevState = undoStack[undoStack.length - 1];
        setUndoStack(stack => stack.slice(0, stack.length - 1));
        setRedoStack(stack => [...stack, snapshotState(gameState)]);
        setGameState({ ...prevState, lastMove: null, lastMovePlayer: null });
        setIsAIThinking(false);
        setSkipNextAI(true);
    };

    const handleRedo = () => {
        if (gameState.gameOver) return;
        if (redoStack.length === 0) return;
        const nextState = redoStack[redoStack.length - 1];
        setRedoStack(stack => stack.slice(0, stack.length - 1));
        setUndoStack(stack => [...stack, snapshotState(gameState)]);
        setGameState({ ...nextState, lastMove: null, lastMovePlayer: null });
        setIsAIThinking(false);
        setSkipNextAI(true);
    };

    const handleColumnClick = (col: number) => {
        if (isAIThinking) return;

        if (gameState.gameMode === 'pve' && gameState.currentPlayer === 'player_2') {
            return;
        }

        handleMove(col);
    };

    const handleRestart = () => {
        const scores = gameState.scores;
        setGameState({
            ...getInitialGameState(),
            gameMode: gameState.gameMode,
            aiDifficulty: gameState.aiDifficulty,
            scores
        });
        setIsAIThinking(false);
        setUndoStack([]);
        setRedoStack([]);
        setSkipNextAI(false);
    };

    const handleGameModeChange = (mode: GameMode) => {
        const emptyScores = { player_1: 0, player_2: 0 };
        setGameState({
            ...getInitialGameState(),
            gameMode: mode,
            aiDifficulty: gameState.aiDifficulty,
            scores: emptyScores
        });
        setIsAIThinking(false);
        setUndoStack([]);
        setRedoStack([]);
        setSkipNextAI(false);
    };

    const handleDifficultyChange = (difficulty: AIDifficulty) => {
        const scores = gameState.scores;
        setGameState({
            ...getInitialGameState(),
            gameMode: gameState.gameMode,
            aiDifficulty: difficulty,
            scores
        });
        setIsAIThinking(false);
        setUndoStack([]);
        setRedoStack([]);
        setSkipNextAI(false);
    };

    return (
        <div className="game">
            <h1>4 в ряд</h1>
            
            <GameModeSelector
                gameMode={gameState.gameMode}
                aiDifficulty={gameState.aiDifficulty}
                onGameModeChange={handleGameModeChange}
                onDifficultyChange={handleDifficultyChange}
                disabled={!gameState.gameOver && gameState.board.some(row => row.some(cell => cell !== null))}
            />

            <Status
                currentPlayer={gameState.currentPlayer}
                winner={gameState.winner}
                isDraw={gameState.isDraw}
                onRestart={handleRestart}
                gameMode={gameState.gameMode}
                isAIThinking={isAIThinking}
                scores={gameState.scores}
                onResetScores={() => {
                    const empty = { player_1: 0, player_2: 0 };
                    setGameState(prev => ({ ...prev, scores: empty }));
                }}
                onUndo={handleUndo}
                onRedo={handleRedo}
                canUndo={undoStack.length > 0 && !gameState.gameOver}
                canRedo={redoStack.length > 0 && !gameState.gameOver}
            />
            <Board
                board={gameState.board}
                winningPositions={gameState.winningPositions}
                onCellClick={handleColumnClick}
                lastMove={gameState.lastMove}
                lastMovePlayer={gameState.lastMovePlayer}
                onFallEnd={handleFallEnd}
            />
        </div>
    );
}
