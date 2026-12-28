import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";

interface StateTreeEditorProps {
    stateTreeRootNode: StateTreeNode;
    onPaste: (node: StateTreeNode) => void;
    onMoveClick: (node: StateTreeNode) => void;
}

export default StateTreeEditorProps;
