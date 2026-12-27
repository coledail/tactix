import assert from "node:assert/strict";
import test from "node:test";
import { pawnStructure } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/pawns.ts";

test("pawn structure counts islands and front passers from each side's perspective", () => {
    const { white, black, open } = pawnStructure("7k/8/P3p3/P2p4/2P5/3P4/8/K7 w - - 0 1");
    assert.equal(white.islands, 2);
    assert.deepEqual(white.passed.map(p => p.square), ["a6"]);
    assert.deepEqual(white.doubled.map(p => p.square), ["a6", "a5"]);
    assert.deepEqual(white.isolated, white.doubled);
    assert.deepEqual(white.protected.map(p => p.square), ["c4"]);
    assert.deepEqual(black.protected.map(p => p.square), ["d5"]);
    assert.deepEqual(black.passed, []);
    assert.deepEqual(open, ["b", "f", "g", "h"]);
});
