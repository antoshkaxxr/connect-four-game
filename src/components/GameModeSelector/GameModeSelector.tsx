import type { GameMode, AIDifficulty } from '../../types/game';
import './GameModeSelector.css';

interface GameModeSelectorProps {
    gameMode: GameMode;
    aiDifficulty: AIDifficulty;
    onGameModeChange: (mode: GameMode) => void;
    onDifficultyChange: (difficulty: AIDifficulty) => void;
    disabled: boolean;
}

export function GameModeSelector({
    gameMode,
    aiDifficulty,
    onGameModeChange,
    onDifficultyChange,
    disabled
}: GameModeSelectorProps) {
    return (
        <div className="game-mode-selector">
            <div className="mode-buttons">
                <button
                    className={`mode-button ${gameMode === 'pvp' ? 'active' : ''}`}
                    onClick={() => onGameModeChange('pvp')}
                    disabled={disabled}
                >
                    Игрок vs Игрок
                </button>
                <button
                    className={`mode-button ${gameMode === 'pve' ? 'active' : ''}`}
                    onClick={() => onGameModeChange('pve')}
                    disabled={disabled}
                >
                    Игрок vs Компьютер
                </button>
            </div>

            {gameMode === 'pve' && (
                <div className="difficulty-selector">
                    <label className="difficulty-label">Сложность ИИ:</label>
                    <div className="difficulty-buttons">
                        <button
                            className={`difficulty-button ${aiDifficulty === 'easy' ? 'active' : ''}`}
                            onClick={() => onDifficultyChange('easy')}
                            disabled={disabled}
                        >
                            Легко
                        </button>
                        <button
                            className={`difficulty-button ${aiDifficulty === 'medium' ? 'active' : ''}`}
                            onClick={() => onDifficultyChange('medium')}
                            disabled={disabled}
                        >
                            Средне
                        </button>
                        <button
                            className={`difficulty-button ${aiDifficulty === 'hard' ? 'active' : ''}`}
                            onClick={() => onDifficultyChange('hard')}
                            disabled={disabled}
                        >
                            Сложно
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
