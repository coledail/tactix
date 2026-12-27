import type { ArchiveRecord } from "shared/lib/archive";
import { getNodeChain } from "shared/types/game/position/StateTreeNode";

function normalize(text: string) {
    return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ").trim();
}

export function archiveSearchText(game: ArchiveRecord["game"]) {
    const line = getNodeChain(game.stateTree);
    return normalize([
        game.players.white.username, game.players.black.username, game.pgn?.match(/\[Event "([^"]+)"/)?.[1],
        ...new Set(line.map(node => node.state.opening)),
        line.map(node => node.state.move?.san).join(" ")
    ].join(" "));
}

export function archiveQuery(text: string) {
    return normalize(text.replace(/\b\d+\.{1,3}\s*/g, ""));
}
