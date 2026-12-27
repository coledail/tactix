import assert from "node:assert/strict";
import test from "node:test";
import { defaultAnalyzedGame } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { makeArchiveRecord } from "shared/lib/archive";
import { archivePgn } from "../client/src/apps/features/analysis/components/ArchiveDialog/archivePgn.ts";
import { pgnCollection } from "../client/src/apps/features/analysis/components/AnalysisPanel/GameSelection/collection.ts";

test("exported PGN collections preserve archive order and edited variation moves", () => {
    const game = structuredClone(defaultAnalyzedGame);
    addChildMove(game.stateTree, "e4");
    const first = makeArchiveRecord(game, "first");
    addChildMove(game.stateTree, "c4");
    const second = makeArchiveRecord(game, "second");
    const records = [second, first];
    const before = structuredClone(records);
    const games = pgnCollection(archivePgn(records));
    assert.equal(games.length, 2);
    assert.match(games[0].pgn, /1\. e4 \(1\. c4\)/);
    assert.doesNotMatch(games[1].pgn, /c4/);
    assert.deepEqual(records, before);
});
