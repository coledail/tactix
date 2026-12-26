import type AnalyzedGame from "shared/types/game/AnalyzedGame";

export function reportPlayerName(players: AnalyzedGame["players"], side: "white" | "black") {
    const name = players[side].username?.trim();
    // PGN uses "?" for unknown players and the importer supplies side names for missing tags.
    if (!name || name === "?" || name === (side === "white" ? "White" : "Black")) return;
    return name;
}
