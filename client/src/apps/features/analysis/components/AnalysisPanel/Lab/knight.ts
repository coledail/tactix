import { SQUARES, type Square } from "chess.js";

export function hops(from: Square) {
    return SQUARES.filter(to => {
        const dx = Math.abs(to.charCodeAt(0) - from.charCodeAt(0));
        const dy = Math.abs(Number(to[1]) - Number(from[1]));
        return dx * dy === 2;
    });
}

// Breadth-first distances from the goal also give a hint from any detour.
export function distances(target: Square) {
    const result = new Map<Square, number>([[target, 0]]);
    const queue = [target];
    for (const square of queue) {
        for (const next of hops(square)) {
            if (result.has(next)) continue;
            result.set(next, result.get(square)! + 1);
            queue.push(next);
        }
    }
    return result;
}
