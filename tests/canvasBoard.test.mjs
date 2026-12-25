import test from "node:test";
import assert from "node:assert/strict";
import {
    choiceSquare, file, row, squareAt
} from "../client/src/apps/features/analysis/components/Board/canvas/geometry.ts";

test("pointer targets match all rendered squares in either orientation", () => {
    for (const flipped of [false, true]) {
        assert.equal(squareAt(0, 0, flipped), flipped ? "h1" : "a8");
        for (const f of "abcdefgh") {
            for (let rank = 1; rank <= 8; rank++) {
                const square = f + rank;
                const x = file(square, flipped);
                const y = row(square, flipped);
                assert.equal(squareAt(x + 0.99, y + 0.5, flipped), square);
            }
        }
        for (const edge of [-0.01, 8]) {
            assert.equal(squareAt(edge, 4, flipped), undefined);
            assert.equal(squareAt(4, edge, flipped), undefined);
        }
    }
});

test("promotion options extend inward from both back ranks", () => {
    assert.deepEqual([0, 1, 2, 3].map(i => choiceSquare("h8", i)), ["h8", "h7", "h6", "h5"]);
    assert.deepEqual([0, 1, 2, 3].map(i => choiceSquare("a1", i)), ["a1", "a2", "a3", "a4"]);
});
