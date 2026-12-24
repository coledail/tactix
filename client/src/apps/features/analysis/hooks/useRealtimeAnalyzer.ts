import { useState, useEffect } from "react";
import { StatusCodes } from "http-status-codes";

import { useAltcha } from "@/apps/features/analysis/hooks/useAltcha";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import useReportOptions from "./useReportOptions";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import useAnalysisSessionStore from "@analysis/stores/AnalysisSessionStore";
import { analyzeNode } from "@analysis/lib/reporter";

function useRealtimeAnalyzer() {
    const executeCaptcha = useAltcha();

    const options = useReportOptions();

    const {
        analysisSessionToken,
        analysisCaptchaError
    } = useAnalysisSessionStore();

    const {
        currentStateTreeNode,
        dispatchCurrentNodeUpdate
    } = useAnalysisBoardStore();

    const setRealtimeClassifyError = useAnalysisProgressStore(
        state => state.setRealtimeClassifyError
    );

    const [
        classifyStatus,
        setClassifyStatus
    ] = useState(AnalysisStatus.INACTIVE);

    function cancelAnalyze(errorString?: string) {
        setClassifyStatus(AnalysisStatus.INACTIVE);
        setRealtimeClassifyError(errorString);
    }

    // Reattempt classification when CAPTCHA token updates
    useEffect(() => {
        if (classifyStatus != AnalysisStatus.AWAITING_CAPTCHA) return;

        if (analysisCaptchaError) {
            return cancelAnalyze(analysisCaptchaError);
        }

        considerRealtimeAnalyze();
    }, [
        classifyStatus,
        analysisSessionToken,
        analysisCaptchaError
    ]);

    async function considerRealtimeAnalyze() {
        if (!currentStateTreeNode.parent) return;

        // If there is not enough data for a centipawn comparison
        const parentState = currentStateTreeNode.parent.state;

        if (parentState.engineLines.length == 0) {
            if (!currentStateTreeNode.state.classification) return;

            return cancelAnalyze("classifiedMoveCard.insufficientLines");
        }

        const analyzeNodeResult = await analyzeNode(currentStateTreeNode, options);

        // If session is invalid, await a new CAPTCHA solve
        if (analyzeNodeResult.status == StatusCodes.UNAUTHORIZED) {
            executeCaptcha();
            setClassifyStatus(AnalysisStatus.AWAITING_CAPTCHA);

            return;
        }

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
