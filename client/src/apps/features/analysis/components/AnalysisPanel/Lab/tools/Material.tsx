import React from "react";
import { useTranslation } from "react-i18next";
import { exchanges, material } from "../material";
import type { ToolProps } from "..";
import * as styles from "../Material.module.css";

export default function Material({ node, jump }: ToolProps) {
    const { t } = useTranslation("labMaterial");
    const rows = exchanges(node);
    const max = Math.max(1, ...rows.map(row => Math.abs(row.balance)));
    const { white, black } = material(node.state.fen);

    return <>
        <div className={styles.score}>
            <strong>{t("black")} {black}</strong>
            <strong>{t("white")} {white}</strong>
        </div>
        <p>{t("hint")}</p>
        <div className={styles.chart}>
            {rows.map(({ item, label, balance }) =>
                <button key={item.id} aria-pressed={node === item} onClick={() => jump(item)}>
                    <span>{label || t("start")}</span>
                    <span className={styles.axis}>
                        <span style={{
                            width: Math.abs(balance) * 50 / max + "%",
                            left: 50 + Math.min(0, balance) * 50 / max + "%",
                            background: balance < 0 ? "var(--color-black)" : "var(--color-evaluation-light)"
                        }}/>
                    </span>
                    <span>{balance > 0 && "+"}{balance}</span>
                </button>)}
        </div>
    </>;
}
