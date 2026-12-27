import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { inspectDraw } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/draw.ts";

test("draw claims follow the active path including an intended third occurrence", () => {
    const root = structuredClone(defaultRootNode);
    const loop = ["Nf3", "Nf6", "Ng1", "Ng8"];
    const second = loop.reduce(addChildMove, root);
    const before = loop.slice(0, -1).reduce(addChildMove, second);
    assert.deepEqual(inspectDraw(before).candidates, ["Ng8"]);
    const third = addChildMove(before, "Ng8");
    assert.equal(inspectDraw(third).status, "claim");
    assert.equal(inspectDraw(addChildMove(before, "d5")).visits.length, 1);
    assert.equal(inspectDraw([...loop, ...loop].reduce(addChildMove, third)).status, "automatic");
});

test("halfmove clock excludes pawn moves and mate takes priority over 75 moves", () => {
    const node = structuredClone(defaultRootNode);
    node.state.fen = node.state.fen.replace("0 1", "99 60");
    assert.deepEqual(inspectDraw(node).candidates.sort(), ["Na3", "Nc3", "Nf3", "Nh3"]);
    node.state.fen = "7k/6Q1/6K1/8/8/8/8/8 b - - 150 80";
    assert.equal(inspectDraw(node).status, "mate");
});
