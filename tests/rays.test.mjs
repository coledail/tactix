import assert from "node:assert/strict";
import test from "node:test";
import { xRays } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/rays.ts";

test("sliding pieces reveal absolute pins, relative pins and skewer patterns", () => {
    const motifs = fen => xRays(fen).map(({ source, front, target, kind }) =>
        [source.square, front.square, target.square, kind]);
    assert.deepEqual(motifs("4k3/8/2n5/1B6/8/8/8/K7 w - - 0 1"), [["b5", "c6", "e8", "absolute"]]);
    assert.deepEqual(motifs("4q2k/8/2n5/1B6/8/8/8/K7 w - - 0 1"), [["b5", "c6", "e8", "relative"]]);
    assert.deepEqual(motifs("4r2k/8/8/4q3/8/8/8/K3R3 w - - 0 1"), [["e1", "e5", "e8", "skewer"]]);
    assert.deepEqual(motifs("4k3/3P4/2n5/1B6/8/8/8/K7 w - - 0 1"), []);
});
