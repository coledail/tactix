import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { recallChoices } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/recall.ts";

test("recall always includes the played move once alongside legal alternatives", () => {
    const board = new Chess();
    const choices = recallChoices(board.fen(), "e4");
    assert.equal(new Set(choices).size, 4);
    assert.ok(choices.includes("e4"));
    assert.ok(choices.every(move => board.moves().includes(move)));
    assert.deepEqual(recallChoices(board.fen(), "e5"), []);
    assert.deepEqual(recallChoices("7k/8/6K1/8/8/8/8/8 b - - 0 1", "Kg8"), ["Kg8"]);
});
