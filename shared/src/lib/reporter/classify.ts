import ReportOptions from "./types/AnalysisOptions";
import type { BoardState } from "@/types/game/position/BoardState";
import type { ExtractedCurrentNode, ExtractedPreviousNode } from "./types/ExtractedNode";
import { getMoveAccuracy } from "./accuracy";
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

interface MoveGrade {
    classification: Classification;
    trickyDetails?: BoardState["trickyDetails"];
}

type ClassificationResult =
    | { status: "unavailable"; reason: "root" | "incomplete" }
    | ({ status: "classified"; accuracy: number } & MoveGrade);

export function classify(
    node: StateTreeNode,
    options?: ReportOptions
): ClassificationResult {
    if (!node.parent) return { status: "unavailable", reason: "root" };

    const previous = extractPreviousStateTreeNode(node.parent);
    const current = extractCurrentStateTreeNode(node);
    if (!previous || !current) return { status: "unavailable", reason: "incomplete" };

    return {
        status: "classified",
        ...gradeMove(previous, current, options),
        accuracy: getMoveAccuracy(
            previous.evaluation,
            current.evaluation,
            adaptPieceColour(current.playedMove.color)
        )
    };
}

function gradeMove(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode,
    options?: ReportOptions
): MoveGrade {
    const opts = {
        includeBrilliant: true,
        includeCritical: true,
        includeTheory: true,
        includeTricky: true,
        ...options
    };

    // Consider forced classification
    if (previous.board.moves().length <= 1) {
        return { classification: Classification.FORCED };
    }

    // Consider theory classification
    const openingName = getOpeningName(current.state.fen);

    if (opts.includeTheory && openingName) {
        return { classification: Classification.THEORY };
    }

    // Short-circuit checkmates with best
    if (current.board.isCheckmate()) {
        return { classification: Classification.BEST };
    }

    const topMovePlayed = previous.topMove.san == current.playedMove.san;

    // Point loss classify
    let classification = topMovePlayed
        ? Classification.BEST
        : pointLossClassify(previous, current);

    // A winning idea missed by the classical engine takes priority over Critical.
    if (opts.includeBrilliant && topMovePlayed
        && considerBrilliantClassification(previous, current)) return { classification: Classification.BRILLIANT };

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
        const rating = opts.ratings?.[adaptPieceColour(current.playedMove.color)];
        if (evidence && qualifies(evidence, rating)) classification = Classification.TRICKY;
        return { classification, trickyDetails: evidence };
    }

    return { classification };
}
