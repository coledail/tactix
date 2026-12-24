import { StatusCodes } from "http-status-codes";
import { clone } from "lodash-es";

import AnalysisOptions from "shared/lib/reporter/types/AnalysisOptions";
import {
    GameAnalysis
} from "shared/types/game/GameAnalysis";
import {
    StateTreeNode,
    serializeNode,
    deserializeNode
} from "shared/types/game/position/StateTreeNode";
import { assetRoot } from "@/lib/assets";
import { compareWinningIdeas } from "./brilliant";
import APIResponse from "@/types/APIResponse";

export async function analyzeStateTree(
    rootNode: StateTreeNode,
    options?: AnalysisOptions
): APIResponse<{ gameAnalysis: GameAnalysis }> {
    const serialized = serializeNode(rootNode);
    const brilliant = options?.includeBrilliant ?? true;
    if (brilliant) await compareWinningIdeas(serialized, assetRoot);

    {
        // Mirror the server's two-line payload and keep the UI's full line cache.
        const { getGameAnalysis } = await import("shared/lib/reporter/report");
        const root = deserializeNode(serialized);
        const report = getGameAnalysis(root, options);
        return {
            status: StatusCodes.OK,
            gameAnalysis: {
                ...report,
                stateTree: deserializeNode(serializeNode(report.stateTree), rootNode)
            }
        };
    }

}

export async function analyzeNode(
    node: StateTreeNode,
    options?: AnalysisOptions
): APIResponse<{ node: StateTreeNode }> {
    if (!node.parent)
        return { status: StatusCodes.BAD_REQUEST };

    const childlessNode = clone(node);
    childlessNode.children = [];

    const parentNode = clone(node.parent);
    parentNode.children = [childlessNode];

    const reportResult = await analyzeStateTree(parentNode, options);
    const analyzedNode = reportResult.gameAnalysis?.stateTree.children.at(0);

    return {
        status: reportResult.status,
        node: analyzedNode
    };
}
