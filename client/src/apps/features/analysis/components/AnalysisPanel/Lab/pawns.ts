import { Chess, type Color } from "chess.js";

export function pawnStructure(fen: string) {
    const board = new Chess(fen);
    const pawns = board.board().flat().flatMap(piece => piece?.type === "p" ? [{
        color: piece.color, square: piece.square,
        file: piece.square.charCodeAt(0), rank: Number(piece.square[1])
    }] : []);

    function inspect(side: Color) {
        const own = pawns.filter(p => p.color === side);
        const files = new Set(own.map(p => p.file));
        return {
            islands: [...files].filter(file => !files.has(file - 1)).length,
            isolated: own.filter(p => !files.has(p.file - 1) && !files.has(p.file + 1)),
            doubled: own.filter(p => own.some(other => other !== p && other.file === p.file)),
            // Count only the front pawn of a doubled pair as a passer.
            passed: own.filter(p => !pawns.some(other =>
                (other.color === side ? other.file === p.file : Math.abs(other.file - p.file) <= 1)
                && (side === "w" ? other.rank > p.rank : other.rank < p.rank)
            )),
            protected: own.filter(p => board.attackers(p.square, side).some(square => board.get(square)?.type === "p"))
        };
    }

    const open = [..."abcdefgh"].filter(file => !pawns.some(p => p.square[0] === file));
    return { white: inspect("w"), black: inspect("b"), open };
}
