#!/usr/bin/env bash
set -eu

cd client/dist/tactix
for file in index.html tactix.bundle.js locales/en/analysis.json \
    LICENSE.txt THIRD_PARTY_NOTICES.md FONT_LICENSE.txt DEPENDENCY_LICENSES.txt \
    engines/stockfish-{17,19}-source.txt engines/stockfish-10/{SOURCE.txt,Copying.txt,stockfish.js,stockfish.wasm.js,stockfish.wasm} \
    engines/stockfish-{17-lite,19-lite,19}-single.{js,wasm}; do
    if [[ ! -s "$file" ]]; then
        echo "Missing or empty build artifact: $file" >&2
        exit 1
    fi
done
