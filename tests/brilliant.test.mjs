import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { runInNewContext } from "node:vm";
import { Chess } from "chess.js";
import { getTopAlternativeMove } from "../client/src/apps/features/analysis/components/report/ClassifiedMoveCard/getTopAlternativeMove.ts";
import { compareWinningIdeas } from "../client/src/apps/features/analysis/lib/brilliant.ts";
import { getGameAnalysis } from "../shared/dist/lib/reporter/report.js";
import {
    deserializeNode, serializeNode, stateTreeNodeSchema
} from "../shared/dist/types/game/position/StateTreeNode.js";

const modern = "stockfish-17-lite-single.js";
const assets = "client/public/";

function move(fen, uci) {
    return { uci, san: new Chess(fen).move(uci).san };
}

function line(fen, uci, value, index = 1, type = "centipawn") {
    return { source: modern, depth: 12, index, evaluation: { type, value }, moves: [move(fen, uci)] };
}

function tree(before, after) {
    return {
        id: "0", state: before, mainline: true,
        children: [{ id: "1", state: after, mainline: true, children: [] }]
    };
}

function report(root, options) {
    return getGameAnalysis(deserializeNode(root), options).stateTree.children[0].state;
}

// Controlled evaluations isolate the policy from changes in engine builds.
function quietMove() {
    const board = new Chess("6k1/5ppp/8/8/8/8/7R/6K1 w - - 0 1");
    const fen = board.fen();
    const before = {
        fen, engineLines: [line(fen, "h2a2", 200), line(fen, "g1f1", 100, 2)],
        stockfish10: { depth: 8, move: move(fen, "g1f1") }
    };
    board.move("h2a2");
    return tree(before, {
        fen: board.fen(), move: move(fen, "h2a2"),
        engineLines: [line(board.fen(), "h7h6", 200)]
    });
}

test("a quiet winning move can be Brilliant without changing accuracy", () => {
    const root = quietMove();
    const { classification, accuracy } = report(root);
    assert.equal(classification, "brilliant");
    const plain = report(root, { includeBrilliant: false });
    assert.notEqual(plain.classification, "brilliant");
    assert.equal(accuracy, plain.accuracy);
});

test("Brilliant recommends only a valid, different shallow move from the previous position", () => {
    const root = deserializeNode(quietMove());
    const node = root.children[0];
    node.state.classification = "brilliant";
    const before = root.state;
    assert.equal(getTopAlternativeMove(node).san, "Kf1");

    before.stockfish10.move = node.state.move;
    assert.equal(getTopAlternativeMove(node), undefined);
    before.stockfish10.move = { uci: "a1a8", san: "Ra8" };
    assert.equal(getTopAlternativeMove(node), undefined);

    delete before.stockfish10;
    before.engineLines[0].moves = [move(before.fen, "g1h1")];
    assert.equal(getTopAlternativeMove(node), undefined);
    node.state.classification = "mistake";
    assert.equal(getTopAlternativeMove(node).san, "Kh1");
});

test("Stockfish 19 and historical Stockfish 17 sources remain valid for saved reports", () => {
    for (const source of [
        "stockfish-19-lite-single.js",
        "stockfish-19-single.js",
        "stockfish-17-lite-single.js",
        "stockfish-17-single.js",
        "stockfish-17-asm.js"
    ]) {
        const root = quietMove();
        for (const line of [...root.state.engineLines, ...root.children[0].state.engineLines])
            line.source = source;
        const saved = stateTreeNodeSchema.parse(root);
        assert.equal(report(saved).classification, "brilliant");
    }
});

test("a forced mate counts as a win, but a mate against the mover does not", () => {
    const root = quietMove();
    root.state.engineLines[0].evaluation = { type: "mate", value: 5 };
    const reply = root.children[0].state.engineLines[0];
    reply.evaluation = { type: "mate", value: 4 };
    assert.equal(report(root).classification, "brilliant");
    reply.evaluation.value = -4;
    assert.notEqual(report(root).classification, "brilliant");
});

test("a disagreement requires complete evidence and a clear, unique win", () => {
    for (const change of [
        b => delete b.stockfish10,
        b => b.stockfish10.depth = 4,
        b => b.stockfish10.depth--,
        b => b.stockfish10.move = b.engineLines[0].moves[0],
        b => b.stockfish10.move = { uci: "a1a8", san: "Ra8" },
        b => b.engineLines.pop(),
        b => b.engineLines[1].depth--,
        b => b.engineLines[1].moves = b.engineLines[0].moves,
        b => b.engineLines[1].evaluation.value = 101,
        b => b.engineLines[1].evaluation = { type: "mate", value: 8 },
        b => b.engineLines[0].evaluation.value = 199,
        b => b.engineLines[0].moves = [move(b.fen, "g1h1")],
        b => b.engineLines.forEach(l => l.depth = 9),
        (b, a) => a.engineLines[0].evaluation.value = 199,
        (b, a) => a.engineLines[0].depth = 9,
        (b, a) => a.engineLines[0].moves = [],
        (b, a) => [...b.engineLines, ...a.engineLines].forEach(l => l.source = "lichess-cloud"),
        b => {
            b.engineLines[0].evaluation.value = 500;
            b.engineLines[1].evaluation.value = 250;
        }
    ]) {
        const root = quietMove();
        change(root.state, root.children[0].state);
        assert.notEqual(report(root).classification, "brilliant", String(change));
    }
});

test("an incomplete shallow search leaves the report usable and stops the worker", async t => {
    const root = quietMove();
    delete root.state.stockfish10;
    const ordinary = report(root).classification;
    const original = globalThis.Worker;
    let stopped = false;
    globalThis.Worker = class {
        postMessage(command) {
            if (command.startsWith("go ")) {
                this.onmessage({ data: "info depth 7 score cp 60 pv g1f1" });
                this.onmessage({ data: "bestmove g1f1" });
            }
        }
        terminate() { stopped = true; }
    };
    t.after(() => { globalThis.Worker = original; });
    const warn = t.mock.method(console, "warn", () => {});
    await compareWinningIdeas(root, assets);
    assert.equal(warn.mock.callCount(), 1);
    assert.equal(stopped, true);
    assert.equal(root.state.stockfish10, undefined);
    assert.equal(report(root).classification, ordinary);
});

// Run the shipped browser workers with local WASM files, without HTTP or a browser.
class LocalWorker {
    constructor(path) {
        const context = {
            location: { href: path, pathname: path, origin: "", hash: "" },
            onmessage: null, postMessage: data => this.onmessage?.({ data }),
            importScripts() {}, close() {}, performance, setTimeout, clearTimeout,
            WebAssembly, TextEncoder, TextDecoder, URL, atob, btoa,
            fetch: async url => {
                const bytes = readFileSync(join(dirname(path), url.split("/").at(-1)));
                return new Response(bytes, { headers: { "Content-Type": "application/wasm" } });
            }
        };
        context.self = context;
        runInNewContext(readFileSync(path, "utf8"), context);
        this.postMessage = data => context.onmessage({ data });
    }
    terminate() {}
}

function search(engine, fen) {
    return new Promise(resolve => {
        const lines = [];
        engine.onmessage = ({ data }) => {
            const pv = data.match(/^info depth 12 .*multipv (\d+) score cp (-?\d+) .* pv (\S+)/);
            if (pv) lines.push(line(fen, pv[3], Number(pv[2]) * (fen.includes(" b ") ? -1 : 1), Number(pv[1])));
            if (data.startsWith("bestmove ")) resolve(lines);
        };
        engine.postMessage("ucinewgame");
        engine.postMessage("position fen " + fen);
        engine.postMessage("go depth 12");
    });
}

test("depth 8 Stockfish 10 sees 11...Qxc5 and replaces stale depth 4 evidence", { timeout: 15000 }, async t => {
    const original = globalThis.Worker;
    globalThis.Worker = LocalWorker;
    t.after(() => { globalThis.Worker = original; });
    const engine = new LocalWorker(assets + "engines/" + modern);
    engine.postMessage("uci");
    engine.postMessage("setoption name MultiPV value 2");
    const fen = "r4rk1/1pp2ppp/p1p1bn2/2B1q3/4P3/P1NP3P/1PP2PP1/R2QK2R b KQ - 0 11";
    const after = new Chess(fen).move("Qxc5").after;
    const root = tree(
        {
            fen, engineLines: await search(engine, fen),
            stockfish10: { depth: 4, move: move(fen, "e6g4") }
        },
        { fen: after, move: move(fen, "e5c5"), engineLines: await search(engine, after) }
    );
    await compareWinningIdeas(root, assets);
    assert.equal(root.state.stockfish10.depth, 8);
    assert.equal(root.state.stockfish10.move.san, "Qxc5");
    assert.equal(root.state.engineLines.length, 2);
    const saved = stateTreeNodeSchema.parse(serializeNode(deserializeNode(root)));
    assert.notEqual(report(saved).classification, "brilliant");
});
