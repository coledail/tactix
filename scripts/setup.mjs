import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Use the same npm as the parent script, including on Windows (npm.cmd).
function npm(...args) {
    execFileSync(process.execPath, [process.env.npm_execpath, ...args], { stdio: "inherit" });
}

function modified(path) {
    return statSync(path, { throwIfNoEntry: false })?.mtimeMs ?? 0;
}

const installed = modified("node_modules/.package-lock.json");
const manifests = ["package-lock.json", "package.json", "client/package.json", "shared/package.json"];
if (!installed || manifests.some(path => modified(path) > installed) ||
    !modified("node_modules/typescript/bin/tsc") || !modified("node_modules/webpack/package.json")) {
    npm("ci", "--no-audit", "--no-fund");
}

function needsBuild() {
    const baseline = Math.max(modified("shared/tsconfig.json"), modified("node_modules/.package-lock.json"));
    return readdirSync("shared/src", { recursive: true }).some(file => {
        if (!file.endsWith(".ts") && !file.endsWith(".json")) return false;
        const source = Math.max(baseline, modified(join("shared/src", file)));
        const output = join("shared/dist", file);
        if (file.endsWith(".json")) return modified(output) < source;
        return [".js", ".d.ts"].some(ext => modified(output.slice(0, -3) + ext) < source);
    });
}

if (!process.argv.includes("--deps-only") && needsBuild()) {
    npm("run", "build", "-w", "shared");
}
