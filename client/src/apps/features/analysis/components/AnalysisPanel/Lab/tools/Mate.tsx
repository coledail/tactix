import React, { useEffect, useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getNodeChain } from "shared/types/game/position/StateTreeNode";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { matePuzzle, type MatePuzzle } from "../mate";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

function Solve({ puzzle }: { puzzle: MatePuzzle }) {
    const { t } = useTranslation("labMate");
    const [guess, setGuess] = useState("");
    const [reveal, setReveal] = useState(false);
    const solved = puzzle.answers.includes(guess);

    useLayoutEffect(() => {
        useAnalysisBoardStore.setState({ practiceMove: move => setGuess(move.san) });
        return () => useAnalysisBoardStore.setState({ practiceMove: undefined });
    }, []);

    return <>
        <strong>{t(puzzle.turn)}</strong>
        <div role="status">{guess && guess + " · " + t(solved ? "yes" : "again")}</div>
        {solved || reveal ? <div className={styles.moves}>{puzzle.answers.join(" ")}</div>
            : <button onClick={() => setReveal(true)}>{t("show")}</button>}
    </>;
}

export default function Mate({ root, node, jump }: ToolProps) {
    const { t } = useTranslation(["labMate", "common"]);
    const [puzzles, setPuzzles] = useState<MatePuzzle[]>();
    const end = getNodeChain(root).at(-1);

    useEffect(() => {
        setPuzzles(undefined);
        const positions = getNodeChain(root);
        const found: MatePuzzle[] = [];
        let index = 0;
        let frame: number;
        function scan() {
            const deadline = performance.now() + 6;
            do {
                const puzzle = matePuzzle(positions[index++]);
                if (puzzle) found.push(puzzle);
            } while (index < positions.length && performance.now() < deadline);
            if (index < positions.length) frame = requestAnimationFrame(scan);
            else setPuzzles(found);
        }
        frame = requestAnimationFrame(scan);
        return () => cancelAnimationFrame(frame);
    }, [root, end]);

    if (!puzzles) return <p>{t("common:loading")}</p>;
    if (!puzzles.length) return <p>{t("empty")}</p>;
    const active = puzzles.find(puzzle => puzzle.position === node);
    return <>
        <p>{t("hint")}</p>
        <div className={styles.row}>
            {puzzles.map(puzzle => <button key={puzzle.position.id}
                aria-pressed={active === puzzle} onClick={() => jump(puzzle.position)}>
                {puzzle.number}{puzzle.turn === "w" ? "." : "…"} {puzzle.missed && t("missed")}
            </button>)}
        </div>
        {active && <Solve puzzle={active} key={node.id}/>}
    </>;
}
