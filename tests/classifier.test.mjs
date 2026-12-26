import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { classify } from "../shared/dist/lib/reporter/classify.js";
import { getGameAnalysis } from "../shared/dist/lib/reporter/report.js";
import { deserializeNode, serializeNode } from "../shared/dist/types/game/position/StateTreeNode.js";

// Legal positions with controlled evaluations to isolate the classifier.
// Scores are deliberately synthetic, not ground truth for these positions.
const white = ["3r2k1/r7/8/4N3/8/8/8/6K1 w - - 0 1", "e5c6", "e5g6", "d8d1", "a7a8"];
const black = ["6k1/8/8/8/4n3/8/R7/3R2K1 b - - 0 1", "e4c3", "e4g3", "d1d8", "a2a1"];
const sacrifice = ["6k1/5ppp/8/8/2B5/8/8/6K1 w - - 0 1", "c4f7", "c4d5", "g8f7", "g8h8"];
const mate = ["6k1/5ppp/8/8/8/8/7R/6K1 w - - 0 1", "h2a2", "g1f1", "h7h6", "h7h5"];
const setup = ["r3k2r/p1p2ppp/8/8/8/2N5/8/6K1 w - - 0 1", "c3b5", "c3e4", "e8d8", "a8b8"];

function position([fen, played, best, defense, other], loss = 70) {
    const board = new Chess(fen);
    const sign = board.turn() == "w" ? 1 : -1;
    function line(uci, value, index = 1) {
        const san = new Chess(board.fen()).move(uci).san;
        return {
            index, depth: 16, source: "stockfish-17-lite-single.js",
            evaluation: { type: "centipawn", value: sign * value },
            moves: [{ uci, san }]
        };
    }
    const root = { id: "0", mainline: true, state: { fen, engineLines: [line(best, 0)] } };
    const san = board.move(played).san;
    root.children = [{
        id: "1", mainline: true, children: [], parent: root,
        state: {
            fen: board.fen(), move: { uci: played, san },
            moveColour: sign == 1 ? "white" : "black",
            engineLines: [line(defense, -loss), line(other, 180, 2)]
        }
    }];
    return root;
}

function report(root, options) {
    return getGameAnalysis(root, options).stateTree.children[0].state;
}

for (const [name, example, motif] of [
    ["white", white, "fork"], ["black", black, "fork"],
    ["sacrifice", sacrifice, "sacrifice"], ["mate threat", mate, "mate"]
]) {
    test(name + " detects the motif and preserves accuracy", () => {
        const root = position(example);
        const state = report(root);
        assert.equal(state.classification, "tricky");
        assert.equal(state.trickyDetails.motif, motif);
        assert.equal(state.trickyDetails.original, "okay");
        assert.equal(state.trickyDetails.bestDefense, state.engineLines[0].moves[0].san);
        const saved = deserializeNode(serializeNode(root));
        assert.deepEqual(saved.children[0].state.trickyDetails, state.trickyDetails);
        const plain = report(saved, { includeTricky: false });
        assert.equal(plain.classification, "okay");
        assert.equal(plain.trickyDetails, undefined);
        assert.equal(plain.accuracy, state.accuracy);
    });
}

test("the best move already threatens the same mate", () => {
    const same = [...mate];
    same[2] = "h2b2";
    assert.equal(report(position(same)).classification, "okay");
});

test("a narrow gap, missing reply, duplicate or mismatched depth preserves the grade", () => {
    for (const alter of [
        lines => lines.pop(),
        lines => lines[1].depth--,
        lines => lines[1].moves = lines[0].moves,
        lines => lines[1].evaluation.value = -60
    ]) {
        const root = position(white);
        alter(root.children[0].state.engineLines);
        assert.equal(report(root).classification, "okay");
    }
});

test("an inaccuracy qualifies but a blunder never does", () => {
    assert.equal(report(position(white, 110)).trickyDetails.original, "inaccuracy");
    assert.equal(report(position(white, 450)).classification, "blunder");
});

function closeDefenses(example, loss = 30) {
    const root = position(example, loss);
    const lines = root.children[0].state.engineLines;
    lines[1].evaluation.value = lines[0].evaluation.value + (example[0].includes(" w ") ? 10 : -10);
    return root;
}

test("two good defenses can both prevent a knight fork", () => {
    for (const [loss, original] of [[30, "excellent"], [0, "best"]]) {
        const root = closeDefenses(setup, loss);
        const state = report(root);
        assert.equal(state.classification, "tricky");
        assert.equal(state.trickyDetails.original, original);
        assert.equal(state.trickyDetails.motif, "forkThreat");
        assert.equal(state.trickyDetails.followUp, "Nxc7+");
        assert.equal(state.trickyDetails.bestDefense, "Kd8");
        assert.ok(state.trickyDetails.responseGap < 0.02);
        const saved = deserializeNode(serializeNode(root));
        assert.deepEqual(saved.children[0].state.trickyDetails, state.trickyDetails);
        const plain = report(saved, { includeTricky: false });
        assert.equal(plain.classification, original);
        assert.equal(plain.accuracy, state.accuracy);
    }
});

test("Black can set up the same fork", () => {
    const flipped = ["6k1/8/2n5/8/8/8/P1P2PPP/R3K2R b - - 0 1", "c6b4", "c6e5", "e1d1", "a1b1"];
    const state = report(closeDefenses(flipped));
    assert.equal(state.classification, "tricky");
    assert.equal(state.trickyDetails.followUp, "Nxc2+");
});

test("a fork needs a safe follow-up, two defenses and a distinct idea", () => {
    for (const example of [
        [setup[0].replace("ppp/8", "ppp/3b4"), ...setup.slice(1)],
        // With the a-file open, most replies escape the fork.
        [setup[0].replace("p1p2ppp", "2p2ppp"), ...setup.slice(1)],
        [...setup.slice(0, 4), "h7h6"],
        [setup[0], setup[1], "c3d5", ...setup.slice(3)]
    ]) assert.equal(report(closeDefenses(example)).classification, "excellent");
    const top = [setup[0], setup[1], setup[1], ...setup.slice(3)];
    assert.equal(report(closeDefenses(top, 0)).classification, "best");
    assert.equal(report(closeDefenses(setup, 450)).classification, "blunder");
});

test("an Excellent sacrifice still needs a large reply gap", () => {
    assert.equal(report(position(sacrifice, 30)).classification, "tricky");
    assert.equal(report(closeDefenses(sacrifice)).classification, "excellent");
    assert.equal(report(position(sacrifice, 0), { includeBrilliant: false }).classification, "best");
});

test("root and incomplete positions are unavailable without errors or fallback grades", t => {
    const log = t.mock.method(console, "error", () => {});
    assert.deepEqual(classify(position(white)), { status: "unavailable", reason: "root" });
    for (const remove of [
        (before, after) => before.engineLines = [],
        (before, after) => after.engineLines = [],
        (before, after) => after.engineLines.shift(),
        (before, after) => delete before.engineLines[0].evaluation,
        (before, after) => delete after.engineLines[0].evaluation,
        (before, after) => after.engineLines[0].evaluation.value = NaN,
        (before, after) => before.engineLines[0].moves = [],
        (before, after) => delete after.move,
        (before, after) => after.move.san = "illegal"
    ]) {
        const root = position(white);
        const node = root.children[0];
        remove(root.state, node.state);
        assert.deepEqual(classify(node), { status: "unavailable", reason: "incomplete" });
        assert.equal(report(root).classification, undefined);
        assert.equal(node.state.accuracy, undefined);
    }
    assert.equal(log.mock.callCount(), 0);
});

test("a saved tricky move can lose its evaluations and be successfully reclassified", () => {
    const root = position(white);
    const result = classify(root.children[0]);
    assert.equal(result.status, "classified");
    assert.equal(result.classification, "tricky");
    assert.equal(result.trickyDetails.motif, "fork");
    assert.equal(report(root).accuracy, result.accuracy);

    const saved = deserializeNode(serializeNode(root));
    const state = saved.children[0].state;
    const lines = state.engineLines;
    state.engineLines = [];
    report(saved);
    assert.equal(state.classification, undefined);
    assert.equal(state.trickyDetails, undefined);
    assert.equal(state.accuracy, undefined);
    state.engineLines = lines;
    assert.equal(report(saved).classification, "tricky");
    assert.deepEqual(state.trickyDetails, result.trickyDetails);
    assert.equal(state.accuracy, result.accuracy);
});

test("a failure after computing tricky evidence cannot publish a partial grade", t => {
    const log = t.mock.method(console, "error", () => {});
    const root = position(white);
    const state = report(root);
    const error = new Error("rating lookup failed");
    const options = { ratings: { get white() { throw error; } } };
    assert.throws(() => classify(root.children[0], options), error);
    report(root, options);
    assert.equal(log.mock.callCount(), 1);
    assert.equal(log.mock.calls[0].arguments.at(-1), error);
    assert.equal(state.classification, undefined);
    assert.equal(state.trickyDetails, undefined);
    assert.equal(state.accuracy, undefined);
});
