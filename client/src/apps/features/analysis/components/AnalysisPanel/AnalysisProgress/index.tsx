import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";

import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import ProgressReporter from "@/components/common/ProgressReporter";

import useAnalyzeGame from "@analysis/hooks/useAnalyzeGame";

function getStatusTitle(status: AnalysisStatus) {
    const statusTitles: Record<string, string | undefined> = {
        [AnalysisStatus.EVALUATING]: "progressReporter.evaluating",
        [AnalysisStatus.CLASSIFYING]: "progressReporter.classifying"
    };

    return statusTitles[status];
}

function AnalysisProgress() {
    const { t } = useTranslation("analysis");

    const {
        evaluationProgress,
        analysisStatus,
        analysisError,
        setAnalysisError
    } = useAnalysisProgressStore();

    const analyzeGame = useAnalyzeGame(setAnalysisError);

    // Tab notification for complete analysis
    useEffect(() => {
        if (analysisStatus != AnalysisStatus.CLASSIFYING) return;

        const pageTitle = document.title;
        if (!document.hasFocus()) {
            document.title = t("progressReporter.completeNotification");
        }

        function focusListener() {
            document.title = pageTitle;
            removeEventListener("focus", focusListener);
        }

        addEventListener("focus", focusListener);
        return () => removeEventListener("focus", focusListener);
    }, [analysisStatus]);

    // Attempt to classify generated evaluations
    useEffect(() => {
        if (analysisStatus != AnalysisStatus.CLASSIFYING) return;

        analyzeGame().catch(() => setAnalysisError(t("progressReporter.reportFailed")));
    }, [
        analysisStatus
    ]);

    const statusTitle = getStatusTitle(analysisStatus);

    if (analysisStatus == AnalysisStatus.INACTIVE) return null;

    return <ProgressReporter
        progress={evaluationProgress}
        title={statusTitle ? t(statusTitle) : undefined}
        tooltip={analysisStatus == AnalysisStatus.EVALUATING
            ? t("progressReporter.evaluatingTooltip")
            : t("progressReporter.classifying")
        }
        error={analysisError}
    />;
}

export default AnalysisProgress;