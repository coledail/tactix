import express, { Router } from "express";
import { StatusCodes } from "http-status-codes";

import {
    SerializedStateTreeNode,
    serializeNode,
    deserializeNode,
    stateTreeNodeSchema
} from "shared/types/game/position/StateTreeNode";
import { getGameAnalysis } from "shared/lib/reporter/report";
import analysisAuthenticator from "@/lib/security/analysis";

const path = "/analysis/analyze";

const router = Router();

function parseRating(input: unknown) {
    if (typeof input != "string" || !/^\d{1,4}$/.test(input)) return;
    const value = Number(input);
    return value > 0 && value <= 4000 ? value : undefined;
}

router.use(path,
    analysisAuthenticator,
    express.json({ limit: "1mb" })
);

router.post(path, async (req, res) => {
    const serializedStateTree: SerializedStateTreeNode = req.body;

    if (!stateTreeNodeSchema.safeParse(serializedStateTree).success)
        return res.sendStatus(StatusCodes.BAD_REQUEST);

    const stateTree = deserializeNode(serializedStateTree);

    try {
        const gameAnalysis = getGameAnalysis(stateTree, {
            includeBrilliant: req.query.brilliant == "true",
            includeCritical: req.query.critical == "true",
            includeTricky: req.query.tricky == "true",
            ratings: {
                white: parseRating(req.query.whiteRating),
                black: parseRating(req.query.blackRating)
            },
            includeTheory: req.query.theory == "true"
        });

        res.json({
            ...gameAnalysis,
            stateTree: serializeNode(gameAnalysis.stateTree)
        });
    } catch {
        res.sendStatus(StatusCodes.INTERNAL_SERVER_ERROR);
    }
});

export default router;