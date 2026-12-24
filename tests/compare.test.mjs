import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

test("the CLI groups games, excludes unknowns and limits the sweep to tuning", t => {
    const dir = mkdtempSync(join(tmpdir(), "tactix-tests-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const run = (...args) => JSON.parse(execFileSync(process.execPath, [
        "--experimental-strip-types", "scripts/compare.mjs", dir, ...args
    ], { encoding: "utf8", stdio: "pipe" }));
    for (let i = 0; i < 40; i++) {
        const rows = [
            { ply: 1, san: "e4", predicted: "okay", reference: "tricky", motif: "fork", responseGap: 0.09 },
            { ply: 2, san: "e5", predicted: "okay", reference: "not-tricky" },
            { ply: 3, san: "Nc3", predicted: "tricky" }
        ];
        const positions = [
            { fen: "test-" + i },
            ...rows.map((row, j) => ({ move: { san: row.san, uci: ["e2e4","e7e5","b1c3"][j] } }))
        ];
        writeFileSync(join(dir, i + ".json"), JSON.stringify({ format: "tactix-1", positions, rows }));
    }
    const tune = run();
    const testSet = run("--holdout");
    assert.equal(tune.games + testSet.games, 40);
    assert.ok(tune.games && testSet.games);
    assert.equal(tune.fn, tune.games);
    assert.equal(testSet.skipped, testSet.games);
    assert.equal(testSet.sweep, undefined);
    assert.equal(tune.sweep.find(record => record.gap == 0.08).f1, 1);
    assert.equal(tune.sweep.find(record => record.gap == 0.10).f1, 0);
    assert.deepEqual(run(), tune);
    const trainFiles = new Set(tune.disagreements.map(row => row.file));
    assert.ok(testSet.disagreements.every(row => !trainFiles.has(row.file)));
    writeFileSync(join(dir, "invalid.json"), "{}");
    assert.throws(() => run(), /Invalid or misaligned/);
});
