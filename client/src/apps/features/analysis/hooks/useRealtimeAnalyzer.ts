
import useReportOptions from "./useReportOptions";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import { analyzeNode } from "@analysis/lib/reporter";

function useRealtimeAnalyzer() {
    const options = useReportOptions();

    const {
        currentStateTreeNode,
        dispatchCurrentNodeUpdate
    } = useAnalysisBoardStore();

    const setRealtimeClassifyError = useAnalysisProgressStore(
        state => state.setRealtimeClassifyError
    );

    function cancelAnalyze(errorString?: string) {
        setRealtimeClassifyError(errorString);
    }

    async function considerRealtimeAnalyze() {
        if (!currentStateTreeNode.parent) return;

        // If there is not enough data for a centipawn comparison
        const parentState = currentStateTreeNode.parent.state;

        if (parentState.engineLines.length == 0) {
            if (!currentStateTreeNode.state.classification) return;

            return cancelAnalyze("classifiedMoveCard.insufficientLines");
        }

        const analyzeNodeResult = await analyzeNode(currentStateTreeNode, options);

        if (!analyzeNodeResult.node)
            return cancelAnalyze("classifiedMoveCard.unknownError");

        // Apply classification and deactivate classifier
        const currentState = currentStateTreeNode.state;
        const analyzedState = analyzeNodeResult.node.state;

        if (analyzeNodeResult.node.parent?.state.stockfish10) {
            parentState.stockfish10 = analyzeNodeResult.node.parent.state.stockfish10;
        }
        currentState.classification = analyzedState.classification;
        currentState.trickyDetails = analyzedState.trickyDetails;
        currentState.accuracy = analyzedState.accuracy;
        currentState.opening = analyzedState.opening;

        if (!analyzedState.classification)
            return cancelAnalyze("classifiedMoveCard.unknownError");

        cancelAnalyze();
        dispatchCurrentNodeUpdate();
    }

    return considerRealtimeAnalyze;
}

export default useRealtimeAnalyzer;
