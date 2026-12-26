import { GameAnalysis } from "@/types/game/GameAnalysis";
import { StateTreeNode, getNodeChain } from "@/types/game/position/StateTreeNode";
import AnalysisOptions from "./types/AnalysisOptions";
import { getOpeningName } from "./utils/opening";
import { estimatePerformance } from "./performance";
import { classify } from "./classify";

export function getGameAnalysis(
    rootNode: StateTreeNode,
    options?: AnalysisOptions
): GameAnalysis {
    const treeNodes = getNodeChain(rootNode);

    for (const node of treeNodes) {
        const { state } = node;
        // A rerun may have less evidence than the previous report.
        delete state.classification;
        delete state.trickyDetails;
        delete state.accuracy;

        try {
            state.opening = getOpeningName(state.fen);
            const result = classify(node, options);
            if (result.status == "unavailable") continue;

            state.classification = result.classification;
            state.accuracy = result.accuracy;
            if (result.trickyDetails) state.trickyDetails = result.trickyDetails;
        } catch (error) {
            console.error("Move classification failed", {
                nodeId: node.id, move: state.move?.san, fen: state.fen
            }, error);
        }
    }

    return {
        estimatedRatings: estimatePerformance(treeNodes),
        stateTree: rootNode
    };
}