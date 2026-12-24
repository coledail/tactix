import { Chess, Move, KING, PAWN } from "chess.js";

import { Classification } from "@/constants/Classification";
import { adaptPieceColour, flipPieceColour } from "@/constants/PieceColour";
import { pieceValues } from "@/constants/utils";
import { setFenTurn } from "@/lib/utils/chess";
import { BoardState } from "@/types/game/position/BoardState";
import { ExtractedCurrentNode, ExtractedPreviousNode } from "../types/ExtractedNode";
import { getExpectedPointsLoss } from "../expectedPoints";
import { defendedFork, knightForks } from "../utils/knightFork";
import { getUnsafePieces } from "../utils/pieceSafety";
import { isRoutineMove } from "./trickyPolicy";

type Evidence = NonNullable<BoardState["trickyDetails"]>;
type Motif = NonNullable<Evidence["motif"]>;

// Identify newly offered material and threats made by the played move.
function motifs(before: Chess, after: Chess, move: Move): Set<Motif> {
    const found = new Set<Motif>();
    const mover = adaptPieceColour(move.color);
    const enemy = flipPieceColour(move.color);
    const targets = after.board().flat().filter(piece =>
        piece && piece.color == enemy
        && after.attackers(piece.square, move.color).includes(move.to)
        && (piece.type == KING || pieceValues[piece.type] > pieceValues[move.piece]
            || (piece.type != PAWN && !after.isAttacked(piece.square, enemy)))
    );

    // A checked opponent cannot pass. For quiet moves, also verify captures
    // are legal so a pinned attacker cannot create a fictitious fork.
    if (after.isCheck()) {
        if (targets.length >= 2) found.add("fork");
    } else {
        const attacking = new Chess(setFenTurn(after.fen(), mover));
        if (targets.length >= 2) {
            const captures = attacking.moves({ square: move.to, verbose: true });
            if (targets.filter(piece => captures.some(m => m.to == piece?.square)).length >= 2)
                found.add("fork");
        }
        if (attacking.moves().some(san => san.endsWith("#"))
            && !before.moves().some(san => san.endsWith("#"))) found.add("mate");
    }

    const exposed = getUnsafePieces(after, mover, move);
    if (exposed.length) {
        const alreadyExposed = getUnsafePieces(before, mover);
        if (exposed.some(piece => !alreadyExposed.some(old =>
            old.square == (piece.square == move.to ? move.from : piece.square)
        ))) found.add("sacrifice");
    }
    return found;
}

export function trickyEvidence(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode,
    original: Evidence["original"]
): Evidence | undefined {
    const move = current.playedMove;
    // Real-time reports include just the parent and child. Parent SAN still
    // identifies the last capture, even when there is no grandparent.
    const last = previous.state.move;
    if (isRoutineMove(move, last?.san.includes("x") ? last.uci.slice(2, 4) : undefined))
        return;

    const defense = current.topMove;
    const alternative = current.secondTopMove;
    const second = current.secondTopLine;
    if (!defense || !alternative || !second || defense.san == alternative.san
        || current.topLine.index != 1 || current.topLine.depth <= 0
        || current.board.fen() != move.after
        || (current.subjectiveEvaluation.type == "mate"
            && current.subjectiveEvaluation.value < 0)) return;

    // extractNode already requires both replies to have the same depth and source.
    const responseGap = getExpectedPointsLoss(
        current.evaluation, second.evaluation, adaptPieceColour(defense.color)
    );
    const evidence = { original, responseGap, bestDefense: defense.san };
    const fork = previous.evaluation.type == "centipawn" && current.evaluation.type == "centipawn"
        && defendedFork(current.board, move, defense, alternative);
    if (fork) {
        const bestBoard = new Chess(previous.topMove.after);
        if (!knightForks(bestBoard, previous.topMove).length
            && !motifs(previous.board, bestBoard, previous.topMove).has("fork")) {
            return { ...evidence, motif: "forkThreat", followUp: fork.san };
        }
    }

    // Only the verified fork threat can override a near-tie graded Best.
    if (original == Classification.BEST) return;
    if (responseGap < 0.04) return evidence;
    const ideas = motifs(previous.board, current.board, move);
    let motif: Motif | undefined;
    if (ideas.size) {
        const bestBoard = new Chess(previous.topMove.after);
        const bestIdeas = motifs(previous.board, bestBoard, previous.topMove);
        motif = [...ideas].find(idea => !bestIdeas.has(idea));
    }
    return { ...evidence, motif };
}
