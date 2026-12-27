import React, { useMemo, useState } from "react";
import { Chess, Square, SQUARES } from "chess.js";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import type { ToolProps } from "..";
import * as styles from "../Control.module.css";

export default function Control({ node }: ToolProps) {
    const { t } = useTranslation("labControl");
    const flipped = useAnalysisBoardStore(state => state.boardFlipped);
    const [target, setTarget] = useState<Square>("e4");
    const board = useMemo(() => new Chess(node.state.fen), [node.state.fen]);
    const squares = flipped ? [...SQUARES].reverse() : SQUARES;

    function sources(side: "w" | "b") {
        return board.attackers(target, side).map(square =>
            board.get(square)!.type.toUpperCase() + " " + square
        ).join(" · ") || "—";
    }

    return <>
        <div className={styles.legend}>
            <span>{t("white")}</span>
            <span>{t("both")}</span>
            <span>{t("black")}</span>
        </div>
        <div className={styles.map}>
            {squares.map(square => {
                const w = board.attackers(square, "w").length;
                const b = board.attackers(square, "b").length;
                return <button key={square} onClick={() => setTarget(square)}
                    aria-label={square + ", " + t("white") + " " + w + ", " + t("black") + " " + b}
                    aria-pressed={target === square}
                    data-side={w && b ? "both" : w ? "w" : b ? "b" : ""}>
                    {square}
                </button>;
            })}
        </div>
        <strong>{target} · {t("white")} {sources("w")}</strong>
        <strong>{target} · {t("black")} {sources("b")}</strong>
        <p>{t("hint")}</p>
    </>;
}
