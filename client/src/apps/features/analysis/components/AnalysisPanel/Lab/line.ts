import { Chess } from "chess.js";

export function previewLine(fen: string, input: string) {
    const board = new Chess(fen);
    const moves: string[] = [];
    for (const token of input.trim().split(/\s+/)) {
        const text = token.replace(/^\d+\.(?:\.\.)?/, "").replaceAll("0", "O").replace(/[!?]+$/, "");
        if (!text) continue;
        try {
            const move = /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(text)
                ? board.move({ from: text.slice(0, 2), to: text.slice(2, 4), promotion: text[4] })
                : board.move(text, { strict: true });
            if (move.san === "--") return { moves, error: token };
            moves.push(move.san);
        } catch {
            return { moves, error: token };
        }
    }
    return { moves, error: undefined };
}
