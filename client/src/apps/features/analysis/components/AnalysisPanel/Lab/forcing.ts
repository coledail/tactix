import { Chess } from "chess.js";

export function forcingMoves(fen: string) {
    return new Chess(fen).moves({ verbose: true })
        .filter(move => move.captured || move.promotion || /[+#]$/.test(move.san))
        .map(move => ({
            san: move.san,
            replies: new Chess(move.after).moves()
        }))
        .sort((a, b) => a.replies.length - b.replies.length);
}
