// Compare the installed browser WASM builds using the same UCI settings as Tactix.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import { existsSync } from "node:fs";

const engines = new URL("../client/public/engines/", import.meta.url);
const depth = Number(process.argv[2] ?? 16);
const multiPV = Number(process.argv[3] ?? 2);
if (!Number.isInteger(depth) || depth < 1 || depth > 99
    || !Number.isInteger(multiPV) || multiPV < 1 || multiPV > 5)
    throw Error("Usage: node scripts/benchmark-engines.mjs [depth 1-99] [lines 1-5]");

const variants = [
    "stockfish-17-lite-single.js",
    "stockfish-19-single.js",
    "stockfish-19-lite-single.js"
].filter(file => existsSync(new URL(file, engines)));
if (!variants.includes("stockfish-19-single.js"))
    console.log("Stockfish 19 Full is missing. Run npm run prepare:engine -w client first.");
if (!variants.includes("stockfish-19-lite-single.js"))
    console.log("Stockfish 19 Lite is missing. Run npm run prepare:engine -w client first.");
const positions = [
    ["Start", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"],
    ["Opening", "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3"],
    ["Middlegame", "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1"],
    ["Capture", "r4rk1/1pp2ppp/p1p1bn2/2B1q3/4P3/P1NP3P/1PP2PP1/R2QK2R b KQ - 0 11"],
    ["Endgame", "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1"]
];

for (const file of variants) {
    const started = performance.now();
    const child = spawn(process.execPath, [fileURLToPath(new URL(file, engines))], {
        stdio: ["pipe", "pipe", "inherit"],
        windowsHide: true
    });
    const output = createInterface({ input: child.stdout });
    function command(commands, done) {
        return new Promise((resolve, reject) => {
            const lines = [];
            const timer = setTimeout(() => finish(Error("Search timed out: " + file)), 120000);
            function finish(error) {
                clearTimeout(timer);
                output.off("line", onLine);
                child.off("exit", onExit);
                child.off("error", finish);
                if (error) reject(error);
                else resolve(lines);
            }
            function onExit(code) { finish(Error("Engine exited: " + code)); }
            function onLine(line) {
                lines.push(line);
                if (done(line)) finish();
            }
            output.on("line", onLine);
            child.once("exit", onExit);
            child.once("error", finish);
            child.stdin.write(commands.join("\n") + "\n");
        });
    }

    try {
        const uci = await command(["uci"], line => line === "uciok");
        await command([`setoption name MultiPV value ${multiPV}`, "isready"], line => line === "readyok");
        console.log(`\n${file} | ready in ${Math.round(performance.now() - started)} ms`);
        console.log(uci.find(line => line.startsWith("option name Threads")));
        console.log(uci.filter(line => line.startsWith("option name EvalFile")).join("\n"));
        let total = 0;
        let totalNodes = 0;
        for (const [name, fen] of positions) {
            await command(["ucinewgame", "isready"], line => line === "readyok");
            const start = performance.now();
            const logs = await command(["position fen " + fen, "go depth " + depth],
                line => line.startsWith("bestmove"));
            const elapsed = Math.round(performance.now() - start);
            const final = logs.filter(line => /^info depth \d+ .* nodes \d+/.test(line)).at(-1);
            const nodes = Number(final?.match(/\bnodes (\d+)/)?.[1]);
            const nps = Number(final?.match(/\bnps (\d+)/)?.[1]);
            const reached = Number(final?.match(/\bdepth (\d+)/)?.[1]);
            if (reached !== depth || !Number.isFinite(nodes) || !Number.isFinite(nps))
                throw Error(`${file} returned an incomplete search for ${name}`);
            total += elapsed;
            totalNodes += nodes;
            console.log(`${name.padEnd(12)} ${elapsed} ms | depth ${reached} | ${nodes} nodes | ${nps} nps`);
        }
        console.log(`Total: ${total} ms, ${totalNodes} nodes`);
    } finally {
        child.kill();
        output.close();
    }
}
