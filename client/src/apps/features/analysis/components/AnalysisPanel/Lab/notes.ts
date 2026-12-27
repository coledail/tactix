// Read-only lookup for legacy cross-game notes. New notes belong to a single move.
export function noteKey(fen: string) {
    return "tactix_note_" + fen.split(" ", 4).join(" ");
}
