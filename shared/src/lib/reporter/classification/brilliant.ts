import EngineVersion from "@/constants/EngineVersion";
import type { BoardState } from "@/types/game/position/BoardState";
import { getLineGroupSibling, getTopEngineLine } from "@/types/game/position/EngineLine";
import type Evaluation from "@/types/game/position/Evaluation";
import type { ExtractedPreviousNode, ExtractedCurrentNode } from "../types/ExtractedNode";

export const classicalDepth = 8;
const minimumDepth = 10;
const winningScore = 200;
const minimumGap = 100;

// All stored scores are White-relative. A mate distance isn't a pawn score.
function score(evaluation: Evaluation, sign: number) {
    const value = evaluation.value * sign;
    if (evaluation.type == "centipawn") return value;
    return value > 0 ? Infinity : value < 0 ? -Infinity : NaN;
}

// Used both to schedule the shallow search and to verify its evidence during replay.
export function isWinningIdea(before: BoardState, after: BoardState) {
    const best = getTopEngineLine(before.engineLines);
    const reply = getTopEngineLine(after.engineLines);
    if (!best || !reply || best.index != 1 || reply.index != 1
        || best.source == EngineVersion.LICHESS_CLOUD || reply.source != best.source
        || best.depth < minimumDepth || reply.depth < minimumDepth
        || !reply.moves[0] || !after.move || best.moves[0]?.uci != after.move.uci) return false;

    // If even the runner-up falls short, any different choice misses the win.
    const second = getLineGroupSibling(before.engineLines, best, 2);
    if (!second?.moves[0] || second.moves[0].uci == after.move.uci) return false;

    const sign = before.fen.includes(" w ") ? 1 : -1;
    const win = score(best.evaluation, sign);
    const alternative = score(second.evaluation, sign);
    return win >= winningScore && score(reply.evaluation, sign) >= winningScore
        && alternative < winningScore && win - alternative >= minimumGap;
}

export function considerBrilliantClassification(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode
) {
    const shallow = previous.state.stockfish10;
    if (!shallow || shallow.depth != classicalDepth
        || shallow.move.uci == current.playedMove.lan
        || !current.topMove || !previous.secondTopMove
        || previous.secondTopMove.lan == current.playedMove.lan
        || !isWinningIdea(previous.state, current.state)) return false;

    return previous.board.moves({ verbose: true }).some(move =>
        move.lan == shallow.move.uci && move.san == shallow.move.san
    );
}
