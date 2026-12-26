import test from "node:test";
import assert from "node:assert/strict";
import { defaultAnalyzedGame } from "../shared/dist/constants/utils.js";
import { makeArchiveRecord, parseArchiveRecord, restoreArchiveRecord } from "../shared/dist/lib/archive.js";
import { getGameAnalysis } from "../shared/dist/lib/reporter/report.js";
import { estimatePerformance } from "../shared/dist/lib/reporter/performance.js";
import { addChildMove, getNodeChain } from "../shared/dist/types/game/position/StateTreeNode.js";

// A non-book position with controlled engine scores in White's perspective.
function game(plies = 20, evaluation = () => 0, gap = 0) {
    const fen = "4k1n1/ppp5/8/8/8/8/PPP5/4K1N1 w - - 0 1";
    const root = { id: "root", mainline: true, children: [], state: { fen } };
    const moves = ["Nf3", "Nf6", "Ng1", "Ng8"];
    let node = root;
    for (let ply = 0; ply <= plies; ply++) {
        const white = ply % 2 == 0;
        const next = addChildMove(node, moves[ply % 4]);
        const other = white ? { san: "a3", uci: "a2a3" } : { san: "a6", uci: "a7a6" };
        node.state.engineLines = [next.state.move, other].map((move, i) => ({
            index: i + 1, depth: 16, source: "stockfish-19-lite-single.js",
            moves: [move],
            evaluation: { type: "centipawn", value: evaluation(ply) + (white ? -gap : gap) * i }
        }));
        if (ply == plies) node.children = [];
        node = next;
    }
    return root;
}

test("same performance for either colour, independent of account ratings", () => {
    const root = game(20, undefined, 150);
    const { estimatedRatings } = getGameAnalysis(root, { ratings: { white: 500, black: 2200 } });
    assert.ok(Number.isFinite(estimatedRatings.white));
    assert.equal(estimatedRatings.white, estimatedRatings.black);
    assert.deepEqual(getGameAnalysis(root).estimatedRatings, estimatedRatings);
});

test("accurate play beats repeated losses and earns more for finding narrow choices", () => {
    const easy = getGameAnalysis(game());
    const hard = getGameAnalysis(game(20, undefined, 150));
    const weak = getGameAnalysis(game(20, ply => ply % 2 ? -150 : 0));
    for (const side of ["white", "black"]) {
        assert.ok(hard.estimatedRatings[side] > easy.estimatedRatings[side]);
        assert.ok(easy.estimatedRatings[side] - weak.estimatedRatings[side] > 500);
    }
    const nodes = getNodeChain(hard.stateTree);
    for (const node of nodes) node.state.engineLines[1].depth--;
    assert.deepEqual(estimatePerformance(nodes), easy.estimatedRatings);
});

test("short, forced, book and incomplete samples give no estimate for that side", () => {
    const unavailable = { white: undefined, black: undefined };
    assert.deepEqual(getGameAnalysis(game(8)).estimatedRatings, unavailable);
    const root = game();
    const nodes = getNodeChain(root);
    const full = getGameAnalysis(root).estimatedRatings;
    for (const node of nodes.filter(n => n.state.moveColour == "white")) {
        node.state.classification = "forced";
    }
    assert.deepEqual(estimatePerformance(nodes), { white: undefined, black: full.black });
    for (const node of nodes) node.state.classification = "theory";
    assert.deepEqual(estimatePerformance(nodes), unavailable);
    for (const node of nodes.slice(6)) node.state.engineLines = [];
    assert.deepEqual(getGameAnalysis(root).estimatedRatings, unavailable);
});

test("missing, non-finite, mate and saturated evaluations cannot manufacture a rating", () => {
    for (const evaluation of [undefined, { type: "centipawn", value: NaN },
        { type: "mate", value: -1 }, { type: "centipawn", value: 1e300 }]) {
        const root = game();
        for (const node of getNodeChain(root)) node.state.engineLines[0].evaluation = evaluation;
        assert.deepEqual(getGameAnalysis(root).estimatedRatings, { white: undefined, black: undefined });
    }
});

test("archive reload replaces legacy placeholders and supports one-sided estimates", () => {
    const report = getGameAnalysis(game(11));
    const gameData = { ...defaultAnalyzedGame, ...report, initialPosition: report.stateTree.state.fen };
    assert.ok(Number.isFinite(report.estimatedRatings.white));
    assert.equal(report.estimatedRatings.black, undefined);
    for (const estimatedRatings of [undefined, { white: 2000, black: 1000 }, report.estimatedRatings]) {
        const record = makeArchiveRecord({ ...gameData, estimatedRatings }, "example");
        const saved = parseArchiveRecord(JSON.parse(JSON.stringify(record)));
        assert.deepEqual(restoreArchiveRecord(saved).game.estimatedRatings, report.estimatedRatings);
    }
});
