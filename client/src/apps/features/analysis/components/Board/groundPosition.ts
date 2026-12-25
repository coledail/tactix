import { Chess } from "chess.js";
import type { Color, Dests } from "@lichess-org/chessground/types";

// Generate legal moves once per position. Promotions share one target
// on the board but retain all four choices for the picker.
export function groundPosition(fen: string) {
    const game = new Chess(fen);
    const color: Color = game.turn() === "w" ? "white" : "black";
    const moves = game.moves({ verbose: true });
    const dests: Dests = new Map();
    for (const { from, to } of moves) {
        const targets = dests.get(from);
        if (!targets) dests.set(from, [to]);
        else if (!targets.includes(to)) targets.push(to);
    }
    return { color, moves, dests };
}
