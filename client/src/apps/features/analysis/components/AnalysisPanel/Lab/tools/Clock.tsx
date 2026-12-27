import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import { clockHistory } from "../clocks";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

export default function Clock({ root, node, jump }: ToolProps) {
    const { t } = useTranslation("labClock");
    const pgn = useAnalysisGameStore(state => state.analysisGame.pgn);
    const history = useMemo(() => clockHistory(root, pgn), [root, pgn]);
    const [order, setOrder] = useState("game");
    if (!history.length) return <p>{t("empty")}</p>;

    const rows = [...history];
    if (order === "low") rows.sort((a, b) => a.time - b.time);
    if (order === "long") rows.sort((a, b) => (b.spent ?? -1) - (a.spent ?? -1));
    const max = Math.max(1, ...rows.map(row => row.time));
    return <>
        <div className={styles.row}>
            {["game", "low", "long"].map(key =>
                <button key={key} aria-pressed={order === key} onClick={() => setOrder(key)}
                    disabled={key === "long" && !rows.some(row => row.spent !== undefined)}>
                    {t(key)}
                </button>)}
        </div>
        <p>{t("hint")}</p>
        {rows.map(row => <button key={row.node.id} aria-pressed={row.node === node}
            onClick={() => jump(row.node)}>
            <div className={styles.moves} style={{ justifyContent: "space-between" }}>
                <strong>{row.label}</strong>
                <span>{row.time}s　/　{row.spent === undefined ? "—" : row.spent + "s"}</span>
            </div>
            <div style={{
                marginTop: 6, height: 4, background: "currentColor",
                width: row.time / max * 100 + "%"
            }}/>
        </button>)}
    </>;
}
