// Positions transpose across games. Ignore the clocks, but preserve side,
// castling rights and en passant because they affect the legal moves.
export function noteKey(fen: string) {
    return "tactix_note_" + fen.split(" ", 4).join(" ");
}

export function saveNote(storage: Storage, fen: string, text: string) {
    if (text.trim()) storage.setItem(noteKey(fen), text);
    else storage.removeItem(noteKey(fen));
}
