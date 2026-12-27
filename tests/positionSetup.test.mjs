import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_POSITION } from "chess.js";
import { setup, compose } from "../client/src/components/chess/GameSelector/FenEditor/position.ts";

test("setup preserves FEN counters and limits castling rights to home rooks", () => {
    const draft = setup();
    assert.equal(compose(draft), DEFAULT_POSITION);
    draft.cells[63] = ".";
    assert.match(compose(draft), / w Qkq - 0 1$/);
    const fen = "7k/8/8/8/8/8/P7/K7 b - - 15 42";
    assert.equal(compose(setup(fen)), fen);
});

test("setup rejects adjacent kings, missing kings, back-rank pawns and checks on the inactive side", () => {
    const draft = setup("7k/8/8/8/8/8/8/K7 w - - 0 1");
    draft.cells[0] = "P";
    assert.equal(compose(draft), undefined);
    draft.cells[0] = "R";
    assert.equal(compose(draft), undefined);
    draft.side = "b";
    assert.ok(compose(draft));
    draft.cells[56] = ".";
    assert.equal(compose(draft), undefined);
    draft.cells[6] = "K";
    assert.equal(compose(draft), undefined);
});

test("position editor keeps armies within standard chess limits", () => {
    const draft = setup();
    draft.cells[35] = "Q";
    assert.equal(compose(draft), undefined);
    draft.cells[59] = ".";
    draft.cells[35] = "P";
    assert.equal(compose(draft), undefined);
});
