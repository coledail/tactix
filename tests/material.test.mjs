import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { material, exchanges } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/material.ts";

test("material changes follow the selected variation, including capture promotions", () => {
    const root = structuredClone(defaultRootNode);
    assert.deepEqual(material(root.state.fen), { white: 39, black: 39, balance: 0 });
    root.state.fen = "1r5k/P7/8/8/8/8/8/4K3 w - - 0 1";
    addChildMove(root, "axb8=Q+");
    const knight = addChildMove(root, "axb8=N");
    assert.deepEqual(exchanges(knight).map(row => row.balance), [-4, 3]);
    assert.deepEqual(exchanges(root).map(row => row.balance), [-4, 9]);
});
