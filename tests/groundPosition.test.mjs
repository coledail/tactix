import test from "node:test";
import assert from "node:assert/strict";
import { groundPosition } from "../client/src/apps/features/analysis/components/Board/groundPosition.ts";

test("Chessground gets legal targets for the side to move, including castling and en passant", () => {
    const { color, dests } = groundPosition("r3k2r/8/8/8/3pP3/8/8/R3K2R b KQkq e3 0 1");
    assert.equal(color, "black");
    assert.equal(dests.has("e4"), false);
    assert.ok(dests.get("d4").includes("e3"));
    assert.ok(dests.get("e8").includes("g8"));
    assert.ok(dests.get("e8").includes("c8"));
});

test("one promotion target offers all four legal choices", () => {
    const { moves, dests } = groundPosition("7k/P7/8/8/8/8/8/4K3 w - - 0 1");
    assert.deepEqual(dests.get("a7"), ["a8"]);
    assert.deepEqual(moves.filter(m => m.from === "a7").map(m => m.promotion).sort(), ["b", "n", "q", "r"]);
});
