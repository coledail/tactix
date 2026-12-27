import assert from "node:assert/strict";
import test from "node:test";
import { defaultAnalyzedGame } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { makeArchiveRecord, parseArchiveRecord, restoreArchiveRecord } from "shared/lib/archive";
import renderStateTree from "shared/lib/stateTree/render";

test("move notes survive archive restore and stay private unless opted into PGN", () => {
    const game = structuredClone(defaultAnalyzedGame);
    const first = addChildMove(game.stateTree, "Nf3");
    const second = ["Nf6", "Ng1", "Ng8", "Nf3"].reduce(addChildMove, first);
    first.state.note = "My {idea}";
    assert.equal(second.state.note, undefined);
    const record = parseArchiveRecord(makeArchiveRecord(game, "test"));
    const { stateTree } = restoreArchiveRecord(record).game;
    assert.equal(stateTree.children[0].state.note, first.state.note);
    assert.doesNotMatch(renderStateTree(stateTree), /idea/);
    assert.match(renderStateTree(stateTree, {}, true), /Nf3 \{My  idea \}/);
});
