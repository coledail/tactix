import { pieceValues } from "shared/constants/utils";

const pieces = ["p", "n", "b", "r", "q"] as const;
type Piece = typeof pieces[number];

// Compare by type so trades cancel even in a custom position or after promotion.
export function material(fen: string) {
    const counts = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    for (const symbol of fen.split(" ")[0]) {
        const piece = symbol.toLowerCase() as Piece;
        if (piece in counts) counts[piece] += symbol === piece ? -1 : 1;
    }
    const white: Piece[] = [], black: Piece[] = [];
    let balance = 0;
    for (const piece of pieces) {
        const count = counts[piece];
        balance += count * pieceValues[piece];
        const side = count > 0 ? white : black;
        for (let i = 0; i < Math.abs(count); i++) side.push(piece);
    }
    return { white, black, balance };
}
