import type {CellValue, Position} from '../../types/game';
import './Cell.css';

interface CellProps {
    value: CellValue;
    position: Position;
    isWinning: boolean;
    onClick: (col: number) => void;
    rowIndex: number;
    colIndex: number;
    dropping?: boolean;
}

export function Cell({value, isWinning, onClick, colIndex, dropping} : CellProps) {
    const getPlayerClass = (player: CellValue) => {
        switch (player) {
            case 'player_1': return 'player-1';
            case 'player_2': return 'player-2';
            default: return '';
        }
    };

    return (
        <div
            className={`cell ${getPlayerClass(value)} ${isWinning ? 'winning' : ''}`}
            onClick={() => onClick(colIndex)}
        >
            <div className="hole">
                <div
                    className="disc"
                        style={dropping
                            ? { 
                                opacity: 0,
                                visibility: 'hidden',
                                transition: 'none'
                            }
                            : undefined}
                ></div>
            </div>
        </div>
    );
}
