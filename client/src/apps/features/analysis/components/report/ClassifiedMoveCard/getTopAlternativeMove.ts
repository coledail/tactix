import { Chess } from "chess.js";
import { Classification } from "shared/constants/Classification";
import { classicalDepth } from "shared/lib/reporter/classification/brilliant";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";

export function getTopAlternativeMove({ parent, state }: StateTreeNode) {
    if (!parent) return;

    const { fen, engineLines, stockfish10 } = parent.state;
    const brilliant = state.classification == Classification.BRILLIANT;
    if (brilliant && stockfish10?.depth != classicalDepth) return;

    const candidate = brilliant ? stockfish10?.move : getTopEngineLine(engineLines)?.moves[0];
    if (!candidate?.uci || candidate.uci == state.move?.uci) return;

    try {
        const move = new Chess(fen).move(candidate.uci);
        if (brilliant && (move.lan != candidate.uci || move.san != candidate.san)) return;
        if (move.san != state.move?.san) return move;
    } catch {
        return;
    }
}
