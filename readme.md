# Tactix

A free client-side chess analysis tool built with React, TypeScript, and Stockfish.

## Development

Use Node.js 24 and run commands from the repository root.

- `npm run dev` starts the browser preview. See the device instructions below.
- `npm run check` prepares shared output and checks client types.
- `npm test` runs regressions. Use `npm run lint` for linting and `npm run build` for production.

These commands run `npm ci` when the npm install metadata or key tools are missing, or a package manifest or lockfile is newer than the installation. Stop running servers before updating dependencies. For a damaged install, run `npm ci` manually.
For a single test, run `npm run setup` then `node --experimental-strip-types --test tests/classifier.test.mjs`. Setup also rebuilds missing or outdated shared outputs. Only the preview and production build download missing Stockfish assets.

Publish the contents of `client/dist/tactix/` to the site's `tactix/` directory.
Build from a clean, publicly accessible commit and publish that exact version
so the source link identifies the deployed code.
The first build retrieves the pinned Stockfish 19 engines; see the engine notices.

After analysis, click Save to store the game in the browser archive. Use the archive
button to reopen, delete, import, or export a complete analysis. JSON backups include
player names and game data; keep them private as appropriate. Browser-local data
may be deleted when clearing site data.

## Review dev in GitHub Codespaces

1. On GitHub, select `dev` and open **Code → Codespaces**. Create a codespace on `dev` using a 2-core machine, or resume your existing one.
2. In the browser terminal, run `git status -sb`. Save any local edits before switching branches or pulling. Run `git switch dev`, `git pull --ff-only origin dev` and `git log -1 --oneline`. Compare the commit with the one Codex reported. If the branches diverge, stop and inspect the changes.
3. Use Node.js 24 (`nvm install 24` if needed). Run `npm run dev`. In **Ports**, forward 3000 if needed, keep it private and open the forwarded URL in Safari. The root redirects to `/tactix/`.
4. Exercise the changed flow. Report the commit, device, steps, expected result and observed behavior with any bug. Stop the codespace from [Your codespaces](https://github.com/codespaces) when finished. Stopped codespaces still use storage.

## Review dev in VS Code on Windows

For local development, install Git, Node.js 24 and VS Code. Use **Git: Clone** in the Command Palette with `https://github.com/coledail/tactix.git`. Open the cloned folder and use the integrated terminal. Select **Command Prompt** if PowerShell blocks npm scripts.

Run the same Git checks and sync commands as in step 2 above, then `npm run dev`. The browser opens on a free local port at `/tactix/`. Run checks in a second terminal.

For the same remote workspace as your iPad, install the **GitHub Codespaces** extension and run **Codespaces: Connect to Codespace**. This uses Codespaces compute while running.

Before moving between separate checkouts, commit and push your changes, then pull on the other device. Git does not sync uncommitted edits or the browser game archive. Export and import games if needed.

## License and attribution

Tactix is a modified version of [WintrChess](https://github.com/WintrCat/wintrchess)
(originally [Game Report](https://github.com/wintrcat/freechess)), by WintrCat
and contributors. Original copyright © wintrchess.com and its contributors.
Modified by Cole Dail, December 2026.

Distributed under the [GNU GPL v3](LICENSE), without warranty. You may
redistribute and modify the software under the terms of that license.
See [third-party notices](THIRD_PARTY_NOTICES.md) and
[developer notes](docs/development.md).
