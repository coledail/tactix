import assert from "node:assert/strict";
import test from "node:test";
import { SQUARES } from "chess.js";
import { distances, hops } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/knight.ts";

test("knight hints always offer a legal step closer on every square", () => {
    assert.deepEqual(hops("a1").sort(), ["b3", "c2"]);
    assert.equal(distances("a1").get("h8"), 6);
    for (const goal of SQUARES) {
        const costs = distances(goal);
        assert.equal(costs.size, 64);
        assert.equal(costs.get(goal), 0);
        for (const square of SQUARES.filter(s => s !== goal)) {
            assert.ok(hops(square).some(next => costs.get(next) === costs.get(square) - 1));
        }
    }
});
