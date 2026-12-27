import React from "react";
import { useTranslation } from "react-i18next";
import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import * as grid from "@analysis/components/report/ReportGrid.module.css";
import * as styles from "./Swings.module.css";
import { biggestSwings } from "./biggestSwings";

export default function Swings({ root }: { root: StateTreeNode }) {
    const { t } = useTranslation("analysis");
    const { currentStateTreeNode, setCurrentStateTreeNode } = useAnalysisBoardStore();
    const moments = biggestSwings(root);
    if (!moments.length) return null;

    return <details className={grid.wrapper}>
        <summary className={styles.title}>{t("swings.title")}</summary>
        <p className={styles.caption}>{t("swings.caption")}</p>
        {moments.map(({ node, parent, label, before, after }) =>
            <div key={node.id} className={styles.row}>
                <strong>{label}</strong>
                <button aria-pressed={parent === currentStateTreeNode}
                    aria-label={t("swings.before", { move: label }) + " " + before + "%"}
                    onClick={() => setCurrentStateTreeNode(parent)}>{before}%</button>
                <span aria-hidden="true">→</span>
                <button aria-pressed={node === currentStateTreeNode}
                    aria-label={t("swings.after", { move: label }) + " " + after + "%"}
                    onClick={() => setCurrentStateTreeNode(node)}>{after}%</button>
            </div>)}
    </details>;
}
