import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { opera, saavedra } from "../client/src/components/chess/GameSelector/examples.ts";
import parsePgn from "../client/src/lib/games/pgn.ts";
import parseStateTree from "shared/lib/stateTree/parse";
import { getNodeChain } from "shared/types/game/position/StateTreeNode";

test("Opera Game ends in mate and the Saavedra queen variation is stalemate", () => {
    const game = getNodeChain(parseStateTree(parsePgn(opera)));
    assert.equal(game.length, 34);
    assert.ok(new Chess(game.at(-1).state.fen).isCheckmate());
    const study = getNodeChain(parseStateTree(parsePgn(saavedra)));
    const [rook, queen] = study[10].children;
    assert.equal(rook.state.move.san, "c8=R");
    assert.ok(new Chess(getNodeChain(queen).at(-1).state.fen).isStalemate());
});
