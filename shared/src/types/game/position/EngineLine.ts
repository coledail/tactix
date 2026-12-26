import z from "zod";
import { Chess } from "chess.js";
import { maxBy } from "lodash-es";

import EngineVersion from "@/constants/EngineVersion";
import { evaluationSchema } from "./Evaluation";
import { moveSchema } from "./Move";

export const engineLineSchema = z.object({
    evaluation: evaluationSchema,
    source: z.enum(EngineVersion),
    depth: z.number(),
    index: z.number(),
    moves: z.array(moveSchema)
});

export type EngineLine = z.infer<typeof engineLineSchema>;

export function isEngineLineEqual(line: EngineLine, other: EngineLine) {
    return (
        line.depth == other.depth
        && line.index == other.index
        && line.source == other.source
    );
}

/**
 * @description Finds an engine line in a list of lines that is the same
 * as the reference line but has a specified index.
 */
export function getLineGroupSibling(
    lines: EngineLine[],
    referenceLine: EngineLine,
    index: number
) {
    return lines.find(line => (
        line.depth == referenceLine.depth
        && line.source == referenceLine.source
        && line.index == index
    ));
}

/**
 * @description Returns the line with the highest depth and lowest index.
 */
export function getTopEngineLine(lines: EngineLine[]) {
    return maxBy(lines, line => line.depth - line.index);
}

/**
 * @description Returns the best set of engine lines that meet all given
 * criteria, or null if any of the criteria cannot be met. Regardless of
 * target source, Lichess cloud lines will be returned if found. Returned
 * lines are NOT copied!
 */
export function pickEngineLines(
    fen: string,
    lines: EngineLine[],
    targets?: {
        count?: number;
        legalMoves?: number;
        depth?: number;
        source?: EngineVersion;
    }
) {
    const { count, depth = 0, source, legalMoves } = targets ?? {};
    // Even mate and stalemate have a single depth-zero evaluation.
    const limit = count && count > 1
        ? Math.min(count, Math.max(legalMoves ?? new Chess(fen).moves().length, 1))
        : count;

    // Keep enum order for ties, including the cloud preference.
    const sources = Object.values(EngineVersion).filter(version =>
        !source || version === source || version === EngineVersion.LICHESS_CLOUD
    );
    const byDepth = new Map<number, EngineLine[]>();
    for (const line of lines) {
        if (line.depth < depth && line.depth !== 0) continue;
        const group = byDepth.get(line.depth);
        if (group) group.push(line);
        else byDepth.set(line.depth, [line]);
    }

    for (const level of [...byDepth.keys()].sort((a, b) => b - a)) {
        const group = byDepth.get(level)!;
        let best: EngineLine[] = [];
        for (const version of sources) {
            const set: EngineLine[] = [];
            // MultiPV ranks must be contiguous and from the same search.
            while (!limit || set.length < limit) {
                const next = group.find(line => line.source === version && line.index === set.length + 1);
                if (!next) break;
                set.push(next);
            }
            if (limit && set.length >= limit) return set;
            if (set.length > best.length) best = set;
        }
        if (!limit) return best;
    }
    return null;
}
