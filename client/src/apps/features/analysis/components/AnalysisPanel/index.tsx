import React, { lazy } from "react";
import { createPortal } from "react-dom";
import Tooltip from "@/components/common/Tooltip";

import AnalysisTab from "@analysis/constants/AnalysisTab";
import useSettingsStore from "@/stores/SettingsStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";
import ClassifiedMoveCard from "@analysis/components/report/ClassifiedMoveCard";
import StateTreeTraverser from "@/components/chess/StateTreeTraverser";

import TabBar from "./TabBar";
import AnalysisProgress from "./AnalysisProgress";
import RealtimeEngineArea from "./RealtimeEngineArea";

import GameSelection from "./GameSelection";
import GameReport from "./GameReport";
import GameAnalysis from "./GameAnalysis";

import AnalysisPanelProps from "./AnalysisPanelProps";
import * as styles from "./AnalysisPanel.module.css";

const Lab = lazy(() => import("./Lab"));
const OptionsToolbar = lazy(() => import("@analysis/components/OptionsToolbar"));

function AnalysisPanel({
    className,
    style
}: AnalysisPanelProps) {
    const settings = useSettingsStore(state => state.settings.analysis);

    const gameAnalysisOpen = useAnalysisGameStore(
        state => state.gameAnalysisOpen
    );

    const currentNode = useAnalysisBoardStore(
        state => state.currentStateTreeNode
    );

    const { activeTab, tool } = useAnalysisTabStore();
    const inLab = activeTab === AnalysisTab.LAB;
    const training = inLab && (tool === "labRetry" || tool === "labSpar");
    
    return <div
        className={`${styles.wrapper} ${className}`}
        style={style}
    >
        <div className={styles.components}>
            <OptionsToolbar/>

            {gameAnalysisOpen && <TabBar/>}

            <div className={styles.details}>
                <AnalysisProgress/>

                {(gameAnalysisOpen && !inLab && settings.engine.enabled)
                    && <RealtimeEngineArea/>
                }
            </div>

            <div className={`${styles.body} ${
                !gameAnalysisOpen ? styles.gameSelectionBody
                    : activeTab == AnalysisTab.ANALYSIS ? styles.analysisBody : ""
            }`}>
                <GameSelection hidden={gameAnalysisOpen}/>
                {gameAnalysisOpen && (activeTab == AnalysisTab.REPORT
                    ? <GameReport/>
                    : inLab ? <React.Suspense fallback={null}><Lab/></React.Suspense>
                        : <GameAnalysis/>
                )}
            </div>

            {gameAnalysisOpen
                && !training
                && currentNode.state.move
                && !settings.classifications.hide
                && (
                    settings.engine.enabled
                    || currentNode.state.classification
                )
                && <ClassifiedMoveCard/>
            }
        </div>

        {gameAnalysisOpen && <div className={styles.traverserContainer}>
            <StateTreeTraverser className={styles.traverser} />
        </div>}

        {createPortal(<Tooltip
            id="analysis-controls"
            positionStrategy="fixed"
            place="bottom"
            delayShow={100}
            opacity={1}
            style={{ zIndex: 20 }}
            globalCloseEvents={{ escape: true, clickOutsideAnchor: true, scroll: true }}
        />, document.body)}
    </div>;
}

export default AnalysisPanel;
