import { mkdir, readFile, writeFile, rename, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// Import the licensed upstream artwork verbatim rather than re-creating it.
const source = "https://raw.githubusercontent.com/lichess-org/lila/master/public/piece/merida/";
const directory = fileURLToPath(new URL("../client/public/img/pieces/merida/", import.meta.url));
const names = ["w", "b"].flatMap(colour => [..."KQRBNP"].map(piece => colour + piece + ".svg"));
const optional = process.argv.includes("--optional");

function isSvg(text) {
    return /<svg\b[^>]*>/i.test(text) && /<\/svg>\s*$/i.test(text);
}

await mkdir(directory, { recursive: true });
try {
    const missing = [];
    for (const name of names) {
        const existing = await readFile(join(directory, name), "utf8").catch(() => "");
        if (!isSvg(existing)) missing.push(name);
    }
    if (missing.length) {
        console.log("Preparing Merida chess pieces from Lichess...");
        // Download before writing, so a failed connection cannot leave a partial new set.
        const files = await Promise.all(missing.map(async name => {
            const response = await fetch(source + name, { signal: AbortSignal.timeout(15000) });
            if (!response.ok) throw new Error(name + ": HTTP " + response.status);
            const content = await response.text();
            if (!isSvg(content)) throw new Error(name + ": invalid SVG");
            return { name, content };
        }));
        for (const { name, content } of files) {
            const destination = join(directory, name);
            const temporary = destination + ".download";
            try {
                await writeFile(temporary, content);
                await rename(temporary, destination);
            } finally {
                await unlink(temporary).catch(() => {});
            }
        }
    }
    console.log("Merida: all 12 SVG assets ready.");
} catch (error) {
    console.warn("Could not prepare Merida:", error.cause?.message ?? error.message);
    console.warn("Run npm run prepare:pieces -w client with internet access, or download all twelve SVG files from https://github.com/lichess-org/lila/tree/master/public/piece/merida into client/public/img/pieces/merida/.");
    if (!optional) process.exitCode = 1;
}
