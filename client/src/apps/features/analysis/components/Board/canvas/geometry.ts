import type { Square } from "chess.js";

// Canvas coordinates are measured in squares, starting at the top left.
const squares = Array.from({ length: 64 }, (_, i) =>
    ("abcdefgh"[i % 8] + (8 - Math.floor(i / 8))) as Square
);

export function squareAt(x: number, y: number, flipped: boolean) {
    if (x < 0 || y < 0 || x >= 8 || y >= 8) return;
    const index = Math.floor(y) * 8 + Math.floor(x);
    return squares[flipped ? 63 - index : index];
}

export function file(square: Square, flipped: boolean) {
    const index = square.charCodeAt(0) - 97;
    return flipped ? 7 - index : index;
}

export function row(square: Square, flipped: boolean) {
    const rank = Number(square[1]);
    return flipped ? rank - 1 : 8 - rank;
}

export const choices = ["q", "r", "b", "n"] as const;

export function choiceSquare(to: Square, index: number) {
    return (to[0] + (to[1] === "8" ? 8 - index : 1 + index)) as Square;
}
