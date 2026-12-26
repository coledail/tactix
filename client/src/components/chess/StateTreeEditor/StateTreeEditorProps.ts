import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";

interface StateTreeEditorProps {
    stateTreeRootNode: StateTreeNode;
    onMoveClick: (node: StateTreeNode) => void;
}

export default StateTreeEditorProps;
