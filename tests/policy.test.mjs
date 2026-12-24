import { test } from "node:test";
import assert from "node:assert/strict";
import { compareMoves } from "../shared/src/lib/reporter/comparison.ts";
import { isRoutineMove, qualifies, requiredGap } from "../shared/src/lib/reporter/classification/trickyPolicy.ts";

test("a large reply gap alone is insufficient", () => {
    assert.equal(qualifies({ responseGap: 0.80 }), false);
    assert.equal(qualifies({ responseGap: 0.099, motif: "fork" }), false);
    assert.equal(qualifies({ responseGap: 0.10, motif: "fork" }), true);
});

test("rating bands use the mover and fall back for missing ratings", () => {
    assert.equal(requiredGap(), 0.10);
    assert.equal(requiredGap(0), 0.10);
    assert.equal(qualifies({ responseGap: 0.09, motif: "mate" }, 999), true);
    assert.equal(qualifies({ responseGap: 0.09, motif: "mate" }, 1000), false);
    assert.equal(qualifies({ responseGap: 0.11, motif: "mate" }, 1800), false);
    assert.equal(qualifies({ responseGap: 0.12, motif: "mate" }, 1800), true);
});

test("retreats and immediate recaptures are color aware", () => {
    const move = { color: "w", from: "f3", to: "e5", captured: "p" };
    assert.equal(isRoutineMove(move, "e5"), true);
    assert.equal(isRoutineMove(move, "a5"), false);
    assert.equal(isRoutineMove({ ...move, color: "b" }), true);
    assert.equal(isRoutineMove({ color: "w", from: "e5", to: "f3" }), true);
    assert.equal(isRoutineMove({ color: "b", from: "e5", to: "f3" }), false);
});

test("unknown labels and missing predictions never become negatives", () => {
    const result = compareMoves([{ predicted: "tricky" }, { reference: "tricky" }]);
    assert.equal(result.skipped, 2);
    assert.equal(result.scored, 0);
    assert.equal(result.f1, null);
    assert.equal(result.recall, null);
    assert.equal(result.precision, null);
});

test("separates exact mismatches from Tricky precision and recall", () => {
    const result = compareMoves([
        { reference: "tricky", predicted: "tricky" },
        { reference: "okay", predicted: "tricky" },
        { reference: "tricky", predicted: "inaccuracy" },
        { reference: "not-tricky", predicted: "okay" },
        { reference: "okay", predicted: "excellent" }
    ]);
    assert.deepEqual([result.tp, result.fp, result.fn, result.tn], [1, 1, 1, 2]);
    assert.equal(result.disagreements.length, 3);
    assert.equal(result.f1, 0.5);
    assert.equal(result.precision, 0.5);
    assert.equal(result.recall, 0.5);
});
