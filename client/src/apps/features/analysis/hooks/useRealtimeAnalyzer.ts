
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

    async function considerRealtimeAnalyze() {
        const { parent, state } = currentStateTreeNode;
        if (!parent) return;

        let analyzedNode;
        let errorMessage;
        if (!parent.state.engineLines.length) {
            errorMessage = "classifiedMoveCard.insufficientLines";
        } else {
            try {
                analyzedNode = (await analyzeNode(currentStateTreeNode, options)).node;
            } catch (error) {
                console.error("Live move analysis failed", {
                    nodeId: currentStateTreeNode.id, move: state.move?.san, fen: state.fen
                }, error);
            }
            if (!analyzedNode) errorMessage = "classifiedMoveCard.unknownError";
        }

        if (analyzedNode?.parent?.state.stockfish10) {
            parent.state.stockfish10 = analyzedNode.parent.state.stockfish10;
        }
        if (analyzedNode) state.opening = analyzedNode.state.opening;

        // Publish cleared grades too, so the board and report drop stale results.
        state.classification = analyzedNode?.state.classification;
        state.trickyDetails = analyzedNode?.state.trickyDetails;
        state.accuracy = analyzedNode?.state.accuracy;

        if (useAnalysisBoardStore.getState().currentStateTreeNode === currentStateTreeNode) {
            setRealtimeClassifyError(errorMessage);
        }
        dispatchCurrentNodeUpdate();
    }

    return considerRealtimeAnalyze;
}

export default useRealtimeAnalyzer;
