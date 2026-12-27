/// <reference types="webpack/module" />
import React, { useState } from "react";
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

// Each experiment owns one component and a matching lab<Name> namespace.
// Discover them inside this lazy chunk so individual tools can be reverted.
const modules = import.meta.webpackContext("./tools", { regExp: /\.tsx$/, recursive: false });
const tools = modules.keys().map(path => ({
    name: "lab" + path.slice(2, -4),
    Component: (modules(path) as { default: React.ComponentType<ToolProps> }).default
}));

function jump(target: StateTreeNode) {
    const board = useAnalysisBoardStore.getState();
    if (board.currentStateTreeNode === target) return;
    board.setCurrentStateTreeNode(target);
    playBoardSound(target);
}

export default function Lab() {
    const root = useAnalysisGameStore(state => state.analysisGame.stateTree);
    const node = useAnalysisBoardStore(state => state.currentStateTreeNode);
    const { t } = useTranslation(["analysis", ...tools.map(tool => tool.name)]);
    const [selected, setSelected] = useState("labReplay");
    const { Component, name } = tools.find(tool => tool.name === selected) ?? tools[0];

    return <section className={styles.lab}>
        <select aria-label={t("analysisTabBar.lab")} value={name}
            onChange={event => setSelected(event.target.value)}>
            {tools.map(tool => <option value={tool.name} key={tool.name}>
                {t("title", { ns: tool.name })}
            </option>)}
        </select>
        <Component root={root} node={node} jump={jump}/>
    </section>;
}
