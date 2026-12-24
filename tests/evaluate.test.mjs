import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { Chess } from "chess.js";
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
aliases.deregister();

function setup(t) {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const workers = [];
    globalThis.Worker = class extends EventTarget {
        searches = 0;
        terminated = false;
        constructor() {
            super();
            workers.push(this);
        }
        postMessage(command) {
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
    const stateTree = ["e7e5", "e2e4", null].reduce((child, uci) => ({
        state: { engineLines: [], move: uci && { uci } },
        children: child ? [child] : []
    }), null);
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
    assert.equal((await result).length, 3);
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
