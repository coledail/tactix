import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";

export interface LineGroupProps {
    indentCount: number;
    moveNumber: number;
    nodes: StateTreeNode[];
}

export default function groupMoves(root: StateTreeNode, editingNote?: string) {
    const groups: LineGroupProps[] = [];

    function visit(node: StateTreeNode, indentCount: number, moveNumber: number, group?: LineGroupProps) {
        const [first, ...variations] = node.children;
        if (!first) return;

        // A reply with its own alternatives needs a new line if the parent also branches.
        // A note belongs immediately below its move, before the opponent's reply.
        const splitReply = node.state.note || node.id === editingNote
            || (variations.length && node.parent && node.parent.children.length > 1);
        if (group && first.state.moveColour === "black" && !splitReply) {
            group.nodes.push(first);
        } else {
            group = { indentCount, moveNumber, nodes: [first] };
            groups.push(group);
        }

        const nextNumber = first.state.moveColour === "black" ? moveNumber + 1 : moveNumber;
        for (const child of variations) {
            const variation = { indentCount: indentCount + 1, moveNumber, nodes: [child] };
            groups.push(variation);
            visit(child, indentCount + 1, nextNumber, variation);
        }
        visit(first, indentCount, nextNumber, group);
    }

    visit(root, 0, Number(root.state.fen.split(" ")[5]) || 1);
    return groups;
}
