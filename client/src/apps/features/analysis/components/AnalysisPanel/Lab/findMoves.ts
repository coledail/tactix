import { type StateTreeNode, getNodeChain } from "shared/types/game/position/StateTreeNode";

export const filters = {
    all: /./,
    capture: /x/,
    check: /[+#]/,
    castle: /^O-O/,
    promotion: /=/
};

export function findMoves(root: StateTreeNode, query: string, filter: keyof typeof filters) {
    const search = query.trim().toLowerCase().replaceAll("0", "o");
    const results = [];
    for (const node of getNodeChain(root, true)) {
        const move = node.state.move;
        if (!move || !node.parent || !filters[filter].test(move.san)) continue;
        if (!move.san.toLowerCase().includes(search) && !move.uci.includes(search)) continue;
        const [, side, , , , number] = node.parent.state.fen.split(" ");
        const label = number + (side === "w" ? "." : "…") + move.san;
        results.push({ node, label, ply: Number(number) * 2 + Number(side === "b") });
    }
    return results.sort((a, b) => a.ply - b.ply || Number(b.node.mainline) - Number(a.node.mainline));
}
