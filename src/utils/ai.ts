import type { BoardState, AIDifficulty } from '../types/game';
import { COLS, makeMove, checkWinner } from './gameLogic';

const getAvailableColumns = (board: BoardState): number[] => {
    const available: number[] = [];
    for (let col = 0; col < COLS; col++) if (board[0][col] === null) available.push(col);
    return available;
};

const findWinningMove = (board: BoardState, player: 'player_1' | 'player_2'): number | null => {
    for (let col = 0; col < COLS; col++) {
        const result = makeMove(board, col, player);
        if (!result) continue;
        const { newBoard, row } = result;
        if (checkWinner(newBoard, row, col, player)) return col;
    }
    return null;
};

const getRandomFrom = (arr: number[]) => arr[Math.floor(Math.random() * arr.length)];

const getEasyMove = (board: BoardState): number => {
    const available = getAvailableColumns(board);
    return getRandomFrom(available);
};

const getMediumMove = (board: BoardState, player: 'player_1' | 'player_2'): number => {
    const opponent = player === 'player_1' ? 'player_2' : 'player_1';

    const win = findWinningMove(board, player);
    if (win !== null) return win;

    const block = findWinningMove(board, opponent);
    if (block !== null) return block;

    const available = getAvailableColumns(board);
    if (available.length === 0) return 0;
    const center = Math.floor(COLS / 2);
    if (available.includes(center)) return center;
    return getRandomFrom(available);
};

export const getAIMove = (
    board: BoardState,
    difficulty: AIDifficulty,
    player: 'player_1' | 'player_2'
): number => {
    const available = getAvailableColumns(board);
    if (available.length === 0) return 0;

    try {
        if (difficulty === 'easy') {
            return getEasyMove(board);
        }

        if (difficulty === 'medium') {
            const move = getMediumMove(board, player);
            if (!available.includes(move)) return available[0];
            return move;
        }

        const move = getHardMove(board, player);

        if (!available.includes(move)) {
            console.warn('AI selected unavailable column, falling back. Selected:', move, 'Available:', available);
            return available[0];
        }
        return move;
    } catch (err) {
        console.error('AI error, falling back to random move', err);
        return getRandomFrom(available);
    }
};

const SCORE_WIN = 1000000;
const SCORE_THREE = 100;
const SCORE_TWO = 10;
const SCORE_CENTER = 6;

const opponentOf = (p: 'player_1' | 'player_2'): 'player_1' | 'player_2' => (p === 'player_1' ? 'player_2' : 'player_1');

const isTerminalNode = (board: BoardState): { terminal: boolean; winner: 'player_1' | 'player_2' | null } => {
    if (hasConnectFour(board, 'player_1')) return { terminal: true, winner: 'player_1' };
    if (hasConnectFour(board, 'player_2')) return { terminal: true, winner: 'player_2' };
    const fullTop = board[0].every(c => c !== null);
    return { terminal: fullTop, winner: null };
};

const hasConnectFour = (board: BoardState, player: 'player_1' | 'player_2'): boolean => {
    const ROWS = board.length;
    const COLS_LOCAL = board[0].length;
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c <= COLS_LOCAL - 4; c++) {
            if (
                board[r][c] === player &&
                board[r][c + 1] === player &&
                board[r][c + 2] === player &&
                board[r][c + 3] === player
            ) return true;
        }
    }
    for (let c = 0; c < COLS_LOCAL; c++) {
        for (let r = 0; r <= ROWS - 4; r++) {
            if (
                board[r][c] === player &&
                board[r + 1][c] === player &&
                board[r + 2][c] === player &&
                board[r + 3][c] === player
            ) return true;
        }
    }
    for (let r = 0; r <= ROWS - 4; r++) {
        for (let c = 0; c <= COLS_LOCAL - 4; c++) {
            if (
                board[r][c] === player &&
                board[r + 1][c + 1] === player &&
                board[r + 2][c + 2] === player &&
                board[r + 3][c + 3] === player
            ) return true;
        }
    }
    for (let r = 3; r < ROWS; r++) {
        for (let c = 0; c <= COLS_LOCAL - 4; c++) {
            if (
                board[r][c] === player &&
                board[r - 1][c + 1] === player &&
                board[r - 2][c + 2] === player &&
                board[r - 3][c + 3] === player
            ) return true;
        }
    }
    return false;
};

const evaluateWindow = (window: (null | 'player_1' | 'player_2')[], player: 'player_1' | 'player_2'): number => {
    const opp = opponentOf(player);
    const countPlayer = window.filter(x => x === player).length;
    const countOpp = window.filter(x => x === opp).length;
    const countEmpty = window.filter(x => x === null).length;

    if (countPlayer === 4) return SCORE_WIN;
    if (countOpp === 4) return -SCORE_WIN;

    let score = 0;
    if (countPlayer === 3 && countEmpty === 1) score += SCORE_THREE;
    else if (countPlayer === 2 && countEmpty === 2) score += SCORE_TWO;

    if (countOpp === 3 && countEmpty === 1) score -= SCORE_THREE * 1.2;
    else if (countOpp === 2 && countEmpty === 2) score -= SCORE_TWO;
    return score;
};

const evaluateBoard = (board: BoardState, player: 'player_1' | 'player_2'): number => {
    const ROWS = board.length;
    const COLS_LOCAL = board[0].length;
    let score = 0;

    const centerCol = Math.floor(COLS_LOCAL / 2);
    let centerCount = 0;
    for (let r = 0; r < ROWS; r++) if (board[r][centerCol] === player) centerCount++;
    score += centerCount * SCORE_CENTER;

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c <= COLS_LOCAL - 4; c++) {
            const window = [board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]];
            score += evaluateWindow(window, player);
        }
    }
    for (let c = 0; c < COLS_LOCAL; c++) {
        for (let r = 0; r <= ROWS - 4; r++) {
            const window = [board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]];
            score += evaluateWindow(window, player);
        }
    }
    for (let r = 0; r <= ROWS - 4; r++) {
        for (let c = 0; c <= COLS_LOCAL - 4; c++) {
            const window = [board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]];
            score += evaluateWindow(window, player);
        }
    }
    for (let r = 3; r < ROWS; r++) {
        for (let c = 0; c <= COLS_LOCAL - 4; c++) {
            const window = [board[r][c], board[r - 1][c + 1], board[r - 2][c + 2], board[r - 3][c + 3]];
            score += evaluateWindow(window, player);
        }
    }
    return score;
};

const orderedColumns = (board: BoardState): number[] => {
    const avail = getAvailableColumns(board);
    const order = [3, 4, 2, 5, 1, 6, 0];
    return order.filter(c => avail.includes(c));
};

const minimax = (
    board: BoardState,
    depth: number,
    alpha: number,
    beta: number,
    maximizing: boolean,
    aiPlayer: 'player_1' | 'player_2'
): { column: number; score: number } => {
    const { terminal, winner } = isTerminalNode(board);
    const opp = opponentOf(aiPlayer);

    if (terminal) {
        if (winner === aiPlayer) return { column: -1, score: SCORE_WIN };
        if (winner === opp) return { column: -1, score: -SCORE_WIN };
    return { column: -1, score: 0 };
    }
    if (depth === 0) {
        return { column: -1, score: evaluateBoard(board, aiPlayer) };
    }

    const columns = orderedColumns(board);
    if (columns.length === 0) return { column: -1, score: 0 };

    if (maximizing) {
        let value = -Infinity;
        let bestCol = columns[0];
        for (const col of columns) {
            const res = makeMove(board, col, aiPlayer);
            if (!res) continue;
            const { newBoard } = res;
            const child = minimax(newBoard, depth - 1, alpha, beta, false, aiPlayer);
            if (child.score > value) {
                value = child.score;
                bestCol = col;
            }
            alpha = Math.max(alpha, value);
            if (alpha >= beta) break;
        }
        return { column: bestCol, score: value };
    } else {
        let value = Infinity;
        let bestCol = columns[0];
        const oppPlayer = opponentOf(aiPlayer);
        for (const col of columns) {
            const res = makeMove(board, col, oppPlayer);
            if (!res) continue;
            const { newBoard } = res;
            const child = minimax(newBoard, depth - 1, alpha, beta, true, aiPlayer);
            if (child.score < value) {
                value = child.score;
                bestCol = col;
            }
            beta = Math.min(beta, value);
            if (alpha >= beta) break;
        }
        return { column: bestCol, score: value };
    }
};

const getHardMove = (board: BoardState, player: 'player_1' | 'player_2'): number => {
    const win = findWinningMove(board, player);
    if (win !== null) return win;
    const block = findWinningMove(board, opponentOf(player));
    if (block !== null) return block;

    const DEPTH = 5;
    const result = minimax(board, DEPTH, -Infinity, Infinity, true, player);
    if (result.column === -1) {
        const avail = getAvailableColumns(board);
        return avail.length ? avail[0] : 0;
    }
    return result.column;
};

