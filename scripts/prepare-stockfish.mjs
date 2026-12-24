import { createWriteStream } from "node:fs";
import { mkdir, rename, stat, unlink } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// Pinned browser release, not the native desktop Stockfish executable.
const release = "https://github.com/nmrugg/stockfish.js/releases/download/v19.0.2/";
const directory = fileURLToPath(new URL("../client/public/engines/", import.meta.url));
const files = [
    ["stockfish-19-lite-single.js", 28360],
    ["stockfish-19-lite-single.wasm", 1845971],
    ["stockfish-19-single.js", 28260],
    ["stockfish-19-single.wasm", 99169054]
];

async function hasSize(path, size) {
    return (await stat(path).catch(() => null))?.size === size;
}

await mkdir(directory, { recursive: true });
for (const [name, size] of files) {
    const destination = join(directory, name);
    if (await hasSize(destination, size)) continue;
    const temporary = destination + ".download";
    try {
        console.log("Downloading Stockfish.js 19.0.2:", name);
        const response = await fetch(release + name, {
            signal: AbortSignal.timeout(300000)
        });
        if (!response.ok || !response.body) throw Error("HTTP " + response.status);
        await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary));
        if (!await hasSize(temporary, size)) throw Error("Unexpected file size");
        await rename(temporary, destination);
    } catch (error) {
        await unlink(temporary).catch(() => {});
        console.error("Could not prepare Stockfish 19:", error.cause?.message ?? error.message);
        console.error("Download the Lite and Full single-threaded .js and .wasm files into client/public/engines/ from " + release.replace("/download/", "/tag/"));
        process.exitCode = 1;
        break;
    }
}
