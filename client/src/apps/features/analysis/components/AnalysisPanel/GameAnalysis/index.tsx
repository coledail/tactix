import React, { useEffect, useRef } from "react";

import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import StateTreeEditor from "@/components/chess/StateTreeEditor";
import playBoardSound from "@/lib/boardSounds";

import * as styles from "./GameAnalysis.module.css";

function selectMove(node: StateTreeNode) {
    const board = useAnalysisBoardStore.getState();
    if (node === board.currentStateTreeNode) return;
    board.setCurrentStateTreeNode(node);
    playBoardSound(node);
}

function GameAnalysis() {
    const root = useAnalysisGameStore(state => state.analysisGame.stateTree);
    const currentStateTreeNode = useAnalysisBoardStore(state => state.currentStateTreeNode);
    const moveListRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const list = moveListRef.current;
        const activeMove = list?.querySelector<HTMLElement>("[data-current-move=true]");
        if (!list || !activeMove) return;

        const bounds = list.getBoundingClientRect();
        const moveBounds = activeMove.getBoundingClientRect();
        if (moveBounds.top < bounds.top) {
            list.scrollTop += moveBounds.top - bounds.top - 6;
        } else if (moveBounds.bottom > bounds.bottom) {
            list.scrollTop += moveBounds.bottom - bounds.bottom + 6;
        }
    }, [currentStateTreeNode]);

    return <div className={styles.moveList} ref={moveListRef} tabIndex={0}>
        <StateTreeEditor stateTreeRootNode={root} onMoveClick={selectMove}/>
    </div>;
}

export default GameAnalysis;
