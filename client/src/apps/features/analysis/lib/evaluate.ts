import { sum, round } from "lodash-es";

import AnalyzedGame from "shared/types/game/AnalyzedGame";
import EngineVersion from "shared/constants/EngineVersion";
import { StateTreeNode, getNodeChain } from "shared/types/game/position/StateTreeNode";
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
        let stateTreeNodeIndex = 0;
        const engineCount = Math.min(
            options.maxEngineCount || 1,
            stateTreeNodes.length - stateTreeNodeIndex
        );

        let enginesResting = 0;
        const engines = new Set<Engine>();

        return await new Promise<StateTreeNode[]>((res, rej) => {
            // Bring an engine to a new FEN
            function evaluateNextPosition(engine: Engine) {
                const currentStateTreeNodeIndex = stateTreeNodeIndex;
                const currentStateTreeNode = stateTreeNodes[stateTreeNodeIndex];

                if (stateTreeNodeIndex >= stateTreeNodes.length) {
                    engine.terminate();
                    engines.delete(engine);

                    if (++enginesResting == engineCount)
                        res(stateTreeNodes);

                    return;
                }

                engine.setPosition(game.initialPosition, stateTreeNodes
                    .slice(0, stateTreeNodeIndex + 1)
                    .filter(node => node.state.move)
                    .map(node => node.state.move!.uci)
                );

                engine.evaluate({
                    depth: options.engineDepth,
                    timeLimit: options.engineTimeLimit
                        ? options.engineTimeLimit * 1000
                        : undefined,
                    onEngineLine: line => {
                        if (controller.signal.aborted) return;
                        // Depth 0 is given for states with no legal moves
                        const localProgress = line.depth == 0
                            ? 1 : line.depth / options.engineDepth;
                        
                        // Progress value will already exist for cutoff node
                        if (localProgress > (progresses[currentStateTreeNodeIndex] || 0)) {
                            progresses[currentStateTreeNodeIndex] = localProgress;
                            options.onProgress?.(getProgress());
                        }
                    }
                }).then(lines => {
                    if (controller.signal.aborted) return;
                    progresses[currentStateTreeNodeIndex] = 1;

                    currentStateTreeNode.state.engineLines = [
                        ...currentStateTreeNode.state.engineLines,
                        ...lines
                    ];

                    options.onProgress?.(getProgress());
                    evaluateNextPosition(engine);
                }).catch(rej);

                stateTreeNodeIndex++;
            }

            // Start engines on first positions
            for (let i = 0; i < engineCount; i++) {
                const engine = new Engine(options.engineVersion);
                engines.add(engine);

                options.engineConfig?.(engine);

                if (options.verbose) {
                    engine.onMessage(console.log);
                }

                engine.onError(rej);

                evaluateNextPosition(engine);
            }

            controller.signal.addEventListener("abort", () => rej("abort"), { once: true });
        }).finally(() => {
            // A failed or cancelled batch must release every worker before live analysis resumes.
            engines.forEach(engine => engine.terminate());
            engines.clear();
        });
    }

    return { evaluate: evaluator, controller };
}

export default createGameEvaluator;
