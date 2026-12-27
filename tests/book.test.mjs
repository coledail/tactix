import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { buildBook } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/book.ts";

test("archive book ignores side lines and repeated visits and counts unknown results", () => {
    function record(moves, result) {
        const stateTree = structuredClone(defaultRootNode);
        moves.reduce(addChildMove, stateTree);
        addChildMove(stateTree, "d4");
        return { game: { stateTree, players: { white: { result } } } };
    }
    const book = buildBook([
        record(["Nf3", "Nf6", "Ng1", "Ng8", "e4"], "win"),
        record(["e4"], "draw"), record(["Nf3"], "unknown")
    ]);
    const fen = defaultRootNode.state.fen;
    assert.deepEqual(book(fen.replace("0 1", "4 3")), [
        { san: "Nf3", count: 2, win: 1, draw: 0, lose: 0, unknown: 1 },
        { san: "e4", count: 1, win: 0, draw: 1, lose: 0, unknown: 0 }
    ]);
    assert.deepEqual(book(fen.replace(" w ", " b ")), []);
});
