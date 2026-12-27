import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { getNodeChain } from "shared/types/game/position/StateTreeNode";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { pieceTrails } from "../trails";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

export default function Trail({ node, root, jump }: ToolProps) {
    const { t } = useTranslation("labTrail");
    const flipped = useAnalysisBoardStore(state => state.boardFlipped);
    const last = getNodeChain(root).at(-1);
    const pieces = useMemo(() => pieceTrails(root), [root, last]);
    const [origin, setOrigin] = useState("");
    const piece = pieces.find(item => item.origin === origin) ?? pieces[0];
    const points = piece.stops.map(({ square }) => {
        const file = square.charCodeAt(0) - 97;
        const rank = 8 - Number(square[1]);
        return { x: (flipped ? 7 - file : file) + 0.5, y: (flipped ? 7 - rank : rank) + 0.5 };
    });

    return <>
        <p>{t("hint")}</p>
        <select aria-label={t("title")} value={piece.origin} onChange={event => setOrigin(event.target.value)}>
            {pieces.map(item => <option key={item.origin} value={item.origin}>
                {t(item.symbol === item.symbol.toUpperCase() ? "white" : "black")} {item.symbol.toUpperCase()}
                {" · "}{item.origin}　→　{item.stops.at(-1)?.square}　({item.stops.length - 1})
            </option>)}
        </select>
        <svg viewBox="0 0 8 8" style={{ width: "min(100%, 255px)", justifySelf: "center" }}
            aria-hidden="true">
            <defs>
                <pattern id="trail-board" width="2" height="2" patternUnits="userSpaceOnUse">
                    <rect width="2" height="2" fill="var(--color-control)"/>
                    <path d="M0 0h1v1H0z M1 1h1v1H1z" fill="var(--color-border-strong)"/>
                </pattern>
            </defs>
            <rect width="8" height="8" fill="url(#trail-board)"/>
            <polyline fill="none" points={points.map(p => p.x + "," + p.y).join(" ")}
                stroke="var(--color-accent)" strokeWidth=".09"/>
            {points.map(({ x, y }, index) => <g key={index}>
                <circle cx={x} cy={y} r=".34" fill="var(--color-accent)"/>
                <text x={x} y={y + 0.12} textAnchor="middle" fontSize=".34">
                    {piece.stops[index].square}
                </text>
            </g>)}
        </svg>
        <div className={styles.moves}>
            {piece.stops.map(stop => <button key={stop.node.id} aria-pressed={node === stop.node}
                onClick={() => jump(stop.node)}>{stop.node.state.move?.san ?? stop.square}</button>)}
            {piece.capture && <button onClick={() => jump(piece.capture!)}>
                {t("lost")} · {piece.capture.state.move?.san}
            </button>}
        </div>
    </>;
}
