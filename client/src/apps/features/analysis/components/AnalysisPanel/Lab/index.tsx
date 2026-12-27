/// <reference types="webpack/module" />
import React, { useState } from "react";
import i18next from "i18next";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import playBoardSound from "@/lib/boardSounds";
import { readFavorites, toggleFavorite } from "./favorites";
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

// Load the small dictionaries with Lab, avoiding a request per tool and language.
const locales = import.meta.webpackContext("@assets/locales", { regExp: /^\.\/[^/]+\/lab\w+\.json$/ });
for (const path of locales.keys()) {
    const [, language, file] = path.split("/");
    i18next.addResourceBundle(language, file.slice(0, -5), locales(path));
}

const practice = ["labMate", "labKnight", "labSpar", "labRetry", "labRecall", "labBlindfold", "labWorksheet"];
const board = ["labRays", "labCompare", "labPawns", "labControl", "labForcing", "labDraw", "labTrail", "labLine"];

function normalize(text: string) {
    return text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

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
    const [favorites, setFavorites] = useState(readFavorites);
    const [selected, setSelected] = useState("");
    const [query, setQuery] = useState("");
    const tool = tools.find(item => item.name === selected);

    const results = !query ? tools : tools.filter(item =>
        normalize(t("title", { ns: item.name })).includes(normalize(query))
    );

    if (!tool) return <section className={styles.lab}>
        <input type="search" aria-label={t("labMenu.search")} placeholder={t("labMenu.search")}
            value={query} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing && results.length === 1) {
                    setSelected(results[0].name);
                }
            }}/>
        {!results.length && <p role="status">{t("labMenu.none")}</p>}
        {["favorites", "practice", "board", "review"].map(group => {
            const items = results.filter(item => {
                if (favorites.includes(item.name)) return group === "favorites";
                if (practice.includes(item.name)) return group === "practice";
                if (board.includes(item.name)) return group === "board";
                return group === "review";
            });
            return items.length > 0 && <div key={group} className={styles.menu}>
                <h3>{t("labMenu." + group)}</h3>
                {items.map(item => <button key={item.name} onClick={() => setSelected(item.name)}>
                    {t("title", { ns: item.name })}
                </button>)}
            </div>;
        })}
    </section>;

    return <section className={styles.lab}>
        <div className={styles.toolbar}>
            <button aria-label={t("labMenu.all")} title={t("labMenu.all")} onClick={() => {
                setQuery("");
                setSelected("");
            }}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                    <path d="M1 1h7v7H1z M10 1h7v7h-7z M1 10h7v7H1z M10 10h7v7h-7z"/>
                </svg>
            </button>
            <select aria-label={t("analysisTabBar.lab")} value={tool.name}
                onChange={event => setSelected(event.target.value)}>
                {tools.map(item => <option value={item.name} key={item.name}>
                    {t("title", { ns: item.name })}
                </option>)}
            </select>
            <button aria-pressed={favorites.includes(tool.name)} aria-label={t("labMenu.favorite")}
                title={t("labMenu.favorite")} onClick={() => setFavorites(toggleFavorite(favorites, tool.name))}>
                <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"
                    stroke="currentColor" strokeWidth="2" strokeLinejoin="round"
                    fill={favorites.includes(tool.name) ? "currentColor" : "none"}>
                    <path d="m12 2 3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1z"/>
                </svg>
            </button>
        </div>
        <tool.Component root={root} node={node} jump={jump}/>
    </section>;
}
