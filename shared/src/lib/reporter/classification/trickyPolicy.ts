// Experimental cutoffs, expressed in expected points. Keep these independent
// of move accuracy and of the normal point-loss classification.
export const defaultGap = 0.10;

export function requiredGap(rating?: number, baseline = defaultGap) {
    if (!rating || !Number.isFinite(rating) || rating <= 0) return baseline;
    if (rating < 1000) return (baseline * 100 - 2) / 100;
    if (rating >= 1800) return (baseline * 100 + 2) / 100;
    return baseline;
}

export function isRoutineMove(
    move: { from: string; to: string; color: string; captured?: string },
    lastCaptureDestination?: string
) {
    const retreat = (Number(move.to[1]) - Number(move.from[1]))
        * (move.color == "w" ? 1 : -1) < 0;
    return retreat || (!!move.captured && move.to == lastCaptureDestination);
}

export function qualifies(
    evidence: { responseGap: number; motif?: string; followUp?: string },
    rating?: number,
    baseline = defaultGap
) {
    // Two equally strong defenses can both be hard to find. These threats
    // have already been tested against every legal reply on the board.
    if (evidence.motif == "forkThreat") return !!evidence.followUp;
    return !!evidence.motif && evidence.responseGap >= requiredGap(rating, baseline);
}
