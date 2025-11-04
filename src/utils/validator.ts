import type {Position, ValidatorResult} from "../types/game";
import {checkDraw, checkWinner, COLS, createEmptyBoard, makeMove, ROWS} from "./gameLogic.ts";

export const validator = (moves: number[]): ValidatorResult => {
    const result: ValidatorResult = {};
    let board = createEmptyBoard();

    result['step_0'] = {
        player_1: [],
        player_2: [],
        board_state: 'waiting'
    };

    for (let step = 1; step <= moves.length; step++) {
        const currentMove = moves[step - 1];
        const currentPlayer = step % 2 === 1 ? 'player_1' : 'player_2';

        const moveResult = makeMove(board, currentMove, currentPlayer);
        if (!moveResult) {
            continue;
        }

        board = moveResult.newBoard;
        const row = moveResult.row;

        const player1Positions: Position[] = [];
        const player2Positions: Position[] = [];

        for (let internalRow = 0; internalRow < ROWS; internalRow++) {
            for (let x = 0; x < COLS; x++) {
                if (board[internalRow][x] === 'player_1') {
                    player1Positions.push([internalRow, x]);
                } else if (board[internalRow][x] === 'player_2') {
                    player2Positions.push([internalRow, x]);
                }
            }
        }

        const winningPositions = checkWinner(board, row, currentMove, currentPlayer);
        const isDraw = checkDraw(board);

        type StepResult = ValidatorResult[string];
        const stepResult: StepResult = {
            player_1: player1Positions,
            player_2: player2Positions,
            board_state: 'pending'
        };

        if (winningPositions) {
            stepResult.board_state = 'win';
            stepResult.winner = {
                who: currentPlayer,
                positions: winningPositions.map(pos => [pos[0], pos[1]])
            };
        } else if (isDraw) {
            stepResult.board_state = 'draw';
        }

        result[`step_${step}`] = stepResult;

        if (winningPositions || isDraw) {
            break;
        }
    }

    return result;
};
