import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldPauseRealtimeEngine } from "../client/src/apps/features/analysis/lib/realtimeEnginePolicy.ts";

const root = { mainline: true, state: { engineLines: [] } };
const mainline = { mainline: true, state: { move: {}, classification: "best" } };
const variation = { mainline: false, state: { move: {}, engineLines: [] } };
const classifiedVariation = { mainline: false, state: { move: {}, classification: "best" } };
const extension = { mainline: true, state: { move: {}, engineLines: [] } };

test("Report tab pauses on the analyzed mainline and resumes for alternate moves", () => {
    assert.equal(shouldPauseRealtimeEngine(true, false, root), true);
    assert.equal(shouldPauseRealtimeEngine(true, false, mainline), true);
    assert.equal(shouldPauseRealtimeEngine(true, false, variation), false);
    assert.equal(shouldPauseRealtimeEngine(true, false, classifiedVariation), false);
    assert.equal(shouldPauseRealtimeEngine(true, false, mainline), true);
});

test("Report tab resumes for an unclassified mainline extension", () => {
    assert.equal(shouldPauseRealtimeEngine(true, false, extension), false);
});

test("Analysis tab stays active unless a full-game analysis is running", () => {
    for (const node of [root, mainline, variation, classifiedVariation, extension]) {
        assert.equal(shouldPauseRealtimeEngine(false, false, node), false);
        assert.equal(shouldPauseRealtimeEngine(false, true, node), true);
        assert.equal(shouldPauseRealtimeEngine(true, true, node), true);
    }
});
