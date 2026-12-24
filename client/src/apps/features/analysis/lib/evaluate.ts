import { sum, round } from "lodash-es";

import type AnalyzedGame from "shared/types/game/AnalyzedGame";
import EngineVersion from "shared/constants/EngineVersion";
import { type StateTreeNode, getNodeChain } from "shared/types/game/position/StateTreeNode";
import Engine from "@analysis/lib/engine";

interface EvaluateMovesOptions {
    engineVersion: EngineVersion;
    maxEngineCount?: number;
    engineDepth: number;
    engineTimeLimit?: number;
    engineConfig?: (engine: Engine) => void;
    onProgress?: (progress: number) => void;
    verbose?: boolean;
}

interface EvaluationProcess {
    evaluate: () => Promise<StateTreeNode[]>;
    controller: AbortController;
}

function createGameEvaluator(
    game: AnalyzedGame,
    options: EvaluateMovesOptions
): EvaluationProcess {
    const controller = new AbortController();

    const stateTreeNodes = getNodeChain(game.stateTree);

    // Each state tree node keeps a progress from 0 to 1
    const progresses: number[] = [];

    function getProgress() {
        return round(sum(progresses) / stateTreeNodes.length, 3);
    }

    async function evaluator(): Promise<StateTreeNode[]> {
        if (controller.signal.aborted) throw "abort";
        const pending = stateTreeNodes.map((_, index) => index).reverse();
        const limit = Math.max(1, Math.min(options.maxEngineCount || 1, pending.length));
        if (!pending.length) return stateTreeNodes;
        const engines = new Map<Engine, ReturnType<typeof setTimeout>>();
        function release(engine: Engine) {
            clearTimeout(engines.get(engine));
            if (engines.delete(engine)) engine.terminate();
        }
        const full = options.engineVersion === EngineVersion.STOCKFISH_19;
        let completed = 0;
        let capacity = limit;
        let retried = false;
        let abort: () => void;

        return new Promise<StateTreeNode[]>((resolve, reject) => {
            abort = () => reject("abort");
            controller.signal.addEventListener("abort", abort, { once: true });

            async function runWorker() {
                const engine = new Engine(options.engineVersion);
                let index: number | undefined;

                function fail(error: unknown) {
                    if (!engines.has(engine)) return;
                    release(engine);
                    capacity = Math.max(1, engines.size);
                    if (index !== undefined) pending.push(index);
                    // Let surviving workers drain the queue at reduced concurrency.
                    if (engines.size) return;
                    if (retried) return reject(error);
                    retried = true;
                    startWorker();
                }

                function watch(milliseconds: number) {
                    clearTimeout(engines.get(engine));
                    engines.set(engine, setTimeout(() => {
                        fail(Error("Stockfish stopped responding"));
                    }, milliseconds));
                }

                watch(300_000);
                options.engineConfig?.(engine);
                if (options.verbose) engine.onMessage(console.log);
                engine.onError(fail);
                // Full loads a 99 MB module. Only start the next copy once this
                // one is ready, and never reserve a position while loading.
                await engine.ready().catch(fail);
                if (!engines.has(engine)) return;
                if (full && engines.size < capacity && pending.length > 1) startWorker();

                engine.onMessage(() => {
                    if (engines.has(engine)) watch(90_000);
                });
                while (pending.length) {
                    index = pending.pop()!;
                    const node = stateTreeNodes[index];
                    engine.setPosition(game.initialPosition, stateTreeNodes
                        .slice(0, index + 1)
                        .filter(node => node.state.move)
                        .map(node => node.state.move!.uci)
                    );

                    watch(90_000);
                    const current = index;
                    const lines = await engine.evaluate({
                        depth: options.engineDepth,
                        timeLimit: options.engineTimeLimit
                            ? options.engineTimeLimit * 1000 : undefined,
                        onEngineLine: line => {
                            if (!engines.has(engine)) return;
                            const progress = line.depth === 0 ? 1 : line.depth / options.engineDepth;
                            if (progress > (progresses[current] || 0)) {
                                progresses[current] = progress;
                                options.onProgress?.(getProgress());
                            }
                        }
                    }).catch(fail);
                    if (!lines || !engines.has(engine)) return;
                    progresses[current] = 1;
                    node.state.engineLines = [...node.state.engineLines, ...lines];
                    index = undefined;
                    options.onProgress?.(getProgress());
                    if (++completed === stateTreeNodes.length) resolve(stateTreeNodes);
                }
                release(engine);
            }

            function startWorker() {
                runWorker().catch(reject);
            }

            for (let i = 0; i < (full ? 1 : limit); i++) startWorker();
        }).finally(() => {
            controller.signal.removeEventListener("abort", abort);
            for (const engine of engines.keys()) release(engine);
        });
    }

    return { evaluate: evaluator, controller };
}

export default createGameEvaluator;
