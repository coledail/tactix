import { validateFen } from "chess.js";

// Use a fragment so the position stays out of the HTTP request. Never
// propagate the current query string or an unrelated fragment to the link.
export function positionLink(page: string, fen: string) {
    const url = new URL(page);
    return url.origin + url.pathname + "#fen=" + encodeURIComponent(fen);
}

export function linkedPosition(hash: string) {
    if (!hash.startsWith("#fen=") || hash.length > 512) return;
    const value = new URLSearchParams(hash.slice(1)).get("fen");
    if (value && / [0-9]+ [1-9][0-9]*$/.test(value) && validateFen(value).ok) return value;
}
