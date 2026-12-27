import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { Chess } from "chess.js";
import { assessAttempt, drillPositions } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/drills.ts";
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

test("retries grade strong alternatives without rejecting unsearched or stale candidates", () => {
    const root = structuredClone(defaultRootNode);
    const line = (uci, index, value, depth = 12) => ({
        depth, index, moves: [{ uci }], evaluation: { type: "centipawn", value }
    });
    root.state.engineLines = [line("e2e4", 1, 40), line("d2d4", 2, 30), line("f2f3", 3, -100),
        line("c2c4", 2, 5, 9)];
    assert.equal(assessAttempt(root, new Chess().move("d4")), true);
    assert.equal(assessAttempt(root, new Chess().move("f3")), false);
    assert.equal(assessAttempt(root, new Chess().move("c4")), undefined);
    assert.equal(assessAttempt(root, new Chess().move("a4")), undefined);
});
