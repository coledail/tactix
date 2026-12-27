import { Chess } from "chess.js";
import { getNodeParentChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";

export function sparPosition(node: StateTreeNode) {
    const history = getNodeParentChain(node).reverse();
    const board = new Chess(node.state.fen);
    const key = board.fen().split(" ", 4).join(" ");
    const visits = history.filter(item => item.state.fen.split(" ", 4).join(" ") === key);
    return {
        turn: board.turn(),
        over: board.isGameOver() || visits.length >= 3,
        moves: history.slice(1).map(item => item.state.move!.uci)
    };
}
