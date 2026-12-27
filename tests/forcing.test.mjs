import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { forcingMoves } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/forcing.ts";

test("forcing moves include mate, en passant and quiet underpromotions", () => {
    const board = new Chess();
    assert.deepEqual(forcingMoves(board.fen()), []);
    board.loadPgn("1. f3 e5 2. g4");
    assert.deepEqual(forcingMoves(board.fen())[0], { san: "Qh4#", replies: [] });
    board.loadPgn("1. e4 a6 2. e5 d5");
    assert.ok(forcingMoves(board.fen()).some(move => move.san === "exd6"));
    assert.equal(forcingMoves("7k/P7/8/8/8/8/8/4K3 w - - 0 1").length, 4);
});
