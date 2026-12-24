import AnalyzedGame from "shared/types/game/AnalyzedGame";
import { StateTreeNode } from "shared/types/game/position/StateTreeNode";

interface ShareDialogProps {
    game: AnalyzedGame;
    currentNode: StateTreeNode;
    onClose: () => void;
}

export default ShareDialogProps;