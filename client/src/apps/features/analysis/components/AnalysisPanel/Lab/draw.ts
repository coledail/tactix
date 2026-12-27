import { Chess } from "chess.js";
import { getNodeParentChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";

function key(fen: string) {
    // FEN imports may list an en passant square even when capture is illegal.
    if (fen.split(" ")[3] !== "-") fen = new Chess(fen).fen();
    return fen.split(" ", 4).join(" ");
}

export function inspectDraw(node: StateTreeNode) {
    const board = new Chess(node.state.fen);
    const history = getNodeParentChain(node).reverse();
    const positions = history.map(item => key(item.state.fen));
    const visits = history.filter((_, index) => positions[index] === positions.at(-1));
    const clock = Number(node.state.fen.split(" ")[4]);
    let status = "live";
    if (board.isCheckmate()) status = "mate";
    else if (board.isStalemate()) status = "stalemate";
    else if (board.isInsufficientMaterial()) status = "material";
    else if (clock >= 150 || visits.length >= 5) status = "automatic";
    else if (clock >= 100 || visits.length >= 3) status = "claim";

    const possibleClaim = clock >= 99 || new Set(positions).size < positions.length;
    const candidates = status !== "live" || !possibleClaim ? [] : board.moves({ verbose: true }).filter(move => {
        const after = key(move.after);
        return Number(move.after.split(" ")[4]) >= 100
            || positions.indexOf(after) !== positions.lastIndexOf(after);
    }).map(move => move.san);

    return { status, clock, visits, candidates };
}
