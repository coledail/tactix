import { useTranslation } from "react-i18next";
import { StatusCodes } from "http-status-codes";

import { findNodeRecursively } from "shared/types/game/position/StateTreeNode";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import { reviews } from "@analysis/lib/comparisonReview";
import useReportOptions from "./useReportOptions";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import { analyzeStateTree } from "@analysis/lib/reporter";

function useAnalyzeGame(
    onAnalysisError?: (message: string) => void
) {
    const { t } = useTranslation("analysis");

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
        const analyzeResult = await analyzeStateTree(analysisGame.stateTree, options);

        if (useAnalysisGameStore.getState().analysisGame.stateTree !== analysisGame.stateTree)
            return;

        if (analyzeResult.status != StatusCodes.OK) {
            return onAnalysisError?.(
                t("progressReporter.reportFailed")
            );
        }

        if (!analyzeResult.gameAnalysis) {
            return setAnalysisStatus(AnalysisStatus.INACTIVE);
        }

        const review = reviews.get(analysisGame.stateTree);
        if (review) reviews.set(analyzeResult.gameAnalysis.stateTree, review);
        // Update analyzed game with new analysis object
        setAnalysisGame({
            ...analysisGame,
            ...analyzeResult.gameAnalysis
        });

        // Set current state tree node to equivalent in new tree
        setCurrentStateTreeNode(prev => {
            if (!analyzeResult.gameAnalysis) {
                return prev;
            }

            return findNodeRecursively(
                analyzeResult.gameAnalysis.stateTree,
                node => node.id == prev.id
            ) || prev;
        });

        setAnalysisStatus(AnalysisStatus.INACTIVE);
    };
}

export default useAnalyzeGame;