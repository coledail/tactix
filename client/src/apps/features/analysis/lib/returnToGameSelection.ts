import { cloneDeep } from "lodash-es";

import { defaultAnalyzedGame } from "shared/constants/utils";
import AnalysisTab from "@analysis/constants/AnalysisTab";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import useRealtimeEngineStore from "@analysis/stores/RealtimeEngineStore";

export default function returnToGameSelection() {
    if (!useAnalysisGameStore.getState().gameAnalysisOpen) return;

    useAnalysisProgressStore.getState().evaluationController?.abort();
    useAnalysisProgressStore.setState({
        evaluationController: undefined,
        analysisStatus: AnalysisStatus.INACTIVE,
        analysisError: undefined,
        realtimeClassifyError: undefined
    });

    useAnalysisTabStore.setState({ activeTab: AnalysisTab.REPORT, tool: undefined });
    const analysisGame = cloneDeep(defaultAnalyzedGame);
    useAnalysisGameStore.setState({
        archiveId: undefined,
        analysisSettings: undefined,
        gameAnalysisOpen: false,
        analysisGame
    });
    useAnalysisBoardStore.getState().setCurrentStateTreeNode(analysisGame.stateTree);
    useRealtimeEngineStore.getState().setDisplayedEngineLines([]);
}
