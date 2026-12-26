import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { Chess } from "chess.js";
import { defaultRootNode } from "../shared/dist/constants/utils.js";
import { getGameAccuracy } from "../shared/dist/lib/reporter/accuracy.js";
import { getGameAnalysis } from "../shared/dist/lib/reporter/report.js";
import { addChildMove, serializeNode, deserializeNode } from "../shared/dist/types/game/position/StateTreeNode.js";

function opening() {
    const root = structuredClone(defaultRootNode);
    const e4 = addChildMove(root, "e4");
    const e5 = addChildMove(e4, "e5");
    const knight = addChildMove(e5, "Nf3");
    for (const [node, san, value] of [[e4, "e5", -80], [e5, "Nf3", 30], [knight, "Nc6", 30]]) {
        const move = new Chess(node.state.fen).move(san);
        node.state.engineLines = [{
            ...root.state.engineLines[0], moves: [{ san, uci: move.lan }],
            evaluation: { type: "centipawn", value }
        }];
    }
    return { root, e4, e5, knight };
}

test("an unexpected extraction error is diagnosed once and later moves still count", t => {
    const { root, e4, e5, knight } = opening();
    getGameAnalysis(root);
    assert.equal(e4.state.classification, "theory");
    assert.notEqual(e4.state.accuracy, knight.state.accuracy);

    const error = new TypeError("unexpected move parser failure");
    const log = t.mock.method(console, "error", () => {});
    t.mock.method(Chess.prototype, "move", () => { throw error; }, { times: 1 });
    delete knight.state.classification;
    getGameAnalysis(root);

    assert.equal(log.mock.callCount(), 1);
    const [, context, cause] = log.mock.calls[0].arguments;
    assert.equal(context.move, "e4");
    assert.equal(context.fen, e4.state.fen);
    assert.equal(cause, error);
    assert.equal(e4.state.classification, undefined);
    assert.equal(e4.state.accuracy, undefined);
    assert.ok(e4.state.opening);
    assert.equal(e5.state.classification, "theory");
    assert.equal(knight.state.classification, "theory");
    const expected = { white: knight.state.accuracy, black: e5.state.accuracy };
    assert.deepEqual(getGameAccuracy(root), expected);

    // Older reports could save accuracy even when classification failed.
    e4.state.accuracy = 0;
    assert.deepEqual(getGameAccuracy(root), expected);
});

test("partial reports omit both moves around an evaluation gap", t => {
    const log = t.mock.method(console, "error", () => {});
    const { root, e4, e5, knight } = opening();
    getGameAnalysis(root);
    e4.state.engineLines = [];
    getGameAnalysis(root);
    assert.equal(log.mock.callCount(), 0);
    for (const node of [root, e4, e5]) {
        assert.equal(node.state.classification, undefined);
        assert.equal(node.state.accuracy, undefined);
    }
    assert.equal(knight.state.classification, "theory");
    assert.equal(getGameAccuracy(root).white, knight.state.accuracy);
    assert.ok(!Number.isFinite(getGameAccuracy(root).black));
});

test("local reports grade two lines in isolation and restore every branch's full cache", async () => {
    const aliases = registerHooks({
        resolve(id, context, next) {
            if (id === "@/lib/assets") return next(new URL("../client/src/lib/assets.ts", import.meta.url).href, context);
            if (id === "./brilliant") return next("./brilliant.ts", context);
            return next(id, context);
        }
    });
    const { analyzeStateTree, analyzeNode } = await import("../client/src/apps/features/analysis/lib/reporter.ts");
    aliases.deregister();

    const { root, e4 } = opening();
    const variation = addChildMove(root, "d4");
    variation.state.engineLines = structuredClone(root.state.engineLines);
    const original = structuredClone(root);
    const options = { includeBrilliant: false };
    const expected = getGameAnalysis(deserializeNode(serializeNode(root)), options);
    const report = await analyzeStateTree(root, options);
    assert.deepEqual(serializeNode(report.stateTree), serializeNode(expected.stateTree));
    assert.deepEqual(report.estimatedRatings, expected.estimatedRatings);
    assert.equal(report.stateTree.state.engineLines, root.state.engineLines);
    assert.equal(report.stateTree.children[1].state.engineLines, variation.state.engineLines);
    assert.equal(report.stateTree.children[1].parent, report.stateTree);
    assert.equal(await analyzeNode(root, options), undefined);
    const move = await analyzeNode(e4, options);
    assert.equal(move.state.classification, "theory");
    assert.equal(move.children.length, 0);
    assert.equal(move.parent.children[0], move);
    assert.deepEqual(root, original);
});
