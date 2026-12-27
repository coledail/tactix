import type { PieceSymbol } from "chess.js";
import { pieceValues } from "shared/constants/utils";

export function material(fen: string) {
    let white = 0, black = 0;
    for (const symbol of fen.split(" ")[0]) {
        const piece = symbol.toLowerCase() as PieceSymbol;
        const value = pieceValues[piece];
        if (!Number.isFinite(value)) continue;
        if (symbol === piece) black += value;
        else white += value;
    }
    return { white, black, balance: white - black };
}
