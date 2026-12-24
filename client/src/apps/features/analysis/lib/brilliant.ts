import { Chess } from "chess.js";
import { classicalDepth, isWinningIdea } from "shared/lib/reporter/classification/brilliant";
import type { SerializedStateTreeNode } from "shared/types/game/position/StateTreeNode";
import type Move from "shared/types/game/position/Move";

function classicalMove(worker: Worker, fen: string): Promise<Move> {
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(Error("Stockfish 10 timed out")), 10000);
        let principalMove: string | undefined;
        worker.onerror = event => {
            clearTimeout(timeout);
            reject(Error(event.message));
        };
        worker.onmessage = event => {
            const line = String(event.data);
            if (line.startsWith(`info depth ${classicalDepth} `)) {
                principalMove = line.match(/ pv (\S+)/)?.[1];
            }
            if (!line.startsWith("bestmove ")) return;
            clearTimeout(timeout);
            const uci = line.split(" ")[1];
            if (!principalMove || uci != principalMove) {
                reject(Error("Incomplete Stockfish 10 search"));
                return;
            }
            try {
                const move = new Chess(fen).move(uci);
                resolve({ uci: move.lan, san: move.san });
            } catch (error) {
                reject(error);
            }
        };
        // Clear the hash so earlier searches cannot reveal a continuation.
        worker.postMessage("ucinewgame");
        worker.postMessage("position fen " + fen);
        worker.postMessage("go depth " + classicalDepth);
    });
}

export async function compareWinningIdeas(root: SerializedStateTreeNode, assetRoot: string) {
    let worker: Worker | undefined;
    try {
        let node = root;
        while (node.children.length) {
            const before = node.state;
            node = node.children[0];
            if (before.stockfish10?.depth == classicalDepth
                || !isWinningIdea(before, node.state)) continue;

            if (!worker) {
                const file = typeof WebAssembly == "object" ? "stockfish.wasm.js" : "stockfish.js";
                worker = new Worker(assetRoot + "engines/stockfish-10/" + file);
                worker.postMessage("uci");
            }
            const move = await classicalMove(worker, before.fen);
            before.stockfish10 = { depth: classicalDepth, move };
        }
    } catch (error) {
        // An unavailable comparison must never invent a Brilliant or lose the report.
        console.warn("Could not complete Stockfish 10 comparisons", error);
    } finally {
        worker?.terminate();
    }
}
