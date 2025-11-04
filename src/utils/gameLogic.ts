import type {BoardState, Position, Player, GameState} from '../types/game';

export const ROWS = 6;
export const COLS = 7;

export const createEmptyBoard = (): BoardState => {
    return Array(ROWS).fill(null).map(() => Array(COLS).fill(null));
};

export const makeMove = (
    board: BoardState,
    col: number,
    player: 'player_1' | 'player_2'
): { newBoard: BoardState; row: number } | null => {
    for (let row = ROWS - 1; row >= 0; row--) {
        if (board[row][col] === null) {
            const newBoard = board.map(r => [...r]);
            newBoard[row][col] = player;
            return { newBoard, row };
        }
    }
    return null;
};

export const checkWinner = (
    board: BoardState,
    row: number,
    col: number,
    player: Player
): Position[] | null => {
    if (!player) return null;

    const directions = [
        [0, 1],
        [1, 0],
        [1, 1],
        [1, -1]
    ];

    for (const [dx, dy] of directions) {
        const positions: Position[] = [[row, col]];

        for (let i = 1; i < 4; i++) {
            const newRow = row + dx * i;
            const newCol = col + dy * i;
            if (
                newRow >= 0 && newRow < ROWS &&
                newCol >= 0 && newCol < COLS &&
                board[newRow][newCol] === player
            ) {
                positions.push([newRow, newCol]);
            } else {
                break;
            }
        }

        for (let i = 1; i < 4; i++) {
            const newRow = row - dx * i;
            const newCol = col - dy * i;
            if (
                newRow >= 0 && newRow < ROWS &&
                newCol >= 0 && newCol < COLS &&
                board[newRow][newCol] === player
            ) {
                positions.push([newRow, newCol]);
            } else {
                break;
            }
        }

        if (positions.length >= 4) {
            return positions.slice(0, 4);
        }
    }

    return null;
};

export const checkDraw = (board: BoardState): boolean => {
    return board[0].every(cell => cell !== null);
};

export const getInitialGameState = (): GameState => ({
    board: createEmptyBoard(),
    currentPlayer: 'player_1',
    winner: null,
    winningPositions: [],
    isDraw: false,
    gameOver: false,
    gameMode: 'pvp',
    aiDifficulty: 'medium',
    scores: { player_1: 0, player_2: 0 },
    lastMove: null,
    lastMovePlayer: null
});
