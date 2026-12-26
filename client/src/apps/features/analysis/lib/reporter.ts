import type AnalysisOptions from "shared/lib/reporter/types/AnalysisOptions";
import type { GameAnalysis } from "shared/types/game/GameAnalysis";
import {
    type StateTreeNode,
    serializeNode,
    deserializeNode,
    getNodeChain
} from "shared/types/game/position/StateTreeNode";
import { assetRoot } from "@/lib/assets";
import { compareWinningIdeas } from "./brilliant";

export async function analyzeStateTree(
    rootNode: StateTreeNode,
    options?: AnalysisOptions
): Promise<GameAnalysis> {
    // Grade an isolated snapshot with the same two-line evidence as comparison exports.
    const serialized = serializeNode(rootNode);
    if (options?.includeBrilliant ?? true) await compareWinningIdeas(serialized, assetRoot);

    const { getGameAnalysis } = await import("shared/lib/reporter/report");
    const report = getGameAnalysis(deserializeNode(serialized), options);

    // Restore the full cache, including variations and lines received during analysis.
    const lines = new Map(getNodeChain(rootNode, true).map(node => [node.id, node.state.engineLines]));
    for (const node of getNodeChain(report.stateTree, true)) {
        node.state.engineLines = lines.get(node.id) ?? [];
    }
    return report;
}

export async function analyzeNode(
    node: StateTreeNode,
    options?: AnalysisOptions
): Promise<StateTreeNode | undefined> {
    if (!node.parent) return;
    const parent = { ...node.parent, children: [{ ...node, children: [] }] };
    const report = await analyzeStateTree(parent, options);
    return report.stateTree.children[0];
}
