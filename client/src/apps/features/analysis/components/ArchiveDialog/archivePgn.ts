import type { ArchiveRecord } from "shared/lib/archive";
import { deserializeNode } from "shared/types/game/position/StateTreeNode";
import renderStateTree from "shared/lib/stateTree/render";

export function archivePgn(records: ArchiveRecord[]) {
    return records.map(({ game }) =>
        renderStateTree(deserializeNode(game.stateTree), game)
    ).join("\n\n");
}
