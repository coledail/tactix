import { Classification } from "@/constants/Classification";
import { getLineGroupSibling, getTopEngineLine } from "@/types/game/position/EngineLine";
import { StateTreeNode } from "@/types/game/position/StateTreeNode";
import { getExpectedPoints, getExpectedPointsLoss } from "./expectedPoints";

// Single-game heuristic, not calibrated to a rating pool. Like Lichess accuracy
// (https://github.com/lichess-org/lila/blob/master/modules/analyse/src/main/AccuracyPercent.scala),
// weight the evidence in win-probability space, using the choices before each move.
export function estimatePerformance(nodes: StateTreeNode[]) {
    const scores = {
        white: { total: 0, weight: 0 },
        black: { total: 0, weight: 0 }
    };

    for (const { parent, state } of nodes) {
        const { moveColour, accuracy, classification } = state;
        if (!parent || !moveColour || !classification || state.opening
            || classification == Classification.THEORY || classification == Classification.FORCED
            || accuracy == undefined || !Number.isFinite(accuracy)) continue;

        const lines = parent.state.engineLines;
        const best = getTopEngineLine(lines);
        const after = getTopEngineLine(state.engineLines);
        if (best?.index != 1 || after?.index != 1
            || !Number.isFinite(best.evaluation?.value)
            || !Number.isFinite(after.evaluation?.value)) continue;

        // Routine conversions and already-lost positions provide less evidence.
        // Weight peaks at equality and falls to zero for forced mates.
        const p = getExpectedPoints(best.evaluation, { moveColour });
        const weight = 4 * p * (1 - p);

        // Credit finding a unique good move. Cap at the Critical threshold
        // (10 percentage points) so a single large gap cannot dominate.
        const second = getLineGroupSibling(lines, best, 2);
        const firstMove = best.moves[0]?.uci;
        const gap = firstMove && firstMove == state.move?.uci
            && second?.moves[0] && second.moves[0].uci != firstMove
            && Number.isFinite(second.evaluation?.value)
            ? getExpectedPointsLoss(best.evaluation, second.evaluation, moveColour)
            : 0;
        const score = scores[moveColour];
        score.total += weight * (Math.max(0, accuracy) + 5 * Math.min(1, gap / 0.1));
        score.weight += weight;
    }

    function estimate({ total, weight }: typeof scores.white) {
        if (weight < 6) return undefined;
        // Shrink small samples toward 80% (1500) with four neutral decisions.
        // Each additional accuracy point is worth 50 rating points.
        const rating = 1500 + 50 * (total - 80 * weight) / (weight + 4);
        return Math.max(400, Math.min(2800, Math.round(rating / 50) * 50));
    }

    return { white: estimate(scores.white), black: estimate(scores.black) };
}
