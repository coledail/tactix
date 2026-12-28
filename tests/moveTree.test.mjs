import assert from "node:assert/strict";
import test from "node:test";
import groupMoves from "../client/src/components/chess/StateTreeEditor/treeParser.ts";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";

function rows(root) {
    return groupMoves(root).map(({ indentCount, moveNumber, nodes }) =>
        [indentCount, moveNumber, ...nodes.map(node => node.state.move.san)]
    );
}

test("a Black-to-move start keeps its FEN move number and increments on White", () => {
    const root = structuredClone(defaultRootNode);
    root.state.fen = root.state.fen.replace(" w KQkq - 0 1", " b KQkq - 0 27");
    const black = addChildMove(root, "e5");
    addChildMove(addChildMove(black, "Nf3"), "Nc6");
    assert.deepEqual(rows(root), [[0, 27, "e5"], [0, 28, "Nf3", "Nc6"]]);
});

test("branching replies keep their own line and indentation when alternatives change", () => {
    const root = structuredClone(defaultRootNode);
    const e4 = addChildMove(root, "e4");
    addChildMove(addChildMove(e4, "e5"), "Nf3");
    addChildMove(e4, "c5");
    addChildMove(addChildMove(root, "d4"), "d5");

    assert.deepEqual(rows(root), [
        [0, 1, "e4"], [1, 1, "d4", "d5"], [0, 1, "e5"], [1, 1, "c5"], [0, 2, "Nf3"]
    ]);
    root.children.pop();
    e4.children.reverse();
    assert.deepEqual(rows(root), [[0, 1, "e4", "c5"], [1, 1, "e5"], [1, 2, "Nf3"]]);
});

test("editing and saving a white move note put Black's reply after the note without splitting other rows", () => {
    const root = structuredClone(defaultRootNode);
    const e4 = addChildMove(root, "e4");
    const e5 = addChildMove(e4, "e5");
    const nf3 = addChildMove(e5, "Nf3");
    const nc6 = addChildMove(nf3, "Nc6");
    const draft = groupMoves(root, e4.id);
    assert.deepEqual(draft.map(group => group.nodes), [[e4], [e5], [nf3, nc6]]);
    e4.state.note = "Centre";
    e5.state.note = "Reply";
    assert.deepEqual(rows(root), [[0, 1, "e4"], [0, 1, "e5"], [0, 2, "Nf3", "Nc6"]]);
    delete e4.state.note;
    assert.deepEqual(rows(root), [[0, 1, "e4", "e5"], [0, 2, "Nf3", "Nc6"]]);
});
