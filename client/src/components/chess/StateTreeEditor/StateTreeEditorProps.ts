import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";

interface StateTreeEditorProps {
    stateTreeRootNode: StateTreeNode;
    onAction: (type: "note" | "line", node: StateTreeNode) => void;
    onMoveClick: (node: StateTreeNode) => void;
}

export default StateTreeEditorProps;
