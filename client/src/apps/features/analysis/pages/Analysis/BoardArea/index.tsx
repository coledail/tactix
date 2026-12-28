import React, { useCallback } from "react";
import { Move } from "chess.js";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";

import { addAnalysisMove } from "@analysis/lib/addAnalysisMove";
import AnalysisTab from "@analysis/constants/AnalysisTab";
import useSettingsStore from "@/stores/SettingsStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import Board from "@analysis/components/Board/GroundBoard";
import playBoardSound from "@/lib/boardSounds";

import useEvaluation from "./useEvaluation";
import useSuggestionArrows from "./useSuggestionArrows";
import * as styles from "./BoardArea.module.css";

function BoardArea({ availableHeight }: { availableHeight: number }) {
    const settings = useSettingsStore(state => state.settings.analysis);
    const theme = useSettingsStore(state => state.settings.themes);

    const {
        analysisGame,
        gameAnalysisOpen,
        setGameAnalysisOpen
    } = useAnalysisGameStore();

    const setActiveTab = useAnalysisTabStore(state => state.setActiveTab);

    const {
        currentStateTreeNode,
        setCurrentStateTreeNode,
        dispatchCurrentNodeUpdate,
        boardFlipped,
        practiceNode, labArrows
    } = useAnalysisBoardStore();

    const activeTab = useAnalysisTabStore(state => state.activeTab);
    const inLab = gameAnalysisOpen && activeTab === AnalysisTab.LAB;
    const score = useEvaluation();
    const tool = useAnalysisTabStore(state => state.tool);
    const training = inLab && (tool === "labRetry" || tool === "labSpar");
    // Lab has no live engine. Only display a score belonging to this position.
    const evaluation = !inLab ? score : training || !settings.engine.enabled ? undefined
        : getTopEngineLine(currentStateTreeNode.state.engineLines)?.evaluation;
    const suggestionArrows = useSuggestionArrows();

    const addMove = useCallback((move: Move) => {
        const practiceMove = useAnalysisBoardStore.getState().practiceMove;
        if (inLab && practiceMove) return practiceMove(move) === true;

        if (!gameAnalysisOpen) {
            setGameAnalysisOpen(true);
            setActiveTab(AnalysisTab.ANALYSIS);
        }

        const createdNode = addAnalysisMove(currentStateTreeNode, move.san);
        setCurrentStateTreeNode(createdNode);
        playBoardSound(createdNode);

        dispatchCurrentNodeUpdate();

        return true;
    }, [
        inLab, gameAnalysisOpen, setGameAnalysisOpen, setActiveTab,
        currentStateTreeNode, setCurrentStateTreeNode, dispatchCurrentNodeUpdate
    ]);

    return <Board
        className={styles.board}
        style={{
            "--available-height": availableHeight ? `${availableHeight}px` : "100dvh",
            "--profile-count": Number(!!analysisGame.players.white) + Number(!!analysisGame.players.black),
            "--evaluation-width": evaluation ? "34px" : "0px"
        } as React.CSSProperties}
        profileClassName={styles.boardProfile}
        profileStyle={{ borderRadius: "var(--analysis-row-radius)" }}
        whiteProfile={analysisGame.players.white}
        blackProfile={analysisGame.players.black}
        theme={{
            lightSquareColour: theme.board.lightSquareColour,
            darkSquareColour: theme.board.darkSquareColour,
            pieceSet: theme.piece
        }}
        node={inLab && practiceNode || currentStateTreeNode}
        flipped={boardFlipped}
        evaluation={evaluation}
        arrows={inLab ? labArrows : suggestionArrows}
        enableClassifications={!training && !settings.classifications.hide}
        onAddMove={addMove}
    />;
}

export default BoardArea;
