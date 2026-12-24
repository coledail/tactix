import { sum, round } from "lodash-es";

import AnalyzedGame from "shared/types/game/AnalyzedGame";
import EngineVersion from "shared/constants/EngineVersion";
import { StateTreeNode, getNodeChain } from "shared/types/game/position/StateTreeNode";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import { staticSite } from "@/lib/staticSite";
import Engine from "@analysis/lib/engine";
import getCloudEvaluation from "./cloudEvaluate";

interface EvaluateMovesOptions {
    engineVersion: EngineVersion;
    maxEngineCount?: number;
    engineDepth: number;
    engineTimeLimit?: number;
    cloudEngineLines: number;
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
        // Apply cloud evaluations where possible
        for (const stateTreeNode of stateTreeNodes) {
            if (staticSite || controller.signal.aborted) break;

            try {
                var cloudEngineLines = await getCloudEvaluation(
                    stateTreeNode.state.fen, options.cloudEngineLines
                );
            } catch {
                break;
            }

            const topCloudLine = getTopEngineLine(cloudEngineLines);
            if (!topCloudLine) break;

            if (topCloudLine.depth < options.engineDepth) break;
            if (cloudEngineLines.length < options.cloudEngineLines) break;

            stateTreeNode.state.engineLines = [
                ...stateTreeNode.state.engineLines,
                ...cloudEngineLines
            ];

            progresses.push(1);
            options.onProgress?.(getProgress());
        }

        if (controller.signal.aborted) throw "abort";

        // Include the last cloud position in the local search, if there was one.
        const evaluatedStateCount = stateTreeNodes.filter(
            node => node.state.engineLines.some(
                line => line.source == EngineVersion.LICHESS_CLOUD
            )
        ).length;

        let stateTreeNodeIndex = Math.max(evaluatedStateCount - 1, 0);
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
                        // Depth 0 is given for states with no legal moves
                        const localProgress = line.depth == 0
                            ? 1 : line.depth / options.engineDepth;
                        
                        // Progress value will already exist for cutoff node
                        progresses[currentStateTreeNodeIndex] = Math.max(
                            progresses[currentStateTreeNodeIndex] || 0,
                            localProgress
                        );

                        options.onProgress?.(getProgress());
                    }
                }).then(lines => {
                    progresses[currentStateTreeNodeIndex] = 1;

                    currentStateTreeNode.state.engineLines = [
                        ...currentStateTreeNode.state.engineLines,
                        ...lines
                    ];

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
