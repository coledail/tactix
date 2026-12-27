import { Classification } from "shared/constants/Classification";
import { getNodeChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";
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
