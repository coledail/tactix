import assert from "node:assert/strict";
import test from "node:test";
import { defaultAnalyzedGame } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { makeArchiveRecord } from "shared/lib/archive";
import { exportCollection } from "../client/src/apps/features/analysis/components/ArchiveDialog/archivePgn.ts";
import { pgnCollection } from "../client/src/apps/features/analysis/components/AnalysisPanel/GameSelection/collection.ts";

test("exported PGN collections preserve archive order and edited variation moves", () => {
    const game = structuredClone(defaultAnalyzedGame);
    addChildMove(game.stateTree, "e4");
    const first = makeArchiveRecord(game, "first");
    addChildMove(game.stateTree, "c4");
    const second = makeArchiveRecord(game, "second");
    const records = [second, first];
    const before = structuredClone(records);
    const games = pgnCollection(exportCollection(records).games.join("\n\n"));
    assert.equal(games.length, 2);
    assert.match(games[0].pgn, /1\. e4 \(1\. c4\)/);
    assert.doesNotMatch(games[1].pgn, /c4/);
    assert.deepEqual(records, before);
});

test("a broken record cannot block valid games or corrupt the archive", () => {
    const game = structuredClone(defaultAnalyzedGame);
    addChildMove(game.stateTree, "e4");
    game.pgn = "1. e5 *";
    const good = makeArchiveRecord(game, "saved");
    const bad = structuredClone(good);
    bad.game.stateTree.children[0].state.fen = "invalid";
    const { games, failed } = exportCollection([bad, good]);
    assert.deepEqual(failed, ["White – Black"]);
    assert.equal(games.length, 1);
    assert.match(games[0], /1\. e4/);
    assert.equal(good.game.pgn, "1. e5 *");
});
