import type {Player, GameMode} from '../../types/game';
import './Status.css';

interface StatusProps {
    currentPlayer: 'player_1' | 'player_2';
    winner: Player;
    isDraw: boolean;
    onRestart: () => void;
    gameMode: GameMode;
    isAIThinking: boolean;
    scores?: { player_1: number; player_2: number };
    onResetScores?: () => void;
    onUndo?: () => void;
    onRedo?: () => void;
    canUndo?: boolean;
    canRedo?: boolean;
}

export function Status ({currentPlayer, winner, isDraw, onRestart, gameMode, isAIThinking, scores, onResetScores, onUndo, onRedo, canUndo, canRedo} : StatusProps) {
    const getStatusMessage = () => {
        if (winner) {
            if (gameMode === 'pve') {
                return winner === 'player_1' ? 'Вы победили!' : 'Компьютер победил!';
            }
            return `Победитель: ${winner === 'player_1' ? 'Игрок 1' : 'Игрок 2'}`;
        }
        if (isDraw) {
            return 'Ничья!';
        }
        if (isAIThinking) {
            return 'Компьютер думает...';
        }
        if (gameMode === 'pve') {
            return currentPlayer === 'player_1' ? 'Ваш ход' : 'Ход компьютера';
        }
        return `Текущий игрок: ${currentPlayer === 'player_1' ? 'Игрок 1' : 'Игрок 2'}`;
    };

    return (
        <div className="status">
            <div className="status-message">{getStatusMessage()}</div>
            <div className="scoreboard">
                <div className="score player1">Игрок 1: {scores?.player_1 ?? 0}</div>
                <div className="score player2">{gameMode === 'pve' ? 'Компьютер' : 'Игрок 2'}: {scores?.player_2 ?? 0}</div>
                {onResetScores && (
                    <button className="reset-scores" onClick={onResetScores}>Сбросить очки</button>
                )}
            </div>
            {gameMode === 'pvp' && (
                <div className="history-controls">
                    {onUndo && (
                        <button className="history-button" onClick={onUndo} disabled={!canUndo}>Отменить ход</button>
                    )}
                    {onRedo && (
                        <button className="history-button" onClick={onRedo} disabled={!canRedo}>Повторить ход</button>
                    )}
                </div>
            )}
            <button className="restart-button" onClick={onRestart}>
                Новая игра
            </button>
        </div>
    );
}
