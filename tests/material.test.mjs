import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { material } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/material.ts";

test("material changes follow the selected variation, including capture promotions", () => {
    const root = structuredClone(defaultRootNode);
    assert.deepEqual(material(root.state.fen), { white: [], black: [], balance: 0 });
    root.state.fen = "1r5k/P7/8/8/8/8/8/4K3 w - - 0 1";
    const queen = addChildMove(root, "axb8=Q+");
    const knight = addChildMove(root, "axb8=N");
    assert.equal(material(root.state.fen).balance, -4);
    assert.equal(material(knight.state.fen).balance, 3);
    assert.equal(material(queen.state.fen).balance, 9);
});

test("material shows unmatched pieces on each side and only their net value", () => {
    const surplus = material("4k3/p7/8/8/8/8/NN6/4Kn2 w - - 0 1");
    assert.deepEqual(surplus, { white: ["n"], black: ["p"], balance: 2 });
    const equal = material("4k3/8/8/8/8/8/BN6/4Knn1 w - - 0 1");
    assert.deepEqual(equal, { white: ["b"], black: ["n"], balance: 0 });
    const promoted = material("4kqq1/8/8/8/8/8/8/4K3 b - - 0 1");
    assert.deepEqual(promoted, { white: [], black: ["q", "q"], balance: -18 });
});
