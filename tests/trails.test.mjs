import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { pieceTrails } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/trails.ts";

test("castling moves the rook and en passant removes the bypassed pawn", () => {
    const root = structuredClone(defaultRootNode);
    ["e4", "a6", "e5", "d5", "exd6", "e6", "Nf3", "Nf6", "Be2", "Be7", "O-O"].reduce(addChildMove, root);
    const trails = pieceTrails(root);
    assert.deepEqual(trails.find(t => t.origin === "h1").stops.map(s => s.square), ["h1", "f1"]);
    assert.equal(trails.find(t => t.origin === "d7").capture.state.move.san, "exd6");
});

test("a promoted pawn keeps its trail after moving as a knight", () => {
    const root = structuredClone(defaultRootNode);
    root.state.fen = "7k/P7/8/8/8/8/8/4K3 w - - 0 1";
    ["a8=N", "Kg7", "Nb6"].reduce(addChildMove, root);
    assert.deepEqual(pieceTrails(root)[0].stops.map(s => s.square), ["a7", "a8", "b6"]);
});
