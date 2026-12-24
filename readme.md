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

## License and attribution

Tactix is a modified version of [WintrChess](https://github.com/WintrCat/wintrchess)
(originally [Game Report](https://github.com/wintrcat/freechess)), by WintrCat
and contributors. Original copyright © wintrchess.com and its contributors.
Modified by Cole Dail, December 2026.

Distributed under the [GNU GPL v3](LICENSE), without warranty. You may
redistribute and modify the software under the terms of that license.
See [third-party notices](THIRD_PARTY_NOTICES.md) and
[developer notes](docs/development.md).
