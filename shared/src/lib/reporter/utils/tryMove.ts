import type { Chess } from "chess.js";
import type { RawMove } from "../types/RawMove";

// chess.js uses a plain Error for illegal moves, including simulated captures.
export function tryMove(board: Chess, move: string | RawMove) {
    try {
        return board.move(move);
    } catch (error) {
        if (error instanceof Error && error.message.startsWith("Invalid move: ")) return;
        throw error;
    }
}
