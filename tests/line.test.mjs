import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_POSITION } from "chess.js";
import { previewLine } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/line.ts";

test("line preview accepts SAN and UCI and stops at the first illegal move", () => {
    const valid = previewLine(DEFAULT_POSITION, "1.e4! e7e5 2. Nf3 Nc6\n3.Bb5 a6 4.Ba4 Nf6 5.0-0");
    assert.equal(valid.error, undefined);
    assert.equal(valid.moves.at(-1), "O-O");
    assert.deepEqual(previewLine(DEFAULT_POSITION, "e4 e5 e4 Nc6"), { moves: ["e4", "e5"], error: "e4" });
    assert.ok(previewLine(DEFAULT_POSITION, "--").error);
    assert.deepEqual(previewLine("7k/P7/8/8/8/8/8/4K3 w - - 0 1", "a7a8n").moves, ["a8=N"]);
});
