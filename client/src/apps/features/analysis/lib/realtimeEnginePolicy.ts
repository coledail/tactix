import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";

export function shouldPauseRealtimeEngine(
    reportTab: boolean,
    busy: boolean,
    node: StateTreeNode
) {
    // The report can reuse its mainline evaluations, but variations and new
    // moves (including extensions of the mainline) need live analysis.
    return busy || (
        reportTab
        && node.mainline
        && (!node.state.move || !!node.state.classification)
    );
}

export function needsCachedClassification(node: StateTreeNode) {
    return !!node.parent && !node.state.classification && node.state.engineLines.length > 0;
}
