import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { addAnalysisMove } from "@analysis/lib/addAnalysisMove";
import { forcingMoves } from "../forcing";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

function Candidates({ node, jump }: ToolProps) {
    const { t } = useTranslation("labForcing");
    const moves = useMemo(() => forcingMoves(node.state.fen), [node.state.fen]);
    const [selected, setSelected] = useState(0);
    const move = moves[selected];
    if (!move) return <p>{t("empty")}</p>;

    return <>
        <p>{t("hint")}</p>
        <div className={styles.moves}>
            {moves.map(({ san, replies }, index) =>
                <button key={san} aria-pressed={index === selected} onClick={() => setSelected(index)}>
                    {san} · {replies.length}
                </button>)}
        </div>
        <button className={styles.primary} onClick={() => {
            jump(addAnalysisMove(node, move.san));
            useAnalysisBoardStore.getState().dispatchCurrentNodeUpdate();
        }}>{t("play", { move: move.san })}</button>
        <strong>{t("replies")} · {move.replies.length}</strong>
        <div className={styles.moves}>{move.replies.join("  ")}</div>
    </>;
}

export default function Forcing(props: ToolProps) {
    return <Candidates key={props.node.id} {...props}/>;
}
