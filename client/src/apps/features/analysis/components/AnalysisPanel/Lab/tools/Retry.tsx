import React, { useLayoutEffect, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { getNodeChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import { Classification } from "shared/constants/Classification";
import { Chess, type Move } from "chess.js";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import { getTopAlternativeMove } from "@analysis/components/report/ClassifiedMoveCard/getTopAlternativeMove";
import { assessAttempt, drillPositions } from "../drills";
import { matePuzzle, type MatePuzzle } from "../mate";
import { forcingMoves } from "../forcing";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

interface Puzzle {
    position: StateTreeNode;
    answers: string[];
    turn: string;
    priority: number;
}

function Attempt({ puzzle }: { puzzle: Puzzle }) {
    const { t } = useTranslation("analysis");
    const [guess, setGuess] = useState<Move>();
    const [hint, setHint] = useState(0);
    const { answers, position, turn } = puzzle;
    const exact = !!guess && answers.includes(guess.san);
    const alternative = guess && !exact && puzzle.priority !== 0 ? assessAttempt(position, guess) : false;
    const revealed = hint >= 4 || exact || alternative;
    const top = getTopEngineLine(position.state.engineLines);
    const forcing = useMemo(() => forcingMoves(position.state.fen), [position]);
    const played = position.children[0];

    useLayoutEffect(() => {
        useAnalysisBoardStore.setState({ practiceMove: move => setGuess(move) });
        return () => useAnalysisBoardStore.setState({ practiceMove: undefined });
    }, []);

    return <>
        <strong>{t("labRetry." + (turn === "w" ? "white" : "black"))}</strong>
        <p>{t("reviewTools.try")}</p>
        <div role="status">{guess && guess.san + " | " + (exact ? t("labRetry.yes")
            : alternative ? t("reviewTools.alternate") : alternative === undefined
                ? t("reviewTools.unknown") : t("labRetry.again"))}</div>
        {hint >= 1 && <p>{t("labForcing.title")} | {hint < 3 ? forcing.length : forcing.map(item => item.san).join(", ") || "—"}</p>}
        {hint >= 2 && <p>{t("reviewTools.from")} {answers.map(answer =>
            new Chess(position.state.fen).move(answer).from).join(", ")}</p>}
        {revealed ? <>
            <p>{t("reviewTools.played")} {played.state.move?.san} {getTopEngineLine(played.state.engineLines)
                ?.moves.slice(0, 3).map(move => move.san).join(" ")}</p>
            <strong>{t("labRetry.answer")} | {answers.join(", ")}</strong>
            {top && top.moves[0]?.san === answers[0] && <p>{top.moves.slice(0, 5).map(move => move.san).join(" ")}</p>}
        </> : <div className={styles.row}>
            {hint < 3 && <button onClick={() => setHint(hint + 1)}>{t("reviewTools.hint")}</button>}
            <button onClick={() => setHint(4)}>{t("labRetry.answer")}</button>
        </div>}
    </>;
}

export default function Retry({ root, node, jump }: ToolProps) {
    const { t } = useTranslation("analysis");
    const status = useAnalysisProgressStore(state => state.analysisStatus);
    const [side, setSide] = useState("");
    const [index, setIndex] = useState(-1);
    const [mates, setMates] = useState<MatePuzzle[]>();
    const end = getNodeChain(root).at(-1);
    useEffect(() => {
        setMates(undefined);
        setIndex(-1);
        const positions = getNodeChain(root).slice(0, -1);
        const found: MatePuzzle[] = [];
        let i = 0;
        let frame: number;
        function scan() {
            const deadline = performance.now() + 6;
            while (i < positions.length && performance.now() < deadline) {
                const puzzle = matePuzzle(positions[i++]);
                if (puzzle?.missed) found.push(puzzle);
            }
            if (i < positions.length) frame = requestAnimationFrame(scan);
            else setMates(found);
        }
        frame = requestAnimationFrame(scan);
        return () => cancelAnimationFrame(frame);
    }, [root, end]);

    const puzzles = useMemo(() => {
        const list: Puzzle[] = (mates ?? []).map(item => ({ ...item, priority: 0 }));
        for (const item of drillPositions(root, getTopAlternativeMove)) {
            if (!list.some(entry => entry.position === item.position)) list.push({
                ...item, answers: [item.answer.san],
                priority: item.grade === Classification.BLUNDER ? 1 : item.grade === Classification.MISTAKE ? 2 : 3
            });
        }
        return list.sort((a, b) => a.priority - b.priority);
    }, [root, status, mates]);
    const selected = puzzles.filter(item => !side || item.turn === side);
    const active = selected[index];
    function next(i: number) {
        setIndex(i);
        if (selected[i]) jump(selected[i].position);
    }
    // While browsing the queue, don't let a stray board move edit the game.
    useLayoutEffect(() => {
        if (active?.position === node) return;
        useAnalysisBoardStore.setState({ practiceMove: () => false });
        return () => useAnalysisBoardStore.setState({ practiceMove: undefined });
    }, [active, node]);
    if (!mates) return <p>{t("common:loading")}</p>;
    if (!puzzles.length) return <p>{t("labRetry.empty")}</p>;
    return <>
        <div className={styles.row}>
            {["", "w", "b"].map(key => <button key={key} aria-pressed={side === key}
                onClick={() => {
                    setSide(key);
                    setIndex(-1);
                }}>
                {key ? t(key === "w" ? "accuraciesCard.white" : "accuraciesCard.black") : t("labFind.all")}
                {" (" + puzzles.filter(p => !key || p.turn === key).length + ")"}
            </button>)}
        </div>
        {active ? <>
            <strong>{index + 1} / {selected.length}</strong>
            <progress max={selected.length} value={index + 1}/>
            {active.position === node ? <Attempt key={node.id} puzzle={active}/>
                : <button onClick={() => jump(active.position)}>{t("labRetry.title")}</button>}
            <button className={styles.primary} onClick={() => next(index + 1)}>{t("stateTreeTraverser.next")}</button>
        </> : <>
            {index >= 0 && <strong>{t("reviewTools.complete")}</strong>}
            {["labMate.title", "classifications.blunder", "classifications.mistake", "classifications.inaccuracy"].map((key, i) => {
                const count = selected.filter(p => p.priority === i).length;
                return count > 0 && <span key={key}>{t(key)} | {count}</span>;
            })}
            <button className={styles.primary} disabled={!selected.length}
                onClick={() => next(0)}>{t("reviewTools.start")}</button>
        </>}
    </>;
}
