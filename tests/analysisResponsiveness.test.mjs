import { test } from "node:test";
import assert from "node:assert/strict";
import {
    createAnalysisPublisher,
    deferAnalysisWhileDialogOpen,
    getAnalysisWorkerCount,
    getAnalysisWorkerLimits,
    prioritizeInteraction
} from "../client/src/apps/features/analysis/lib/analysisResponsiveness.ts";

test("full-game evaluation scales worker concurrency by device", () => {
    assert.equal(getAnalysisWorkerCount(1), 1);
    for (const cores of [2, 3, undefined]) assert.equal(getAnalysisWorkerCount(cores), 2);
    for (const cores of [4, 8, 16, 32]) assert.equal(getAnalysisWorkerCount(cores), 4);
});

test("custom workers can exceed the recommendation but not the device limit", () => {
    assert.deepEqual(getAnalysisWorkerLimits(16), { maximum: 16, recommended: 12, automatic: 4 });
    assert.deepEqual(getAnalysisWorkerLimits(1), { maximum: 1, recommended: 1, automatic: 1 });
    assert.equal(getAnalysisWorkerCount(16, 15), 15);
    assert.equal(getAnalysisWorkerCount(16, 32), 16);
    assert.equal(getAnalysisWorkerCount(8, 1), 1);
    assert.equal(getAnalysisWorkerCount(16, null), 4);
    for (const invalid of [0, -1, 2.5, "8", NaN, Infinity]) {
        assert.equal(getAnalysisWorkerCount(16, invalid), 4);
    }
    assert.equal(getAnalysisWorkerCount(0, 12), 2);
});

test("intermediate results are coalesced, deferred during input and dialogs, and safely cancelled", t => {
    t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1000 });
    const published = [];
    const publisher = createAnalysisPublisher(150, value => published.push(value));

    publisher.push(1);
    publisher.push(2);
    t.mock.timers.tick(149);
    assert.deepEqual(published, []);
    t.mock.timers.tick(1);
    assert.deepEqual(published, [2]);

    publisher.push(3);
    prioritizeInteraction();
    t.mock.timers.tick(150);
    assert.deepEqual(published, [2]);
    publisher.push(4);
    t.mock.timers.tick(50);
    assert.deepEqual(published, [2, 4]);

    const closeDialog = deferAnalysisWhileDialogOpen();
    publisher.push(5);
    t.mock.timers.tick(1000);
    publisher.push(6);
    assert.deepEqual(published, [2, 4]);
    closeDialog();
    t.mock.timers.tick(200);
    assert.deepEqual(published, [2, 4, 6]);

    publisher.push(7);
    publisher.flush(8);
    t.mock.timers.tick(500);
    assert.deepEqual(published, [2, 4, 6, 8]);

    const closeSecondDialog = deferAnalysisWhileDialogOpen();
    publisher.push(9);
    publisher.cancel();
    publisher.flush(10);
    assert.deepEqual(published, [2, 4, 6, 8, 10]);
    closeSecondDialog();
    t.mock.timers.tick(500);
    assert.deepEqual(published, [2, 4, 6, 8, 10]);
});
