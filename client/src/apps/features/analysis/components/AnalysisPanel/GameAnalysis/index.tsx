import React, { useEffect, useRef, useState } from "react";

import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import StateTreeEditor from "@/components/chess/StateTreeEditor";
import playBoardSound from "@/lib/boardSounds";

import { useTranslation } from "react-i18next";
import Notes from "../Lab/tools/Notes";
import Line from "../Lab/tools/Line";
import Find from "../Lab/tools/Find";
import * as lab from "../Lab/Lab.module.css";
import * as styles from "./GameAnalysis.module.css";

function selectMove(node: StateTreeNode) {
    const board = useAnalysisBoardStore.getState();
    if (node === board.currentStateTreeNode) return;
    board.setCurrentStateTreeNode(node);
    playBoardSound(node);
}

function GameAnalysis() {
    const { t } = useTranslation("analysis");
    const [action, setAction] = useState<"note" | "line" | "find">();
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
    }, [currentStateTreeNode, action]);

    const node = currentStateTreeNode;
    function jump(target: StateTreeNode) {
        selectMove(target);
        setAction(undefined);
    }
    const props = { root, node, jump };
    const labels = { find: t("labFind.title"), line: t("labLine.title"), note: t("reviewTools.note") };
    return <>
        <div className={styles.actions}>
            {(["find", "line", "note"] as const).map(key => <button key={key} aria-pressed={action === key}
                disabled={key === "note" && !node.parent} onClick={() => setAction(action === key ? undefined : key)}>
                {labels[key]}
            </button>)}
        </div>
        {action ? <section className={lab.lab + " " + styles.editor}>
            <strong>{labels[action]} {action !== "find" && node.state.move?.san}</strong>
            {action === "note" ? <Notes key={node.id} {...props}/> : action === "line"
                ? <Line {...props}/> : <Find {...props}/>}
        </section> : <div className={styles.moveList} ref={moveListRef} tabIndex={0}>
            <StateTreeEditor stateTreeRootNode={root} onMoveClick={selectMove} onAction={(type, target) => {
                selectMove(target);
                setAction(type);
            }}/>
        </div>}
        {!action && node.state.note && <button className={styles.note} onClick={() => setAction("note")}>{node.state.note}</button>}
    </>;
}

export default GameAnalysis;
