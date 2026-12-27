# Tactix

Tactix runs chess analysis in the browser using React, TypeScript and Stockfish.

## Keep changes small

- Start with the requested behavior. Trace the existing code path, make the smallest complete change, and check it before expanding scope.
- Prefer removing a redundant branch or reusing an existing component over adding another layer. Keep one-off logic local.
- Add dependencies, settings, abstractions or fallback paths only when the current task needs them. Skip unrelated cleanup and preserve other edits.
- Document non-obvious decisions briefly where they matter. Link to the source instead of copying it. Update this map when a listed entry point moves.
- Separate related UI values with ` | `, spacing, or separate rows. Avoid middle dots as separators. Use natural punctuation for screen reader labels.

## Where to start

- Analysis screen: [page](client/src/apps/features/analysis/static.tsx), [styles](client/src/apps/features/analysis/static.module.css), [analysis panel](client/src/apps/features/analysis/components/AnalysisPanel/).
- Reusable UI: [chess components](client/src/components/chess/) and [common controls](client/src/components/common/).
- Move grading: [classification code](shared/src/lib/reporter/classification/) and [classifier rules](docs/development.md).
- Regression coverage: [tests](tests/). Setup and publishing: [README](readme.md).

## Fast feedback

Use Node.js 24 from the repository root. Skip setup for docs and read-only reviews. Root dev, check, test, lint and build commands handle dependency setup. Only dev and production builds need Stockfish.

- UI: `npm run dev`, then exercise the changed flow at `/tactix/`.
- Client TypeScript: use `npm run check` for a quick type check.
- Logic: add or adjust a focused regression test for changed behavior. Prepare dependencies and shared output before a single test, for example:
  ```sh
  npm run setup
  node --experimental-strip-types --test tests/classifier.test.mjs
  ```
- For broader changes, run `npm test` and `npm run lint`. Check production builds with `npm run build` (first run downloads Stockfish 19).
- For documentation-only changes, verify links and commands against the repository instead of rebuilding the app.

## GitHub Codespaces review workflow

- Before editing, fetch origin and switch to `dev`. Fast-forward from `origin/dev` and preserve any local work. Resolve divergence with the user if needed.
- Run the relevant checks above and commit only the requested changes with a descriptive message.
- Unless the user specifies otherwise, every request that changes files includes a request to push the resulting commits to `origin/dev` for [browser review in Codespaces](readme.md#review-dev-in-github-codespaces), even when the user does not mention pushing or name a branch.
- Never push to or merge into `main` without explicit approval for that specific action. Never force-push on any branch.
- Verify the remote commit and report its hash, changed files and check results. If syncing or pushing fails, explain what remains local.

## Context efficiency

- Start with the map above or a targeted `rg` search. Read relevant sections and skip generated files, lockfiles and bundled assets unless the task involves them.
- Check `git diff --stat`, then review the actual changes. Keep successful logs short and show actionable failure details.
- Use progress updates for discoveries, decisions and blockers. Make the final reply a self-contained handoff for a fresh chat. Include the behavior changed, key paths or symbols, why consequential decisions were made, checks and results, and any remaining risks or next step. Include the verified commit when pushed.
- Record lasting constraints near the code or in relevant docs. Avoid duplicating them in chat or relying on chat history alone.
