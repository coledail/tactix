import { findNodeRecursively } from "shared/types/game/position/StateTreeNode";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import { reviews } from "@analysis/lib/comparisonReview";
import useReportOptions from "./useReportOptions";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import { analyzeStateTree } from "@analysis/lib/reporter";

function useAnalyzeGame() {
    const options = useReportOptions();

    const {
        analysisGame,
        setAnalysisGame
    } = useAnalysisGameStore();

    const setCurrentStateTreeNode = useAnalysisBoardStore(
        state => state.setCurrentStateTreeNode
    );

    const setAnalysisStatus = useAnalysisProgressStore(
        state => state.setAnalysisStatus
    );

    return async () => {
        const report = await analyzeStateTree(analysisGame.stateTree, options);

        if (useAnalysisGameStore.getState().analysisGame.stateTree !== analysisGame.stateTree)
            return;

        const review = reviews.get(analysisGame.stateTree);
        if (review) reviews.set(report.stateTree, review);
        // Update analyzed game with new analysis object
        setAnalysisGame({
            ...analysisGame,
            ...report
        });

        // Set current state tree node to equivalent in new tree
        setCurrentStateTreeNode(prev => findNodeRecursively(
            report.stateTree,
            node => node.id == prev.id
        ) || prev);

        setAnalysisStatus(AnalysisStatus.INACTIVE);
    };
}

export default useAnalyzeGame;