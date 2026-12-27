import z from "zod";
import { validateFen, Chess } from "chess.js";
import { uniqueId } from "lodash-es";
import { analyzedGameSchema, AnalyzedGame, SerializedAnalyzedGame } from "../types/game/AnalyzedGame";
import { estimatePerformance } from "./reporter/performance";
import { deserializeNode, getNodeChain, serializeNode, StateTreeNode, SerializedStateTreeNode } from "../types/game/position/StateTreeNode";

const reviewSchema = z.object({ source: z.string(), labels: z.record(z.string(), z.string()) });
const archiveSchema = z.object({
    format: z.literal("tactix-analysis-1"),
    id: z.string().min(1),
    savedAt: z.iso.datetime(),
    game: analyzedGameSchema,
    example: z.literal(true).optional(),
    review: reviewSchema.optional(),
    analysisSettings: z.record(z.string(), z.unknown()).optional()
});

export type ArchiveRecord = Omit<z.infer<typeof archiveSchema>, "game"> & { game: SerializedAnalyzedGame };

export function makeArchiveRecord(game: AnalyzedGame, id: string, review?: ArchiveRecord["review"],
    analysisSettings?: ArchiveRecord["analysisSettings"]): ArchiveRecord {
    return {
        format: "tactix-analysis-1", id, savedAt: new Date().toISOString(),
        game: { ...game, stateTree: serializeNode(game.stateTree, false) },
        review, analysisSettings
    };
}

// Validate external files before storing or rendering them. Reject invalid positions,
// duplicate node IDs and inconsistent move trees; never trust imported parent links.
export function parseArchiveRecord(value: unknown): ArchiveRecord {
    const record = archiveSchema.parse(value);
    const ids = new Set<string>();
    function verify(node: StateTreeNode, parent?: StateTreeNode): SerializedStateTreeNode {
        const { parent: storedParent, children, ...rest } = node;
        if (storedParent || ids.has(node.id) || !validateFen(node.state.fen).ok)
            throw new Error("Invalid archive position.");
        ids.add(node.id);
        if (parent) {
            if (!node.state.move) throw new Error("Missing move.");
            const board = new Chess(parent.state.fen);
            const move = board.move(node.state.move.san);
            if (move.after !== node.state.fen || move.lan !== node.state.move.uci
                || node.state.moveColour !== (move.color === "w" ? "white" : "black"))
                throw new Error("Inconsistent archive move.");
        }
        return { ...rest, children: children.map(child => verify(child, node)) };
    }
    if (record.game.initialPosition !== record.game.stateTree.state.fen)
        throw new Error("Invalid initial position.");
    return { ...record, game: { ...record.game, stateTree: verify(record.game.stateTree) } };
}

// Allocate new session-local IDs to avoid collisions when adding new variations.
export function restoreArchiveRecord(record: ArchiveRecord) {
    const tree = deserializeNode(structuredClone(record.game.stateTree));
    const labels: Record<string, string> = {};
    const stack = [tree];
    while (stack.length) {
        const node = stack.pop()!;
        const label = record.review?.labels[node.id];
        node.id = uniqueId("archive-");
        if (label) labels[node.id] = label;
        stack.push(...node.children);
    }
    return {
        // Older reports saved fixed placeholders. Use the stored analysis without running the engine.
        game: { ...record.game, stateTree: tree, estimatedRatings: estimatePerformance(getNodeChain(tree)) },
        review: record.review && { source: record.review.source, labels }
    };
}
