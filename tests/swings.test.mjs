import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { biggestSwings } from "../client/src/apps/features/analysis/components/AnalysisPanel/GameReport/biggestSwings.ts";

test("turning points respect mate direction and exclude small swings and missing scores", () => {
    const root = structuredClone(defaultRootNode);
    const f3 = addChildMove(root, "f3");
    const e5 = addChildMove(f3, "e5");
    const g4 = addChildMove(e5, "g4");
    const mate = addChildMove(g4, "Qh4#");
    for (const node of [root, f3, g4, mate]) {
        node.state.classification = "best";
        node.state.engineLines = [{ depth: 10, index: 1, evaluation: {
            type: node === mate ? "mate" : "centipawn", value: node === f3 ? 5 : 0
        } }];
    }
    assert.deepEqual(biggestSwings(root).map(m => [m.label, m.before, m.after]), [["2…Qh4#", 50, 0]]);
});
