# Tactix analysis and comparison

## Developing in VS Code

Open the folder containing `client`, `server`, `shared` and the root `package.json`. Choose **Terminal → New Terminal**. Use Node 24 and npm. On a fresh checkout, run `npm ci` once to install the locked dependencies.

```sh
npm run dev:pages
```

Webpack opens Tactix in your default browser. It tries port 8080 first and picks the next free port if needed. If the browser doesn't open, click the **Loopback** URL printed in the terminal. It redirects to `/tactix/`.

The first dev or production build downloads both single-threaded Stockfish.js 19.0.2 builds into `client/public/engines/`. Subsequent runs reuse the files. To prepare them separately, run `npm run prepare:engine -w client`. For manual installation, download the `.js` and `.wasm` files for both `stockfish-19-lite-single` and `stockfish-19-single` from the [pinned release](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2) into that directory. The browser only loads the selected build. The GPLv3 [corresponding source and build instructions](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) are available upstream.

Stockfish 19 Lite (about 1.8 MiB) is the default. Select Stockfish 19 Full (about 95 MiB) before starting a deeper review, or select Stockfish 17 Lite for comparisons. Settings saved with the previous Stockfish 19 default move to Lite on upgrade. Subsequent choices persist. Older reports remain readable.

Merida is the default chess piece theme. Select Standard or Merida under Analysis Settings → Appearance (or Settings → Board and Pieces in the full site). The first dev/build run also retrieves the original GPL-licensed Merida SVGs from Lichess; later runs reuse them. If an offline build cannot fetch them, the board uses Standard until all twelve SVGs are available. Run `npm run prepare:pieces -w client` with internet access and restart/rebuild, or place the original files in `client/public/img/pieces/merida/`. No runtime requests to Lichess are made for these assets.

Full-game analysis uses up to four workers. The live engine pauses during game review and on the Report tab, where the board uses cached evaluations. On the Analysis tab, a live search starts only when the selected position needs more analysis. Run `node scripts/benchmark-engines.mjs` to compare the installed builds at depth 16 with two lines.

Leave the terminal running and save changes in `client/src` or `shared/src`. CSS updates immediately. React Fast Refresh preserves component state where possible. Some changes reload the page. Rerun analysis to see changes to move classifications. Use **Ctrl+C** to stop. Restart after changing Webpack configuration.

If PowerShell blocks npm scripts, use `npm.cmd run dev:pages`. To use a different port, run `npm run dev:pages -- --port 8081`. Add `--no-open` after the double dash to skip opening a browser.

The development server builds in memory. The existing full server instructions are in [hosting.md](hosting.md).

## Checking the production build

Stop the dev server before reusing port 8080. Run the tests and build from the repository root.

```sh
npm test
npm run build:pages
```

To preview the generated files with Python 3, run `python -m http.server 8080 --bind 127.0.0.1 --directory client/dist` and open [the nested preview](http://127.0.0.1:8080/tactix/). The static entry point runs Stockfish and classification locally. Username searches still contact the selected provider. Analysis of a pasted PGN does not require the server, a database, account login, a CAPTCHA or a cloud evaluation. Use the share button to copy PGN or FEN. Server archives and account pages are outside the static build.

Before publishing, test a hard reload on the nested URL, PGN and FEN input, live variations, settings, report navigation, export and the mobile layout. Check that scripts, translations, engine workers and WASM load from the nested path and that no request goes to the server's account or analysis endpoints. Publish only the generated `client/dist/tactix/` directory as the personal site's `tactix/` directory. Preserve the website's existing CNAME, landing page and other directories. Keep the license and source link with the distribution. The build never updates the other repository.

## What the classifier measures

### Brilliant

Tactix compares the selected local modern Stockfish NNUE build with classical Stockfish 10 at depth 8. Enable Brilliant and choose at least two engine lines. The defaults are Stockfish 19 Lite, depth 16 and two lines.

1. The played move must be the selected modern engine's first choice. The evaluation must be at least +2.00 for the mover or a forced mate, both before the move and after it against best defense.
2. The second choice at the same depth must fall below +2.00 and trail by at least one pawn. This rules out disagreements between two winning moves.
3. Stockfish 10 must choose a different legal move from the same position. The info icon next to Brilliant in the report explains the rule. Sacrificing material is optional.

Both modern evaluations must reach depth 10 using the same local engine. Cloud-only results, short time limits and missing comparison data can leave a move with its ordinary grade. Forced moves, enabled opening theory and immediate checkmates retain their existing labels. Brilliant takes precedence over Critical. Accuracy and the evaluation bar use only the regular analysis.

The shallow worker runs only for candidates, resets between positions and closes after the report. Comparison exports include its choice so replay can reproduce the decision. Reanalyze older games to collect that evidence. The thresholds in `shared/src/lib/reporter/classification/brilliant.ts` are Tactix defaults.

The files in `client/public/engines/stockfish-10/` come from [stockfish.js 10.0.2](https://www.npmjs.com/package/stockfish.js/v/10.0.2) under GPLv3. See the [corresponding source and build instructions](https://github.com/niklasf/stockfish.js/tree/e105072e84cf8ee5dd5219e2c5be29c3b8bf8a5a) and bundled `Copying.txt`.

### Tricky

Excellent, Okay and Inaccuracy moves can receive Tricky for an immediate fork, a new mate-in-one threat or a newly unsafe non-pawn piece. The classifier excludes motifs also produced by the engine's first choice. It skips retreats toward the player's home rank and immediate recaptures on the last capture square. These shortcuts can miss real tactical ideas. The engine's first choice, Brilliant, Critical, Mistake and Blunder keep their grades.

Two distinct legal replies from the same source and depth are required. For these immediate tactics, the gap is the defender's expected points lost by choosing the second reply. The threshold is 0.10, reduced to 0.08 below 1000 and raised to 0.12 at 1800 and above. Unknown ratings use 0.10.

A knight can also threaten a fork on its next turn. Both top replies must prevent the fork, while more than half of all legal replies must allow it. The knight must attack at least two kings, queens or rooks belonging to the opponent and survive immediate capture. The engine's preferred move must lack a fork or knight fork threat. Two good defenses can score almost equally, so this rule uses the legal replies in place of the gap threshold. It can also change a move graded Best on evaluation alone when the engine preferred a different move. Both evaluations must be in centipawns.

These are experimental rules. The fraction of legal replies allowing a fork does not estimate how often people play them. The report retains the original grade, response gap, best defense and any fork follow-up for Tricky moves. Accuracy stays based on the original evaluations. The PGN annotation $5 is ambiguous and is never imported as verified evidence.

## Collecting independent reviews

1. Start with a representative mix of [open games](https://database.lichess.org/) or games and labels licensed for this purpose. To measure agreement specifically with Chess.com, obtain permission for a labeled sample and its intended use. See the [user agreement](https://www.chess.com/legal/user-agreement) and [PGN export instructions](https://support.chess.com/en/articles/8705305-how-do-i-get-a-pgn-of-my-game). A raw game or overall accuracy score does not establish individual classifications.
2. Fix the engine version, depth and line count across runs. Use the default classification settings and at least two lines. Review all moves in randomly selected games, including games with no positives. Keep hand-picked puzzles in a separate directory for regression checks.
3. Open **Report → Compare move labels**. Record authorized or independent references for the correct move number and side. Use the binary negative only when sure, and leave unverified moves blank. Use Okay for a reference Good and Critical for Great only if those mappings match the review protocol. Skip unsupported labels when comparing exact grades.
4. Select **Show Tactix labels** to inspect disagreements. Choose a move to jump to the position. Export before closing the game. Save one JSON file per game under the ignored `comparisons/` folder. The file contains the main line, ratings, evaluations, labels and source category. Moves may identify a game even without player names. Keep the exports private.

## Measuring changes

```sh
npm run compare
npm run build -w shared
npm run compare -- --replay
npm run compare -- --replay --holdout
```

The first command scores stored predictions. Replay reruns the current default classifier on stored evaluations without another Stockfish search. An optional directory argument selects a separate corpus. Use separate directories for different reference sources. The tool rejects duplicate games in a corpus. It uses a stable hash of initial position and move sequence to reserve approximately 20% of games. The exact proportion varies on small samples.

Inspect false positives and false negatives by ply. If the underlying grade is ineligible, inspect the engine and grade first. For an eligible move, check the detected motif, defense and gap. The tuning partition sweeps candidate gaps when both positive and negative labels exist. Missing predictions and unknown references are excluded and counted. Precision measures how often a flag is correct. Recall measures how many verified positives were found. F1 balances both. A null metric has insufficient evidence.

Change one rule at a time in `shared/src/lib/reporter/classification/`, add a regression case, rebuild shared and replay the same games. Check precision, recall, sample size and disagreements by rating before settling on a policy. Use the holdout once for a final estimate, with no further tuning against it. The tool never edits the policy automatically.

The scoring and threshold tests can also run without installed project packages on Node 24.

```sh
node --test tests/policy.test.mjs tests/compare.test.mjs
```
