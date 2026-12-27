import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { filters, findMoves } from "../findMoves";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

export default function Find({ root, node, jump }: ToolProps) {
    const { t } = useTranslation("labFind");
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState<keyof typeof filters>("all");
    const matches = findMoves(root, query, filter);
    return <>
        <input type="search" value={query} aria-label={t("title")}
            placeholder="Nf3, e2e4, c6, O-O…" onChange={event => setQuery(event.target.value)}/>
        <div className={styles.row}>
            {(Object.keys(filters) as (keyof typeof filters)[]).map(key =>
                <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                    {t(key)}
                </button>)}
        </div>
        <p>{t("results")} · {matches.length}　↳ {t("variation")}</p>
        <div className={styles.moves}>
            {matches.map(({ node: target, label }) =>
                <button key={target.id} aria-pressed={target === node} onClick={() => jump(target)}>
                    {!target.mainline && "↳ "}{label}
                </button>)}
        </div>
    </>;
}
