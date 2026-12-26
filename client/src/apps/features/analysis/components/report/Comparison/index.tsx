import React, { useState } from "react";

import { useTranslation } from "react-i18next";
import { Classification } from "shared/constants/Classification";
import { compareMoves } from "shared/lib/reporter/comparison";
import { getNodeChain, serializeNode } from "shared/types/game/position/StateTreeNode";
import iconMiss from "@assets/img/classifications/miss.svg";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";

import * as styles from "./Comparison.module.css";

// Labels survive switching tabs, and are discarded when the game is released.
import { Review, reviews } from "@analysis/lib/comparisonReview";

function percent(value: number | null) {
    return value == null ? "—" : Math.round(value * 100) + "%";
}

function Comparison() {
    const { t } = useTranslation("analysis");
    const game = useAnalysisGameStore(state => state.analysisGame);
    const jump = useAnalysisBoardStore(state => state.setCurrentStateTreeNode);
    const nodes = getNodeChain(game.stateTree).slice(1);
    const [ review, setReview ] = useState<Review>(() =>
        reviews.get(game.stateTree) || { labels: {}, source: "independent" }
    );
    const [ reveal, setReveal ] = useState(false);
    const [ open, setOpen ] = useState(false);
    const { labels, source } = review;
    function update(next: Partial<Review>) {
        const changed = { ...review, ...next };
        reviews.set(game.stateTree, changed);
        setReview(changed);
    }
    const rows = nodes.map(({ id, state }, index) => ({
        ply: index + 1,
        san: state.move?.san ?? "—",
        reference: labels[id] || undefined,
        predicted: state.classification,
        original: state.trickyDetails?.original || state.classification,
        bestDefense: state.trickyDetails?.bestDefense,
        followUp: state.trickyDetails?.followUp,
        rating: state.moveColour && game.players[state.moveColour].rating,
        motif: state.trickyDetails?.motif,
        responseGap: state.trickyDetails?.responseGap
    }));
    const result = compareMoves(rows);
    if (!nodes.length) return null;

    function download() {
        // Keep only the main line, evaluations and labels. No names or raw PGN.
        const positions = [game.stateTree, ...nodes].map(node => {
            const { fen, move, moveColour, engineLines, stockfish10 } = serializeNode({
                ...node, children: []
            }).state;
            return { fen, move, moveColour, engineLines, stockfish10 };
        });
        const file = JSON.stringify({
            format: "tactix-1", source, timeControl: game.timeControl,
            ratings: { white: game.players.white.rating, black: game.players.black.rating },
            positions, rows
        }, null, 2);
        const url = URL.createObjectURL(new Blob([file], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "tactix-comparison.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    return <details className={styles.card} onToggle={event => setOpen(event.currentTarget.open)}>
        <summary>{t("comparison.title")}</summary>
        <p>
            {t("comparison.help")}</p>
        <label>{t("comparison.reference")}{" "}
            <select value={source} onChange={event => update({ source: event.target.value })}>
                <option value="independent">{t("comparison.independent")}</option>
                <option value="authorized">{t("comparison.authorized")}</option>
            </select>
        </label>
        <div className={styles.moves}>
            {open && rows.map((row, index) => {
                const node = nodes[index];
                const [, side, , , , number] = node.parent!.state.fen.split(" ");
                const text = number + (side == "w" ? ". " : "... ") + row.san;
                return <div key={node.id}>
                    <button type="button" onClick={() => jump(node)}>{text}</button>
                    <select aria-label={t("comparison.forMove", { move: text })}
                        value={row.reference || ""}
                        onChange={event => update({
                            labels: { ...labels, [node.id]: event.target.value }
                        })}
                    >
                        <option value="">{t("comparison.unknown")}</option>
                        <option value="tricky">{t("classifications.tricky")}</option>
                        <option value="not-tricky">{t("comparison.notTricky")}</option>
                        {Object.values(Classification).filter(value =>
                            value != Classification.TRICKY
                        ).map(value => <option key={value} value={value}>{t("classifications." + value)}</option>)}
                    </select>
                    {reveal && <span className={result.disagreements.includes(row)
                        ? styles.miss : undefined}>
                        {result.disagreements.includes(row)
                            && <img className={styles.missIcon} src={iconMiss} alt={t("comparison.miss")}/>}
                        {row.predicted || "—"}
                    </span>}
                </div>;
            })}
        </div>
        <label><input type="checkbox" checked={reveal}
            onChange={event => setReveal(event.target.checked)}
        /> {t("comparison.show")}</label>
        <p>
            {t("comparison.results", { scored: result.scored, fp: result.fp, fn: result.fn })}<br/>
            {t("comparison.metrics", { precision: percent(result.precision), recall: percent(result.recall) })}
        </p>
        <button type="button" disabled={!result.scored} onClick={download}>
            {t("comparison.export")}
        </button>
    </details>;
}

export default Comparison;
