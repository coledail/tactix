import { Classification } from "shared/constants/Classification";
import { getNodeChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";
import { pointLossClassify } from "shared/lib/reporter/classification/pointLoss";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import type { Move } from "chess.js";

const errors = [Classification.INACCURACY, Classification.MISTAKE, Classification.BLUNDER];

export function drillPositions(root: StateTreeNode, alternative: (node: StateTreeNode) => Move | undefined) {
    return getNodeChain(root).flatMap(node => {
        if (!node.parent || !node.state.classification || !errors.includes(node.state.classification)) return [];
        const answer = alternative(node);
        if (!answer) return [];
        const [, turn, , , , number] = node.parent.state.fen.split(" ");
        return [{ position: node.parent, answer, turn, number, grade: node.state.classification }];
    });
}

// Only compare alternatives from the same search. Missing lines are ungraded.
export function assessAttempt(position: StateTreeNode, move: Move) {
    const lines = position.state.engineLines;
    const best = getTopEngineLine(lines);
    if (!best) return;
    const line = lines.find(item => item.depth === best.depth && item.source === best.source
        && item.moves[0]?.uci === move.lan);
    if (!line) return;
    const { evaluation } = line;
    const grade = pointLossClassify(best, {
        playedMove: move, evaluation,
        subjectiveEvaluation: { ...evaluation, value: evaluation.value * (move.color === "w" ? 1 : -1) }
    });
    return grade === Classification.BEST || grade === Classification.EXCELLENT;
}
