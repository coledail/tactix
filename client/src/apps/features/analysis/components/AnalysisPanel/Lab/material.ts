import type { PieceSymbol } from "chess.js";
import { pieceValues } from "shared/constants/utils";
import { getNodeChain, getNodeParentChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";

export function material(fen: string) {
    let white = 0, black = 0;
    for (const symbol of fen.split(" ")[0]) {
        const piece = symbol.toLowerCase() as PieceSymbol;
        const value = pieceValues[piece];
        if (!Number.isFinite(value)) continue;
        if (symbol === piece) black += value;
        else white += value;
    }
    return { white, black, balance: white - black };
}

export function exchanges(node: StateTreeNode) {
    const line = getNodeParentChain(node).reverse().concat(getNodeChain(node).slice(1));
    return line.filter(item => !item.parent || /[x=]/.test(item.state.move?.san ?? ""))
        .map(item => {
            const [, turn, , , , number] = (item.parent ?? item).state.fen.split(" ");
            const label = item.parent ? number + (turn === "w" ? "." : "…") + item.state.move?.san : "";
            return { item, label, ...material(item.state.fen) };
        });
}
