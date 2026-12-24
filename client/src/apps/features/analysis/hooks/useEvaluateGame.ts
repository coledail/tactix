import { useTranslation } from "react-i18next";

import AnalyzedGame from "shared/types/game/AnalyzedGame";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useSettingsStore from "@/stores/SettingsStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import createGameEvaluator from "../lib/evaluate";
import {
    createAnalysisPublisher,
    getAnalysisWorkerCount,
    progressUpdateInterval
} from "@analysis/lib/analysisResponsiveness";

function useEvaluateGame() {
    const { t } = useTranslation("analysis");

    const settings = useSettingsStore(
        state => state.settings.analysis.engine
    );

    const dispatchCurrentNodeUpdate = useAnalysisBoardStore(
        state => state.dispatchCurrentNodeUpdate
    );

    const {
        setAnalysisStatus,
        setEvaluationProgress,
        setAnalysisError
    } = useAnalysisProgressStore();

    async function evaluateGame(analysisGame: AnalyzedGame) {
        useAnalysisGameStore.getState().setAnalysisSettings(structuredClone(useSettingsStore.getState().settings.analysis));
        setAnalysisError(undefined);
        setEvaluationProgress(0);
        setAnalysisStatus(AnalysisStatus.EVALUATING);

        let lastDisplayedLines = useAnalysisBoardStore.getState().currentStateTreeNode.state.engineLines;
        const progressPublisher = createAnalysisPublisher<number>(progressUpdateInterval, progress => {
            if (useAnalysisProgressStore.getState().evaluationProgress !== progress)
                setEvaluationProgress(progress);
            const lines = useAnalysisBoardStore.getState().currentStateTreeNode.state.engineLines;
            // The board only needs a refresh if its current data changed.
            if (lines !== lastDisplayedLines) {
                lastDisplayedLines = lines;
                dispatchCurrentNodeUpdate();
            }
        });

        const evaluator = createGameEvaluator(analysisGame, {
            engineVersion: settings.version,
            engineDepth: settings.depth,
            engineTimeLimit: settings.timeLimitEnabled
                ? settings.timeLimit : undefined,
            maxEngineCount: getAnalysisWorkerCount(navigator.hardwareConcurrency, settings.workers),
            engineConfig: engine => engine.setLineCount(settings.lines),
            onProgress: progress => progressPublisher.push(progress)
        });

        evaluator.controller.signal.addEventListener("abort", progressPublisher.cancel, { once: true });
        evaluator.evaluate()
            .then(() => {
                if (evaluator.controller.signal.aborted) return;
                progressPublisher.flush(1);
                setAnalysisStatus(AnalysisStatus.CLASSIFYING);
            })
            .catch(err => {
                progressPublisher.cancel();
                if (err == "abort" || evaluator.controller.signal.aborted) return;

                console.error(err);
                setAnalysisError(t("analysisError"));
            });

        return evaluator.controller;
    }

    return evaluateGame;
}

export default useEvaluateGame;
