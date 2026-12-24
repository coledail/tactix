import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { staticSite } from "@/lib/staticSite";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import useAnalysisSessionStore from "@analysis/stores/AnalysisSessionStore";
import ProgressReporter from "@/components/common/ProgressReporter";

import useAnalyzeGame from "@analysis/hooks/useAnalyzeGame";

function getStatusTitle(status: AnalysisStatus) {
    const statusTitles: Record<string, string | undefined> = {
        [AnalysisStatus.EVALUATING]: "progressReporter.evaluating",
        [AnalysisStatus.AWAITING_CAPTCHA]: staticSite
            ? "progressReporter.classifying" : "progressReporter.awaitingCaptcha"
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

    const {
        analysisSessionToken,
        analysisCaptchaError
    } = useAnalysisSessionStore();

    const analyzeGame = useAnalyzeGame(setAnalysisError);

    // Tab notification for complete analysis
    useEffect(() => {
        if (analysisStatus != AnalysisStatus.AWAITING_CAPTCHA) return;

        if (!document.hasFocus()) {
            document.title = t("progressReporter.completeNotification");
        }

        function focusListener() {
            document.title = staticSite ? "Tactix | Chess analysis" : "WintrChess";
            removeEventListener("focus", focusListener);
        }

        addEventListener("focus", focusListener);
    }, [analysisStatus]);

    // Attempt to classify generated evaluations
    useEffect(() => {
        if (analysisStatus != AnalysisStatus.AWAITING_CAPTCHA) return;

        if (analysisCaptchaError) {
            return setAnalysisError(analysisCaptchaError);
        }

        analyzeGame().catch(() => setAnalysisError(t("progressReporter.reportFailed")));
    }, [
        analysisSessionToken,
        analysisStatus,
        analysisCaptchaError
    ]);

    const statusTitle = getStatusTitle(analysisStatus);

    if (analysisStatus == AnalysisStatus.INACTIVE) return null;

    return <ProgressReporter
        progress={evaluationProgress}
        title={statusTitle ? t(statusTitle) : undefined}
        tooltip={analysisStatus == AnalysisStatus.EVALUATING
            ? t("progressReporter.evaluatingTooltip")
            : t(staticSite ? "progressReporter.classifying" : "progressReporter.captchaTooltip")
        }
        error={analysisError}
    />;
}

export default AnalysisProgress;