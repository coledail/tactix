import React, { useState } from "react";
import { Chess, SQUARES } from "chess.js";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useSettingsStore from "@/stores/SettingsStore";
import { usePieceTheme } from "@/lib/pieceThemes";
import * as ground from "@analysis/components/Board/Ground.module.css";
import * as compare from "../Compare.module.css";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

const roles = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

export default function Compare({ node }: ToolProps) {
    const { t } = useTranslation("labCompare");
    const flipped = useAnalysisBoardStore(state => state.boardFlipped);
    const theme = useSettingsStore(state => state.settings.themes);
    const { resolvedTheme } = usePieceTheme(theme.piece);
    const [reference, setReference] = useState(node.parent?.state.fen ?? node.state.fen);
    const [live, setLive] = useState(false);
    const before = new Chess(reference);
    const after = new Chess(node.state.fen);
    const board = live ? after : before;
    const changes = SQUARES.filter(square => {
        const a = before.get(square), b = after.get(square);
        return a?.type !== b?.type || a?.color !== b?.color;
    });
    const squares = flipped ? [...SQUARES].reverse() : SQUARES;

    return <>
        <p>{t("hint")}</p>
        <div className={styles.row}>
            <button aria-pressed={!live} onClick={() => setLive(false)}>{t("pin")}</button>
            <button aria-pressed={live} onClick={() => setLive(true)}>{t("live")}</button>
        </div>
        <div className={"cg-wrap " + ground.surface + " " + compare.diagram} data-pieces={resolvedTheme}>
            {squares.map((square, index) => {
                const piece = board.get(square);
                const light = (index % 8 + Math.floor(index / 8)) % 2 === 0;
                return <div key={square} className={compare.square}
                    data-changed={changes.includes(square)}
                    style={{ background: light ? theme.board.lightSquareColour : theme.board.darkSquareColour }}>
                    {piece && React.createElement("piece", {
                        className: roles[piece.type] + (piece.color === "w" ? " white" : " black")
                    })}
                </div>;
            })}
        </div>
        <strong>{board.moveNumber()} · {t(board.turn())}</strong>
        <div className={styles.moves}>{t("changed")} · {changes.join(" ") || "—"}</div>
        <button disabled={reference === node.state.fen} onClick={() => {
            setReference(node.state.fen);
            setLive(false);
        }}>{t("replace")}</button>
    </>;
}
