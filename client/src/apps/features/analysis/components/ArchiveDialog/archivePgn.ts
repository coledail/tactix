import type { ArchiveRecord } from "shared/lib/archive";
import { deserializeNode } from "shared/types/game/position/StateTreeNode";
import renderStateTree from "shared/lib/stateTree/render";

export function exportCollection(records: ArchiveRecord[]) {
    const games: string[] = [];
    const failed: string[] = [];
    for (const record of records) {
        try {
            const { game } = record;
            games.push(renderStateTree(deserializeNode(game.stateTree), game));
        } catch {
            const { white, black } = record.game.players;
            failed.push(white.username + " – " + black.username);
        }
    }
    return { games, failed };
}
