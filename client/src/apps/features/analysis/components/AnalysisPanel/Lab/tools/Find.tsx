import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { classificationNames } from "@analysis/constants/classifications";
import { getNodeChain } from "shared/types/game/position/StateTreeNode";
import { jumpTargets } from "@/components/chess/StateTreeTraverser/jump";
import { filters, findMoves } from "../findMoves";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

export default function Find({ root, node, jump }: ToolProps) {
    const { t } = useTranslation("analysis");
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState<keyof typeof filters>("all");
    const [grade, setGrade] = useState("");
    const grades = new Set(getNodeChain(root, true).map(item => item.state.classification));
    const numeric = /^\d+[.…]*$/.test(query.trim());
    const targets = numeric ? jumpTargets(node, query) : [];
    const matches = findMoves(root, numeric ? "" : query, filter)
        .filter(item => (!numeric || targets.includes(item.node)) && (!grade || item.node.state.classification === grade));
    return <>
        <input type="search" value={query} aria-label={t("labFind.title")}
            onKeyDown={event => {
                if (event.key === "Enter" && matches.length) jump(matches[0].node);
            }}
            placeholder="24…, Nf3, e2e4, +, #" onChange={event => setQuery(event.target.value)}/>
        <select className={styles.grade} value={grade} onChange={event => setGrade(event.target.value)}
            aria-label={t("settings.classifications.title")}>
            <option value="">{t("labFind.all")}</option>
            {[...grades].map(key => key && <option key={key} value={key}>{t(classificationNames[key])}</option>)}
        </select>
        <div className={styles.row}>
            {(Object.keys(filters) as (keyof typeof filters)[]).map(key =>
                <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                    {t("labFind." + key)}
                </button>)}
        </div>
        <p>{t("labFind.results")} | {matches.length}　↳ {t("labFind.variation")}</p>
        <div className={styles.moves}>
            {matches.map(({ node: target, label }) =>
                <button key={target.id} aria-pressed={target === node} onClick={() => jump(target)}>
                    {!target.mainline && "↳ "}{label}
                </button>)}
        </div>
    </>;
}
