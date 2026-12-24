import test from "node:test";
import assert from "node:assert/strict";
import { defaultAnalyzedGame } from "../shared/dist/constants/utils.js";
import { addChildMove } from "../shared/dist/types/game/position/StateTreeNode.js";
import { makeArchiveRecord, parseArchiveRecord, restoreArchiveRecord } from "../shared/dist/lib/archive.js";

function fixture() {
    const game = structuredClone(defaultAnalyzedGame);
    const e4 = addChildMove(game.stateTree, "e4");
    addChildMove(e4, "e5");
    addChildMove(game.stateTree, "d4");
    e4.state.classification = "best";
    e4.state.accuracy = 99;
    const base = game.stateTree.state.engineLines[0];
    e4.state.engineLines = [1, 2, 3].map(index => ({ ...base, index }));
    return { game, e4 };
}

test("archive JSON preserves branches, all engine lines, classifications and review labels", () => {
    const { game, e4 } = fixture();
    const record = makeArchiveRecord(game, "example", { source: "independent", labels: { [e4.id]: "best" } }, { engine: { depth: 16 } });
    const parsed = parseArchiveRecord(JSON.parse(JSON.stringify(record)));
    const restored = restoreArchiveRecord(parsed);
    const root = restored.game.stateTree;
    assert.equal(root.children.length, 2);
    const child = root.children[0];
    assert.equal(child.parent, root);
    assert.equal(child.children[0].parent, child);
    assert.equal(child.state.engineLines.length, 3);
    assert.equal(child.state.classification, "best");
    assert.equal(child.state.accuracy, 99);
    assert.equal(restored.review.labels[child.id], "best");
    assert.notEqual(child.id, e4.id);
    assert.deepEqual(parsed.analysisSettings, { engine: { depth: 16 } });
    assert.equal(e4.parent, game.stateTree);
});

test("archive import rejects unknown formats and malformed or inconsistent positions", () => {
    const { game } = fixture();
    const record = JSON.parse(JSON.stringify(makeArchiveRecord(game, "example")));
    assert.throws(() => parseArchiveRecord({ ...record, format: "tactix-1" }));
    const invalid = structuredClone(record);
    invalid.game.stateTree.children[0].state.fen = "invalid";
    assert.throws(() => parseArchiveRecord(invalid));
    const duplicate = structuredClone(record);
    duplicate.game.stateTree.children[0].id = duplicate.game.stateTree.id;
    assert.throws(() => parseArchiveRecord(duplicate));
});
