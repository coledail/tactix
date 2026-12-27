import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { material } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/material.ts";

test("material changes follow the selected variation, including capture promotions", () => {
    const root = structuredClone(defaultRootNode);
    assert.deepEqual(material(root.state.fen), { white: 39, black: 39, balance: 0 });
    root.state.fen = "1r5k/P7/8/8/8/8/8/4K3 w - - 0 1";
    const queen = addChildMove(root, "axb8=Q+");
    const knight = addChildMove(root, "axb8=N");
    assert.equal(material(root.state.fen).balance, -4);
    assert.equal(material(knight.state.fen).balance, 3);
    assert.equal(material(queen.state.fen).balance, 9);
});
