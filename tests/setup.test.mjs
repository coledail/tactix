import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

test("setup skips current work and repairs missing or stale outputs", t => {
    const cwd = mkdtempSync(join(tmpdir(), "tactix-setup-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    function create(path, content = "") {
        const file = join(cwd, path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, content);
    }
    // Record npm commands without installing anything in the fixture.
    create("npm.mjs", "console.log(process.argv.slice(2).join(' '));");
    const script = fileURLToPath(new URL("../scripts/setup.mjs", import.meta.url));
    const run = (...args) => execFileSync(process.execPath, [script, ...args], {
        cwd, encoding: "utf8", env: { ...process.env, npm_execpath: join(cwd, "npm.mjs") }
    }).trim();

    assert.equal(run("--deps-only"), "ci --no-audit --no-fund");
    create("node_modules/.package-lock.json");
    create("node_modules/typescript/bin/tsc");
    create("node_modules/webpack/package.json");
    create("shared/src/example.ts");
    create("shared/dist/example.js");
    assert.equal(run("--deps-only"), "");
    assert.equal(run(), "run build -w shared");
    create("shared/dist/example.d.ts");
    assert.equal(run(), "");
    utimesSync(join(cwd, "shared/dist/example.js"), 1, 1);
    assert.equal(run(), "run build -w shared");
});
