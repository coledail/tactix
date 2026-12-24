import ReportOptions from "./types/AnalysisOptions";
import { StateTreeNode } from "@/types/game/position/StateTreeNode";
import { adaptPieceColour } from "@/constants/PieceColour";
import { Classification } from "@/constants/Classification";
import {
    extractPreviousStateTreeNode,
    extractCurrentStateTreeNode
} from "./utils/extractNode";

import { getOpeningName } from "./utils/opening";
import { pointLossClassify } from "./classification/pointLoss";
import { considerBrilliantClassification } from "./classification/brilliant";
import { considerCriticalClassification } from "./classification/critical";
import { trickyEvidence } from "./classification/tricky";
import { qualifies } from "./classification/trickyPolicy";

export function classify(
    node: StateTreeNode,
    options?: ReportOptions
) {
    delete node.state.trickyDetails;
    if (!node.parent) {
        throw new Error("no parent node exists to compare with.");
    }

    const previous = extractPreviousStateTreeNode(node.parent);
    const current = extractCurrentStateTreeNode(node);

    if (!previous || !current) {
        throw new Error("information missing from current or previous node.");
    }

    const opts = {
        includeBrilliant: true,
        includeCritical: true,
        includeTheory: true,
        includeTricky: true,
        ...options
    };

    // Consider forced classification
    if (previous.board.moves().length <= 1) {
        return Classification.FORCED;
    }

    // Consider theory classification
    const openingName = getOpeningName(current.state.fen);

    if (opts.includeTheory && openingName) {
        return Classification.THEORY;
    }

    // Short-circuit checkmates with best
    if (current.board.isCheckmate()) {
        return Classification.BEST;
    }

    const topMovePlayed = previous.topMove.san == current.playedMove.san;

    // Point loss classify
    let classification = topMovePlayed
        ? Classification.BEST
        : pointLossClassify(previous, current);

    // A winning idea missed by the classical engine takes priority over Critical.
    if (opts.includeBrilliant && topMovePlayed
        && considerBrilliantClassification(previous, current)) return Classification.BRILLIANT;

    if (
        opts.includeCritical
        && topMovePlayed
        && considerCriticalClassification(previous, current)
    ) classification = Classification.CRITICAL;

    // A non-principal move can score Best when evaluations at adjacent
    // positions drift. Keep the engine's actual first choice protected.
    if (opts.includeTricky && !topMovePlayed && (
        classification == Classification.OKAY || classification == Classification.INACCURACY
        || classification == Classification.EXCELLENT || classification == Classification.BEST
    )) {
        const evidence = trickyEvidence(previous, current, classification);
        node.state.trickyDetails = evidence;
        const rating = opts.ratings?.[adaptPieceColour(current.playedMove.color)];
        if (evidence && qualifies(evidence, rating)) return Classification.TRICKY;
    }

    return classification;
}
