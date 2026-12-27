import { Chess, type Square } from "chess.js";
import { getNodeChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";

type Trail = {
    origin: Square;
    symbol: string;
    stops: { square: Square; node: StateTreeNode }[];
    capture?: StateTreeNode;
};

export function pieceTrails(root: StateTreeNode) {
    const board = new Chess(root.state.fen);
    const pieces = new Map<Square, Trail>();
    for (const piece of board.board().flat()) {
        if (!piece) continue;
        pieces.set(piece.square, {
            origin: piece.square,
            symbol: piece.color === "w" ? piece.type.toUpperCase() : piece.type,
            stops: [{ square: piece.square, node: root }]
        });
    }
    const trails = [...pieces.values()];

    function step(from: Square, to: Square, node: StateTreeNode) {
        const trail = pieces.get(from)!;
        trail.stops.push({ square: to, node });
        pieces.delete(from);
        pieces.set(to, trail);
    }

    for (const node of getNodeChain(root).slice(1)) {
        const move = board.move(node.state.move!.uci);
        if (move.captured) {
            const square = move.isEnPassant() ? (move.to[0] + move.from[1]) as Square : move.to;
            pieces.get(square)!.capture = node;
            pieces.delete(square);
        }
        // A promotion changes the role, but the pawn's journey continues.
        step(move.from, move.to, node);
        const rank = move.color === "w" ? "1" : "8";
        if (move.isKingsideCastle()) step(`h${rank}`, `f${rank}`, node);
        if (move.isQueensideCastle()) step(`a${rank}`, `d${rank}`, node);
    }
    return trails.sort((a, b) => b.stops.length - a.stops.length);
}
