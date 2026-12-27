# Tactix

A free client-side chess analysis tool built with React, TypeScript, and Stockfish.

## Development

Requires Node.js 24.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
```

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
3. Use Node.js 24 (`nvm install 24` if needed). Run `npm ci` on first setup and after dependency changes. Run `npm run build -w shared` before type checking if shared output is missing or stale. From the repository root, start the preview with

   ```sh
   npm run dev -- --port 3000 --no-open --allowed-hosts "$CODESPACE_NAME-3000.$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"
   ```

4. In **Ports**, forward port 3000 if needed, keep it private and open its URL in the browser. The root redirects to `/tactix/`. Exercise the changed flow. In a second terminal, run `npm run check -w client` for client types, `npm test` for regressions or `npm run build` for a production build.
5. For later reviews, pull the latest `dev` as above. Report the commit, steps, expected result and observed behavior with any bug. When finished, stop the codespace from [Your codespaces](https://github.com/codespaces) to end compute usage. Stopped codespaces still use storage.

## License and attribution

Tactix is a modified version of [WintrChess](https://github.com/WintrCat/wintrchess)
(originally [Game Report](https://github.com/wintrcat/freechess)), by WintrCat
and contributors. Original copyright © wintrchess.com and its contributors.
Modified by Cole Dail, December 2026.

Distributed under the [GNU GPL v3](LICENSE), without warranty. You may
redistribute and modify the software under the terms of that license.
See [third-party notices](THIRD_PARTY_NOTICES.md) and
[developer notes](docs/development.md).
