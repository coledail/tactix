import { Chess } from "chess.js";
import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";

export function matePuzzle(position: StateTreeNode) {
    const board = new Chess(position.state.fen);
    const answers = board.moves().filter(move => move.endsWith("#"));
    if (!answers.length) return;
    const played = position.children[0]?.state.move?.san;
    return {
        position,
        answers,
        turn: board.turn(),
        number: board.moveNumber(),
        missed: !!played && !answers.includes(played)
    };
}

export type MatePuzzle = NonNullable<ReturnType<typeof matePuzzle>>;
