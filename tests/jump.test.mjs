import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { jumpTargets } from "../client/src/components/chess/StateTreeTraverser/jump.ts";

test("jump by number preserves the active variation, side and FEN move offset", () => {
    const root = structuredClone(defaultRootNode);
    root.state.fen = root.state.fen.replace(" w KQkq - 0 1", " b KQkq - 0 27");
    addChildMove(root, "e5");
    const d5 = addChildMove(root, "d5");
    const c4 = addChildMove(d5, "c4");
    const c6 = addChildMove(c4, "c6");
    assert.deepEqual(jumpTargets(d5, "28"), [c4, c6]);
    assert.deepEqual(jumpTargets(c6, "27..."), [d5]);
    assert.deepEqual(jumpTargets(c6, "27."), []);
    assert.deepEqual(jumpTargets(c6, "28…"), [c6]);
    assert.deepEqual(jumpTargets(root, "foo"), []);
});
