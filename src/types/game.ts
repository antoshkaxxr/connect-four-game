export type Player = 'player_1' | 'player_2' | null;
export type CellValue = Player;
export type BoardState = CellValue[][];
export type Position = [number, number];
export type GameMode = 'pvp' | 'pve';
export type AIDifficulty = 'easy' | 'medium' | 'hard';

export interface GameState {
    board: BoardState;
    currentPlayer: 'player_1' | 'player_2';
    winner: Player;
    winningPositions: Position[];
    isDraw: boolean;
    gameOver: boolean;
    gameMode: GameMode;
    aiDifficulty: AIDifficulty;
    scores?: { player_1: number; player_2: number };
    lastMove?: Position | null;
    lastMovePlayer?: 'player_1' | 'player_2' | null;
}

export interface ValidatorResult {
    [key: string]: {
        player_1: Position[];
        player_2: Position[];
        board_state: 'waiting' | 'pending' | 'win' | 'draw';
        winner?: {
            who: 'player_1' | 'player_2';
            positions: Position[];
        };
    };
}
