import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { archiveQuery, archiveSearchText } from "../client/src/apps/features/analysis/components/ArchiveDialog/search.ts";

test("archive search normalizes accents, move numbers and spacing and skips side lines", () => {
    const stateTree = structuredClone(defaultRootNode);
    const node = ["e4", "e5", "Nf3"].reduce(addChildMove, stateTree);
    node.state.opening = "King's Knight Opening";
    addChildMove(stateTree, "d4");
    const players = { white: { username: "José" }, black: { username: "Ada" } };
    const text = archiveSearchText({ players, stateTree });
    for (const q of ["Jose", "ADA", "knight", "1.e4  e5 2. Nf3", "1...e5"]) {
        assert.ok(text.includes(archiveQuery(q)), q);
    }
    assert.ok(!text.includes("d4"));
});
