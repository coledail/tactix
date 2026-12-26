import { Chess } from "chess.js";

import type { EngineLine } from "shared/types/game/position/EngineLine";
import { assetRoot } from "@/lib/assets";
import EngineVersion from "shared/constants/EngineVersion";
import { STARTING_FEN } from "shared/constants/utils";

// Convert UCI evaluation types to our ones
const uciEvaluationTypes: Record<string, string | undefined> = {
    cp: "centipawn",
    mate: "mate"
};

class Engine {
    private worker: Worker;
    private version: EngineVersion;

    private position = STARTING_FEN;
    private evaluating = false;

    constructor(version: EngineVersion) {
        this.worker = new Worker(assetRoot + "engines/" + version);
        this.version = version;

        this.worker.postMessage("uci");
        this.setPosition(this.position, this.position, []);
    }

    private consumeLogs(
        command: string,
        endCondition: (logMessage: string) => boolean,
        onLogReceived?: (logMessage: string) => void
    ): Promise<void> {
        const worker = this.worker;
        return new Promise((resolve, reject) => {
            function cleanup() {
                worker.removeEventListener("message", onMessage);
                worker.removeEventListener("error", onError);
            }

            function onError(error: unknown) {
                cleanup();
                reject(error);
            }

            function onMessage(event: MessageEvent) {
                const message = String(event.data);
                try {
                    onLogReceived?.(message);
                    if (endCondition(message)) {
                        cleanup();
                        resolve();
                    }
                } catch (error) {
                    onError(error);
                }
            }

            worker.addEventListener("message", onMessage);
            worker.addEventListener("error", onError);
            worker.postMessage(command);
        });
    }

    ready() {
        return this.consumeLogs("isready", log => log === "readyok");
    }

    onMessage(handler: (message: string) => void) {
        this.worker.addEventListener("message", event => {
            handler(String(event.data));
        });

        return this;
    }

    onError(handler: (error: string) => void) {
        this.worker.addEventListener("error", event => {
            handler(String(event.error));
        });

        return this;
    }

    terminate() {
        // A synchronous WASM search can keep a queued "quit" waiting.
        this.worker.terminate();
    }

    setLineCount(lines: number) {
        this.worker.postMessage(`setoption name MultiPV value ${lines}`);
    }

    setPosition(initialFen: string, currentFen: string, moves: string[]) {
        // Stockfish needs the history for repetition. The UI already has the final FEN.
        this.position = currentFen;
        const history = moves.length ? " moves " + moves.join(" ") : "";
        this.worker.postMessage("position fen " + initialFen + history);
    }

    async evaluate(options: {
        depth: number;
        timeLimit?: number;
        onEngineLine?: (line: EngineLine, lines: EngineLine[]) => void;
    }): Promise<EngineLine[]> {
        const engineLines: EngineLine[] = [];

        const maxTimeArgument = options.timeLimit
            ? `movetime ${options.timeLimit}` : "";

        this.evaluating = true;

        await this.consumeLogs(
            `go depth ${options.depth} ${maxTimeArgument}`,
            log => (
                log.startsWith("bestmove")
                || log.includes("depth 0")
            ),
            log => {
                if (!log.startsWith("info depth")) return;
                if (log.includes("currmove")) return;

                // Extract depth and multipv index of line
                const depth = parseInt(log.match(/(?<= depth )\d+/)?.[0] || "");
                if (isNaN(depth)) return;

                const index = parseInt(log.match(/(?<= multipv )\d+/)?.[0] || "") || 1;

                // Extract evaluation type and score
                const scoreMatches = log.match(/ score (cp|mate) (-?\d+)/);

                const evaluationType = uciEvaluationTypes[scoreMatches?.[1] || ""];
                if (
                    evaluationType != "centipawn"
                    && evaluationType != "mate"
                ) return;

                let evaluationScore = parseInt(scoreMatches?.[2] || "");
                if (isNaN(evaluationScore)) return;

                // Make sure evaluations are always from White's view
                if (this.position.includes(" b ")) {
                    evaluationScore = -evaluationScore;
                }

                // Extract UCI moves from pv
                const moveUcis = log.match(/ pv (.*)/)?.at(1)?.split(" ") || [];

                // Convert these to SANs on a temp board
                const moveSans: string[] = [];

                const board = new Chess(this.position);
                for (const moveUci of moveUcis) {
                    moveSans.push(board.move(moveUci).san);
                }

                const newEngineLine: EngineLine = {
                    depth: depth,
                    index: index,
                    evaluation: {
                        type: evaluationType,
                        value: evaluationScore
                    },
                    source: this.version,
                    moves: moveUcis.map((moveUci, moveIndex) => ({
                        uci: moveUci,
                        san: moveSans[moveIndex]
                    }))
                };

                engineLines.push(newEngineLine);
                options.onEngineLine?.(newEngineLine, engineLines);
            }
        ).finally(() => {
            this.evaluating = false;
        });

        return engineLines;
    }

    async stopEvaluation() {
        if (this.evaluating) {
            await this.consumeLogs(
                "stop", log => log.startsWith("bestmove")
            );
        }

        this.evaluating = false;
    }
}

export default Engine;
