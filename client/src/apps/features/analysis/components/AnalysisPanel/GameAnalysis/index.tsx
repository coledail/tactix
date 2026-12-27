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

        const visibleTop = list.getBoundingClientRect().top + list.clientTop;
        const visibleBottom = visibleTop + list.clientHeight;
        const moveBounds = activeMove.getBoundingClientRect();
        if (moveBounds.top < visibleTop) {
            list.scrollTop += moveBounds.top - visibleTop - 4;
        } else if (moveBounds.bottom > visibleBottom) {
            list.scrollTop += moveBounds.bottom - visibleBottom + 4;
        }
    }, [currentStateTreeNode]);

    return <div className={styles.moveList} ref={moveListRef} tabIndex={0}>
        <StateTreeEditor stateTreeRootNode={root} onMoveClick={selectMove}/>
    </div>;
}

export default GameAnalysis;
