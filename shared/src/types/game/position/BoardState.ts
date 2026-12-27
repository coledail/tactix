import z from "zod";

import { engineLineSchema } from "./EngineLine";
import { moveSchema } from "./Move";
import { Classification } from "@/constants/Classification";
import PieceColour from "@/constants/PieceColour";

export const boardStateSchema = z.object({
    fen: z.string(),
    note: z.string().max(4000).optional(),
    move: moveSchema.optional(),
    moveColour: z.enum(PieceColour).optional(),
    engineLines: z.array(engineLineSchema),
    // Keep the shallow comparison out of the evaluation bar and accuracy math.
    stockfish10: z.object({ depth: z.number().int(), move: moveSchema }).optional(),
    classification: z.enum(Classification).optional(),
    trickyDetails: z.object({
        original: z.enum([
            Classification.BEST, Classification.EXCELLENT,
            Classification.OKAY, Classification.INACCURACY
        ]),
        motif: z.enum(["fork", "forkThreat", "mate", "sacrifice"]).optional(),
        followUp: z.string().optional(),
        responseGap: z.number().min(0).max(1),
        bestDefense: z.string()
    }).optional(),
    accuracy: z.number().optional(),
    opening: z.string().optional()
});

export type BoardState = z.infer<typeof boardStateSchema>;
