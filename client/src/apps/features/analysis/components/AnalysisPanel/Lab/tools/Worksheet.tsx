import React, { useState } from "react";
import { createPortal } from "react-dom";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import { Chess } from "chess.js";
import { useTranslation } from "react-i18next";
import { getNodeChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";
import * as paper from "../Worksheet.module.css";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

const roles = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

function Diagram({ fen }: { fen: string }) {
    const board = new Chess(fen);
    const squares = board.board().flat();
    if (board.turn() === "b") squares.reverse();

    return <div className={"cg-wrap " + paper.board}>
        {squares.map((piece, index) => piece && React.createElement("piece", {
            key: piece.square,
            className: roles[piece.type] + (piece.color === "w" ? " white" : " black"),
            style: { left: (index % 8) * 12.5 + "%", top: Math.floor(index / 8) * 12.5 + "%" }
        }))}
    </div>;
}

export default function Worksheet({ root, node, jump }: ToolProps) {
    const { t } = useTranslation("analysis");
    // Analysis replaces the entire tree while preserving node IDs.
    const [solutions, setSolutions] = useState(false);
    const [ids, setIds] = useState<string[]>([]);
    const tree = getNodeChain(root, true);
    const cards = ids.map(id => tree.find(item => item.id === id)).filter(card => !!card);
    const selected = cards.includes(node);
    function label(card: StateTreeNode) {
        const [, turn, , , , number] = card.state.fen.split(" ");
        return number + " | " + t(turn === "w" ? "labWorksheet.white" : "labWorksheet.black");
    }

    return <>
        <p>{t("labWorksheet.hint")}</p>
        <select aria-label={t("labWorksheet.title")} value={node.id}
            onChange={event => jump(tree.find(item => item.id === event.target.value)!)}>
            {tree.map(item => <option key={item.id} value={item.id}>
                {label(item)} {item.state.move?.san ?? "↦"} {item.mainline ? "" : "↳"}
            </option>)}
        </select>
        <Diagram fen={node.state.fen}/>
        <label><input type="checkbox" checked={solutions} onChange={event => setSolutions(event.target.checked)}/>
            {t("analysis:reviewTools.solutions")}</label>
        <button disabled={!selected && cards.length === 4}
            onClick={() => setIds(selected ? ids.filter(id => id !== node.id) : [...ids, node.id])}>
            {selected ? t("labWorksheet.remove") : t("labWorksheet.add")} | {cards.length}/4
        </button>
        {cards.map((card, index) => <button key={card.id}
            aria-pressed={card === node} onClick={() => jump(card)}>
            #{index + 1} | {label(card)}
        </button>)}
        <button className={styles.primary} disabled={!cards.length} onClick={() => window.print()}>
            {t("labWorksheet.print")}
        </button>
        {cards.length > 0 && createPortal(<article className={paper.sheet}>
            <h2>tactix　/　{t("labWorksheet.title")}</h2>
            <div className={paper.grid}>
                {cards.map((card, index) => <div key={card.id}>
                    <strong>#{index + 1} | {label(card)}</strong>
                    <Diagram fen={card.state.fen}/>
                    <hr/><hr/>
                </div>)}
            </div>
            {solutions && <section style={{ breakBefore: "page" }}>
                <h2>{t("analysis:reviewTools.solutions")}</h2>
                {cards.map((card, i) => <p key={card.id}>#{i + 1} {getTopEngineLine(card.state.engineLines)
                    ?.moves.slice(0, 5).map(move => move.san).join(" ") ?? "—"}</p>)}
            </section>}
        </article>, document.body)}
    </>;
}
