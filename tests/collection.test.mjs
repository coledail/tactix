import assert from "node:assert/strict";
import test from "node:test";
import { pgnCollection } from "../client/src/apps/features/analysis/components/AnalysisPanel/GameSelection/collection.ts";

test("tagged PGN collections preserve moves and label each game", () => {
    const first = '[Event "A"]\n[White "Amy"]\n[Black "Bo"]\n\n1. e4 e5 *';
    const second = '[Event "B"]\n[White "Cal"]\n[Black "Dee"]\n\n1. d4 d5 *';
    const text = (first + "\n\n" + second).replaceAll("\n", "\r\n");
    assert.deepEqual(pgnCollection(text), [
        { label: "Amy – Bo", pgn: first }, { label: "Cal – Dee", pgn: second }
    ]);
    assert.deepEqual(pgnCollection(first), []);
    assert.deepEqual(pgnCollection(first + "\n\n2. Nf3 *"), []);
    assert.deepEqual(pgnCollection('[Event "A"]\n\n1. e4 {note\n\n[%clk 0:10:00]} *'), []);
});
