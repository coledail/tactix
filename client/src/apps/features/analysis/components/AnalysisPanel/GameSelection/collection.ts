import { split } from "@mliebelt/pgn-parser";

// Only offer a picker for complete tagged exports. Blank lines alone
// (including those inside comments) can also split a single game.
export function pgnCollection(text: string) {
    if (!/\n\r?\n\[/.test(text)) return [];
    const normalized = text.replace(/\r\n?/g, "\n").trim();
    const games = split(normalized);
    if (games.length < 2 || games.some(game => !game.tags || !game.pgn)) return [];
    if (games.map(game => game.all).join("\n\n") !== normalized.replace(/\n\n+/g, "\n\n")) return [];

    return games.map(({ tags, all }) => {
        const white = tags.match(/^\[White\s+"(.*)"\]/m)?.[1] || "?";
        const black = tags.match(/^\[Black\s+"(.*)"\]/m)?.[1] || "?";
        const date = tags.match(/^\[Date\s+"(.*)"\]/m)?.[1];
        return { pgn: all, label: [white + " – " + black, date].filter(Boolean).join(" | ") };
    });
}
