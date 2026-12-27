import { getExpectedPoints } from "shared/lib/reporter/expectedPoints";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import { getNodeChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";

function score(node: StateTreeNode) {
    const evaluation = getTopEngineLine(node.state.engineLines)?.evaluation;
    if (!evaluation) return;
    const mover = node.state.moveColour;
    return Math.round(100 * getExpectedPoints(evaluation, mover ? { moveColour: mover } : undefined));
}

export function biggestSwings(root: StateTreeNode) {
    const moments = [];
    for (const node of getNodeChain(root)) {
        const parent = node.parent;
        if (!parent || !node.state.classification) continue;
        const before = score(parent);
        const after = score(node);
        if (before === undefined || after === undefined) continue;
        const change = Math.abs(after - before);
        // Skip small fluctuations so quiet games don't get artificial turning points.
        if (change < 5) continue;
        const [, side, , , , number] = parent.state.fen.split(" ");
        const label = number + (side === "w" ? "." : "…") + node.state.move?.san;
        moments.push({ node, parent, label, before, after, change });
    }
    return moments.sort((a, b) => b.change - a.change).slice(0, 3);
}
