import React, { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { uniqWith } from "lodash-es";

import { getNodeParentChain } from "shared/types/game/position/StateTreeNode";
import { isEngineLineEqual, pickEngineLines } from "shared/types/game/position/EngineLine";
import AnalysisStatus from "@analysis/constants/AnalysisStatus";
import AnalysisTab from "@analysis/constants/AnalysisTab";
import useRealtimeAnalyzer from "@analysis/hooks/useRealtimeAnalyzer";
import { needsCachedClassification, shouldPauseRealtimeEngine } from "@analysis/lib/realtimeEnginePolicy";
import useSettingsStore from "@/stores/SettingsStore";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useRealtimeEngineStore from "@analysis/stores/RealtimeEngineStore";
import RealtimeEngine from "@analysis/components/RealtimeEngine";

function RealtimeEngineArea() {
    const { settings } = useSettingsStore();

    const { activeTab } = useAnalysisTabStore();
    const busy = useAnalysisProgressStore(state =>
        state.analysisStatus !== AnalysisStatus.INACTIVE && !state.analysisError
    );
    const paused = useAnalysisBoardStore(state => shouldPauseRealtimeEngine(
        activeTab === AnalysisTab.REPORT,
        busy,
        state.currentStateTreeNode
    ));

    const initialPosition = useAnalysisGameStore(
        state => state.analysisGame.initialPosition
    );

    const {
        currentStateTreeNode,
        currentEngineLines
    } = useAnalysisBoardStore(
        useShallow(state => ({
            currentStateTreeNode: state.currentStateTreeNode,
            currentEngineLines: state.currentStateTreeNode.state.engineLines
        }))
    );

    const setDisplayedEngineLines = useRealtimeEngineStore(
        state => state.setDisplayedEngineLines
    );

    const considerRealtimeAnalyze = useRealtimeAnalyzer();

    // A cache hit skips onEvaluationComplete. Retry on entry, since the
    // previous position may have finished evaluating while we were away.
    useEffect(() => {
        if (!paused && needsCachedClassification(currentStateTreeNode)) {
            considerRealtimeAnalyze();
        }
    }, [currentStateTreeNode, paused]);

    // Keep board arrows and the evaluation bar working without a live search.
    const { version } = settings.analysis.engine;
    useEffect(() => {
        if (!paused) return;
        const fen = currentStateTreeNode.state.fen;
        setDisplayedEngineLines(
            pickEngineLines(fen, currentEngineLines, { source: version, count: 1 })
            ?? pickEngineLines(fen, currentEngineLines, { count: 1 })
            ?? []
        );
    }, [paused, currentStateTreeNode, currentEngineLines, version, setDisplayedEngineLines]);

    const playedUciMoves = useMemo(() => (
        paused ? [] : getNodeParentChain(currentStateTreeNode)
            .reverse()
            .filter(node => node.state.move)
            .map(node => node.state.move!.uci)
    ), [paused, currentStateTreeNode]);

    if (paused) return null;

    return <RealtimeEngine
        initialPosition={initialPosition}
        position={currentStateTreeNode.state.fen}
        playedUciMoves={playedUciMoves}
        config={{
            ...settings.analysis.engine,
            timeLimit: settings.analysis.engine.timeLimitEnabled
                ? settings.analysis.engine.timeLimit
                : undefined
        }}
        cachedEngineLines={currentEngineLines}
        onEngineLines={setDisplayedEngineLines}
        onEvaluationComplete={lines => {
            currentStateTreeNode.state.engineLines = uniqWith(
                currentStateTreeNode.state.engineLines.concat(lines),
                isEngineLineEqual
            );

            considerRealtimeAnalyze();
        }}
    />;
}

export default RealtimeEngineArea;
