import test from "node:test";
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { registerHooks } from "node:module";
import { Chess } from "chess.js";
import { pickEngineLines } from "shared/types/game/position/EngineLine";
import EngineVersion from "shared/constants/EngineVersion";

const aliases = registerHooks({
    resolve(id, context, next) {
        if (id === "@analysis/lib/engine" || id === "@/lib/assets") {
            const path = id.replace("@analysis/", "apps/features/analysis/").replace("@/", "");
            return next(new URL("../client/src/" + path + ".ts", import.meta.url).href, context);
        }
        return next(id, context);
    }
});
const { default: createEvaluator } = await import("../client/src/apps/features/analysis/lib/evaluate.ts");
const { default: Engine } = await import("@analysis/lib/engine");
aliases.deregister();

function mockWorkers(t) {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const workers = [];
    globalThis.Worker = class extends EventTarget {
        positions = [];
        searches = 0;
        terminated = false;
        constructor() {
            super();
            workers.push(this);
        }
        postMessage(command) {
            if (command.startsWith("position ")) this.positions.push(command);
            if (command.startsWith("go ")) this.searches++;
            if (command === "isready") this.loading = true;
        }
        send(data) { this.dispatchEvent(new MessageEvent("message", { data })); }
        finish() {
            this.send("info depth 10 multipv 1 score cp 15");
            this.send("bestmove e2e4");
        }
        terminate() { this.terminated = true; }
    };
    t.after(() => { delete globalThis.Worker; });
    return workers;
}

function setup(t) {
    const workers = mockWorkers(t);
    const board = new Chess();
    const stateTree = { state: { fen: board.fen(), engineLines: [] }, children: [] };
    let node = stateTree;
    for (const uci of ["e2e4", "e7e5"]) {
        board.move(uci);
        const child = { state: { fen: board.fen(), engineLines: [], move: { uci } }, children: [] };
        node.children.push(child);
        node = child;
    }
    const { evaluate, controller } = createEvaluator({
        stateTree, initialPosition: new Chess().fen()
    }, { engineVersion: EngineVersion.STOCKFISH_19, engineDepth: 10, maxEngineCount: 2 });
    return { workers, result: evaluate(), controller };
}

const settle = () => new Promise(resolve => setImmediate(resolve));

test("Full finishes even if another worker never loads", async t => {
    const { workers, result } = setup(t);
    assert.equal(workers.length, 1);
    assert.equal(workers[0].searches, 0);
    assert.ok(workers[0].loading);
    workers[0].send("readyok");
    await settle();
    assert.equal(workers.length, 2);
    for (let i = 0; i < 3; i++) {
        workers[0].finish();
        await settle();
    }
    const nodes = await result;
    assert.equal(nodes.length, 3);
    assert.deepEqual(nodes.map(node => node.state.engineLines[0].evaluation.value), [15, -15, 15]);
    const start = "position fen " + new Chess().fen();
    assert.deepEqual(workers[0].positions.slice(-3), [start, start + " moves e2e4", start + " moves e2e4 e7e5"]);
    assert.equal(workers[1].searches, 0);
    assert.ok(workers.every(worker => worker.terminated));
});

test("a silent search is reassigned exactly once to a responsive worker", async t => {
    const { workers, result } = setup(t);
    workers[0].send("readyok");
    await settle();
    workers[1].send("readyok");
    await settle();
    assert.deepEqual(workers.map(w => w.searches), [1, 1]);
    t.mock.timers.tick(60000);
    workers[1].finish();
    await settle();
    t.mock.timers.tick(30000);
    assert.ok(workers[0].terminated);
    workers[0].finish();
    workers[1].finish();
    await settle();
    workers[1].finish();
    assert.deepEqual((await result).map(node => node.state.engineLines.length), [1, 1, 1]);
    assert.equal(workers[1].searches, 3);
});

test("abort cancels running and loading workers without restarting", async t => {
    const { workers, result, controller } = setup(t);
    workers[0].send("readyok");
    await settle();
    controller.abort();
    await assert.rejects(result, error => error === "abort");
    t.mock.timers.tick(600000);
    assert.equal(workers.length, 2);
    assert.ok(workers.every(worker => worker.terminated));
});

test("command listeners detach after completion and worker failure", async t => {
    const workers = mockWorkers(t);
    const engine = new Engine(EngineVersion.STOCKFISH_19_LITE);
    const worker = workers[0];
    const ready = engine.ready();
    worker.send("readyok");
    assert.equal(await ready, undefined);

    const board = new Chess();
    const initial = board.fen();
    board.move("e4");
    engine.setPosition(initial, board.fen(), ["e2e4"]);
    const search = engine.evaluate({ depth: 10 });
    worker.send("info depth 10 multipv 1 score cp 15 pv e7e5 g1f3");
    worker.send("bestmove e7e5");
    const [line] = await search;
    assert.deepEqual(line.moves.map(move => move.san), ["e5", "Nf3"]);
    assert.equal(line.evaluation.value, -15);

    const failed = engine.evaluate({ depth: 10 });
    worker.dispatchEvent(new Event("error"));
    await assert.rejects(failed);
    for (const event of ["message", "error"]) assert.equal(getEventListeners(worker, event).length, 0);
});

test("MultiPV selection keeps source order, legal move limits and complete ranks", () => {
    const source = EngineVersion.STOCKFISH_19_LITE;
    const cloud = EngineVersion.LICHESS_CLOUD;
    const fen = new Chess().fen();
    const first = { source, index: 1, depth: 16 };
    const second = { ...first, index: 2 };
    const partial = { ...first, depth: 17 };
    const lines = [partial, { ...partial, index: 3 }, second, first, { ...first }];
    const targets = { count: 2, source, depth: 15 };
    assert.deepEqual(pickEngineLines(fen, lines, targets), [first, second]);
    assert.equal(pickEngineLines(fen, lines, { ...targets, depth: 17 }), null);
    assert.deepEqual(pickEngineLines(fen, lines, { ...targets, legalMoves: 1 }), [partial]);
    const cloudLines = [first, second].map(line => ({ ...line, source: cloud }));
    assert.deepEqual(pickEngineLines(fen, lines.concat(cloudLines), targets), cloudLines);
    const terminal = { ...first, depth: 0 };
    assert.deepEqual(pickEngineLines(fen, [terminal], { ...targets, legalMoves: 0 }), [terminal]);
});
