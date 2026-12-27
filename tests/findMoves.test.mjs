import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { findMoves } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/findMoves.ts";

test("search covers UCI, SAN and side lines and respects Black starts", () => {
    const root = structuredClone(defaultRootNode);
    root.state.fen = root.state.fen.replace(" w KQkq - 0 1", " b KQkq - 0 27");
    const e5 = addChildMove(root, "e5");
    addChildMove(root, "c5");
    const capture = addChildMove(addChildMove(e5, "d4"), "exd4");
    assert.deepEqual(findMoves(root, "", "all").map(hit => hit.label),
        ["27…e5", "27…c5", "28.d4", "28…exd4"]);
    assert.deepEqual(findMoves(root, "E7E5", "all").map(hit => hit.node), [e5]);
    assert.deepEqual(findMoves(root, "d4", "capture").map(hit => hit.node), [capture]);
    assert.deepEqual(findMoves(root, "d4", "check"), []);
});
