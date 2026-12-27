import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { matePuzzle } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/mate.ts";

test("mate hunt accepts every mating move and identifies missed finishes", () => {
    const root = structuredClone(defaultRootNode);
    assert.equal(matePuzzle(root), undefined);
    const chance = ["f3", "e5", "g4"].reduce(addChildMove, root);
    addChildMove(chance, "Nc6");
    assert.deepEqual(matePuzzle(chance).answers, ["Qh4#"]);
    assert.ok(matePuzzle(chance).missed);
    addChildMove(chance, "Qh4#");
    chance.children.reverse();
    assert.equal(matePuzzle(chance).missed, false);
    const position = structuredClone(defaultRootNode);
    position.state.fen = "7k/5K2/6Q1/8/8/8/8/8 w - - 0 1";
    assert.deepEqual(matePuzzle(position).answers.sort(), ["Qg7#", "Qg8#", "Qh5#", "Qh6#"]);
});
