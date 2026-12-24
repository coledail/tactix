import { StateTreeNode, addChildMove } from "shared/types/game/position/StateTreeNode";
import AnalysisTab from "@analysis/constants/AnalysisTab";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";

export function addAnalysisMove(node: StateTreeNode, san: string) {
    // Check before adding the move, since a new extension can become mainline.
    const followsMainline = node.children.some(
        child => child.mainline && child.state.move?.san === san
    );

    const nextNode = addChildMove(node, san);

    const { activeTab, setActiveTab } = useAnalysisTabStore.getState();
    if (activeTab === AnalysisTab.REPORT && !followsMainline) {
        setActiveTab(AnalysisTab.ANALYSIS);
    }

    return nextNode;
}
