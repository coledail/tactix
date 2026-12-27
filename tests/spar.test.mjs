import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { sparPosition } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/spar.ts";

test("sparring sends the current branch only and stops at mate or repetition", () => {
    const root = structuredClone(defaultRootNode);
    const mate = ["f3", "e5", "g4", "Qh4#"].reduce(addChildMove, root);
    assert.equal(sparPosition(mate).over, true);
    const e4 = addChildMove(root, "e4");
    assert.deepEqual(sparPosition(e4), { turn: "b", over: false, moves: ["e2e4"] });
    const loop = ["Nf3", "Nf6", "Ng1", "Ng8"];
    const claimable = [...loop, ...loop].reduce(addChildMove, root);
    assert.equal(sparPosition(claimable).over, false);
    assert.ok(sparPosition([...loop, ...loop].reduce(addChildMove, claimable)).over);
});
