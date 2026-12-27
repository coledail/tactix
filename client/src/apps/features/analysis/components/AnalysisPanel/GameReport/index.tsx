import React from "react";
import { useTranslation } from "react-i18next";
import Button from "@/components/common/Button";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";
import AnalysisTab from "@analysis/constants/AnalysisTab";

import { getGameAccuracy } from "shared/lib/reporter/accuracy";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import AccuraciesCard from "@analysis/components/report/AccuraciesCard";
import ClassificationCountCard from "@analysis/components/report/ClassificationCountCard";

import Comparison from "@analysis/components/report/Comparison";
import EvaluationGraphArea from "./EvaluationGraphArea";

function GameReport() {
    const { t } = useTranslation("analysis");
    const analysisGame = useAnalysisGameStore(state => state.analysisGame);

    useAnalysisBoardStore(state => state.currentStateTreeNodeUpdate);

    const accuracies = getGameAccuracy(analysisGame.stateTree);
    
    return <>
        <EvaluationGraphArea/>

        <AccuraciesCard
            players={analysisGame.players}
            accuracies={accuracies}
            estimatedRatings={analysisGame.estimatedRatings}
        />

        <ClassificationCountCard analysisGame={analysisGame} />
        <Button onClick={() => useAnalysisTabStore.setState({ activeTab: AnalysisTab.LAB, tool: "labRetry" })}>
            {t("labRetry.title")}
        </Button>
        <Comparison key={analysisGame.stateTree.id}/>
    </>;
}

export default GameReport;