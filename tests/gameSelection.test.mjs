import test from "node:test";
import assert from "node:assert/strict";
import { getVisibleGameSelection } from "../client/src/components/chess/GameSearchMenu/gameSelection.ts";

const first = { pgn: "1. e4 e5" };
const second = { pgn: "1. d4 d5" };

test("online results default to the top game", () => {
    assert.equal(getVisibleGameSelection([first, second], null), first);
});

test("a selected game remains selected when visible in refreshed results", () => {
    const refreshed = { ...second };
    assert.equal(getVisibleGameSelection([first, refreshed], second), refreshed);
});

test("a selection outside the visible list is replaced or cleared", () => {
    assert.equal(getVisibleGameSelection([first], second), first);
    assert.equal(getVisibleGameSelection([], second), null);
    assert.equal(getVisibleGameSelection(undefined, second), null);
});
