import React, { useLayoutEffect, useMemo, useState } from "react";
import { Chess, Square, SQUARES } from "chess.js";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { pawnStructure } from "../pawns";
import Pawns from "./Pawns";
import Rays from "./Rays";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

const modes = ["control", "influence", "attacks", "loose", "changes", "king", "pawns", "rays"] as const;
const light = "#0089ff77", dark = "#f2454077", both = "#a450ff88";

export default function Control(props: ToolProps) {
    const { node } = props;
    const { t } = useTranslation("analysis");
    const [mode, setMode] = useState<typeof modes[number]>("control");
    const [target, select] = useState<Square>("e4");
    const fen = node.state.fen;
    const board = useMemo(() => new Chess(fen), [fen]);
    const prev = node.parent?.state.fen;
    const before = useMemo(() => prev && mode === "changes" ? new Chess(prev) : undefined, [mode, prev]);
    const colors = useMemo(() => {
        const map: Partial<Record<Square, string>> = {};
        const kings = SQUARES.filter(s => board.get(s)?.type === "k");
        const pawns = mode === "pawns" ? pawnStructure(fen) : undefined;
        for (const square of SQUARES) {
            const piece = board.get(square);
            const w = board.attackers(square, "w");
            const b = board.attackers(square, "b");
            let color = w.length && b.length ? both : w.length ? light : b.length ? dark : undefined;
            if (mode === "influence") {
                color = w.length === b.length ? color : w.length > b.length ? light : dark;
            } else if (mode === "loose") {
                if (!piece || piece.type === "k" || (piece.color === "w" ? w : b).length) continue;
                color = w.length || b.length ? dark : "#f8c32988";
            } else if (mode === "changes") {
                if (!before) continue;
                const dw = w.length - before.attackers(square, "w").length;
                const db = b.length - before.attackers(square, "b").length;
                if (!dw && !db) continue;
                color = dw === db ? both : dw > db ? light : dark;
            } else if (mode === "attacks") {
                if (![...w, ...b].includes(target)) continue;
            } else if (mode === "king") {
                if (!kings.some(k => Math.abs(k.charCodeAt(0) - square.charCodeAt(0)) <= 1
                    && Math.abs(+k[1] - +square[1]) <= 1)) continue;
            } else if (pawns) {
                const side = piece?.color === "w" ? pawns.white : pawns.black;
                if (side.passed.some(p => p.square === square)) color = "#1db96e99";
                else if (side.isolated.concat(side.doubled).some(p => p.square === square)) color = dark;
                else if (pawns.open.includes(square[0])) color = "#f8c32955";
                else {
                    const white = w.some(s => board.get(s)?.type === "p");
                    const black = b.some(s => board.get(s)?.type === "p");
                    color = white && black ? both : white ? light : black ? dark : undefined;
                }
            } else if (mode === "rays") continue;
            if (color) map[square] = color;
        }
        return map;
    }, [board, fen, mode, before, target]);

    useLayoutEffect(() => {
        useAnalysisBoardStore.setState({ inspection: { colors, target, select } });
        return () => useAnalysisBoardStore.setState({ inspection: undefined });
    }, [colors, target]);

    return <>
        <div className={styles.row}>
            {modes.map(key => <button key={key} aria-pressed={mode === key}
                disabled={key === "changes" && !prev} onClick={() => setMode(key)}>
                {t("reviewTools." + key)}
            </button>)}
        </div>
        {mode === "rays" ? <Rays {...props}/> : <>
            <p>{t("reviewTools." + (mode === "loose" ? "undefended" : mode === "changes" ? "delta" : "legend"))}</p>
            {(["w", "b"] as const).map(side => {
                const attackers = board.attackers(target, side);
                const owner = board.get(target)?.color;
                const previous = before?.attackers(target, side);
                return <strong key={side}>{target} | {t(side === "w" ? "labControl.white" : "labControl.black")}
                    {owner && " " + t(owner === side ? "reviewTools.defender" : "reviewTools.attacker")}
                    {" (" + (previous ? previous.length + " → " : "") + attackers.length + ") "}
                    {attackers.map(s => board.get(s)!.type.toUpperCase() + " " + s).join(", ")}
                </strong>;
            })}
            <p>{t("reviewTools.pinned")}</p>
            {mode === "pawns" && <><p>{t("reviewTools.pawnKey")}</p><Pawns {...props}/></>}
        </>}
    </>;
}
