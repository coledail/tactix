import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { drillPositions } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/drills.ts";
import { getTopAlternativeMove } from "../client/src/apps/features/analysis/components/report/ClassifiedMoveCard/getTopAlternativeMove.ts";

test("drills start before a graded error and require a legal different engine move", () => {
    const root = structuredClone(defaultRootNode);
    const f3 = addChildMove(root, "f3");
    const e5 = addChildMove(f3, "e5");
    e5.state.classification = "mistake";
    const alternative = { depth: 10, index: 1, moves: [{ uci: "d7d5" }] };
    root.state.engineLines = [{ ...alternative, moves: [{ uci: "e2e4" }] }];
    f3.state.engineLines = [alternative];
    const drills = drillPositions(root, getTopAlternativeMove);
    assert.equal(drills.length, 1);
    assert.equal(drills[0].position, f3);
    assert.equal(drills[0].answer.san, "d5");
    assert.equal(drills[0].turn, "b");
    for (const uci of ["e7e5", "a1a8"]) {
        alternative.moves[0].uci = uci;
        assert.deepEqual(drillPositions(root, getTopAlternativeMove), []);
    }
});
