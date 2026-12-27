import React, { useLayoutEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import { getTopAlternativeMove } from "@analysis/components/report/ClassifiedMoveCard/getTopAlternativeMove";
import { drillPositions } from "../drills";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

function Attempt({ puzzle }: { puzzle: ReturnType<typeof drillPositions>[number] }) {
    const { t } = useTranslation("labRetry");
    const [guess, setGuess] = useState("");
    const [show, setShow] = useState(false);
    const { answer, turn } = puzzle;
    const correct = guess === answer.san;

    // GroundBoard restores the position when its move callback returns false.
    useLayoutEffect(() => {
        useAnalysisBoardStore.setState({ practiceMove: move => setGuess(move.san) });
        return () => useAnalysisBoardStore.setState({ practiceMove: undefined });
    }, []);

    return <>
        <strong>{t(turn === "w" ? "white" : "black")}</strong>
        <p>{t("prompt")}</p>
        <div role="status">{guess && guess + " · " + t(correct ? "yes" : "again")}</div>
        {show || correct ? <strong>{t("answer")} · {answer.san}</strong>
            : <button onClick={() => setShow(true)}>{t("answer")}</button>}
    </>;
}

export default function Retry({ root, node, jump }: ToolProps) {
    const { t } = useTranslation(["labRetry", "analysis"]);
    const status = useAnalysisProgressStore(state => state.analysisStatus);
    const puzzles = useMemo(() => drillPositions(root, getTopAlternativeMove), [root, status]);
    const active = puzzles.find(puzzle => puzzle.position === node);

    return <>
        <p>{puzzles.length ? t("pick") : t("empty")}</p>
        <div className={styles.row}>
            {puzzles.map(puzzle => <button key={puzzle.position.id}
                aria-pressed={active === puzzle} onClick={() => jump(puzzle.position)}>
                {puzzle.number}{puzzle.turn === "w" ? ". " : "… "}
                {t("analysis:classifications." + puzzle.grade)}
            </button>)}
        </div>
        {active && <Attempt key={node.id} puzzle={active}/>}
    </>;
}
