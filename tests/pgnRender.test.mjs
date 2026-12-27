import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import renderStateTree from "shared/lib/stateTree/render";

test("PGN export numbers a Black start and its variations from the FEN", () => {
    const root = structuredClone(defaultRootNode);
    root.state.fen = root.state.fen.replace(" w KQkq - 0 1", " b KQkq - 0 27");
    const end = ["e5", "Nf3", "Nc6"].reduce(addChildMove, root);
    addChildMove(root, "d5");
    const pgn = renderStateTree(root, { initialPosition: root.state.fen });
    assert.match(pgn, /27\.\.\. e5 \(27\.\.\. d5\) 28\. Nf3 Nc6/);
    const board = new Chess();
    board.loadPgn(pgn);
    assert.equal(board.fen(), end.state.fen);
});
