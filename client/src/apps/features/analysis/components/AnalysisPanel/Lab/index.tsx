import React from "react";
import Control from "./tools/Control";
import Retry from "./tools/Retry";
import Spar from "./tools/Spar";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import playBoardSound from "@/lib/boardSounds";
import * as styles from "./Lab.module.css";

export type ToolProps = {
    root: StateTreeNode;
    node: StateTreeNode;
    jump: (target: StateTreeNode) => void;
};

const tools = { labRetry: Retry, labControl: Control, labSpar: Spar };

function jump(target: StateTreeNode) {
    const board = useAnalysisBoardStore.getState();
    if (board.currentStateTreeNode === target) return;
    board.setCurrentStateTreeNode(target);
    playBoardSound(target);
}

export default function Lab() {
    const root = useAnalysisGameStore(state => state.analysisGame.stateTree);
    const node = useAnalysisBoardStore(state => state.currentStateTreeNode);
    const { t } = useTranslation("analysis");
    const selected = useAnalysisTabStore(state => state.tool);
    if (!selected) return <section className={styles.lab}>
        {Object.keys(tools).map(name => <button key={name}
            onClick={() => useAnalysisTabStore.setState({ tool: name as keyof typeof tools })}>
            <strong>{t(name + ".title")}</strong>
            <p>{t("reviewTools." + name)}</p>
        </button>)}
    </section>;
    const Tool = tools[selected];

    return <section className={styles.lab}>
        <div className={styles.toolbar}>
            <button aria-label={t("labMenu.all")} title={t("labMenu.all")} onClick={() => useAnalysisTabStore.setState({ tool: undefined })}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                    <path d="M1 1h7v7H1z M10 1h7v7h-7z M1 10h7v7H1z M10 10h7v7h-7z"/>
                </svg>
            </button>
            <strong>{t(selected + ".title")}</strong>
        </div>
        <Tool root={root} node={node} jump={jump}/>
    </section>;
}
