import { getNodeChain, getNodeParentChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";

export function moveLabel(node: StateTreeNode) {
    if (!node.parent) return "↦";
    const [, turn, , , , number] = node.parent.state.fen.split(" ");
    return number + (turn === "w" ? "." : "…");
}

export function jumpTargets(node: StateTreeNode, input: string) {
    const match = input.trim().match(/^(\d+)(\.{1,3}|…)?$/);
    if (!match) return [];
    const suffix = match[2] === "." ? "." : match[2] ? "…" : "";
    const line = getNodeParentChain(node).reverse().concat(getNodeChain(node).slice(1));
    return line.filter(item => {
        const label = moveLabel(item);
        return item.parent && parseInt(label, 10) === Number(match[1]) && label.endsWith(suffix);
    });
}
