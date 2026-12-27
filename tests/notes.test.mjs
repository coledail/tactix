import assert from "node:assert/strict";
import test from "node:test";
import { noteKey, saveNote } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/notes.ts";
import { DEFAULT_POSITION } from "chess.js";

test("notes follow a position across move numbers without conflating legal rights", () => {
    const notes = new Map();
    const storage = { setItem: notes.set.bind(notes), removeItem: notes.delete.bind(notes) };
    const later = DEFAULT_POSITION.replace("0 1", "4 3");
    saveNote(storage, DEFAULT_POSITION, "Study the centre");
    assert.equal(notes.get(noteKey(later)), "Study the centre");
    assert.ok(!notes.has(noteKey(later.replace(" w ", " b "))));
    assert.ok(!notes.has(noteKey(later.replace("KQkq", "KQ"))));
    assert.ok(!notes.has(noteKey(later.replace(" - ", " e3 "))));
    saveNote(storage, later, "  ");
    assert.equal(notes.size, 0);
});
