import type { ArchiveRecord } from "shared/lib/archive";

type Entry = {
    san: string;
    count: number;
    win: number;
    draw: number;
    lose: number;
    unknown: number;
};

function position(fen: string) {
    return fen.split(" ", 4).join(" ");
}

export function buildBook(records: ArchiveRecord[]) {
    const book = new Map<string, Map<string, Entry>>();
    for (const { game } of records) {
        const seen = new Set<string>();
        let node = game.stateTree;
        while (node.children[0]?.mainline) {
            const key = position(node.state.fen);
            node = node.children[0];
            const move = node.state.move;
            // Each saved game contributes only its first visit to a position.
            if (!move || seen.has(key)) continue;
            seen.add(key);
            const moves = book.get(key) ?? new Map<string, Entry>();
            book.set(key, moves);
            const entry = moves.get(move.san) ?? {
                san: move.san, count: 0, win: 0, draw: 0, lose: 0, unknown: 0
            };
            entry.count++;
            entry[game.players.white.result]++;
            moves.set(move.san, entry);
        }
    }

    return (fen: string) => Array.from(book.get(position(fen))?.values() ?? [])
        .sort((a, b) => b.count - a.count);
}
