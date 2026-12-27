import React, { useMemo, useState } from "react";
import { SQUARES, type Square } from "chess.js";
import { sample } from "lodash-es";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { distances, hops } from "../knight";
import * as board from "../Knight.module.css";
import * as styles from "../Lab.module.css";

function challenge() {
    const target = sample(SQUARES)!;
    const costs = distances(target);
    const start = sample(SQUARES.filter(square => costs.get(square)! >= 3))!;
    return { start, target };
}

export default function Knight() {
    const { t } = useTranslation("labKnight");
    const flipped = useAnalysisBoardStore(state => state.boardFlipped);
    const [{ start, target }, setPuzzle] = useState(challenge);
    const [path, setPath] = useState<Square[]>([]);
    const [hint, setHint] = useState(false);
    const costs = useMemo(() => distances(target), [target]);
    const current = path.at(-1) ?? start;
    const won = current === target;
    const options = hops(current);
    const squares = flipped ? [...SQUARES].reverse() : SQUARES;

    return <>
        <strong>{start} → {target}　·　{path.length} / {costs.get(start)}</strong>
        <p role="status">{won ? t(path.length === costs.get(start) ? "perfect" : "done") : t("goal")}</p>
        <div className={board.grid}>
            {squares.map((square, index) => {
                const legal = options.includes(square);
                const best = legal && costs.get(square)! < costs.get(current)!;
                return <button key={square} aria-label={square}
                    data-dark={(Math.floor(index / 8) + index) % 2}
                    data-current={square === current} data-hint={hint && best} data-target={square === target}
                    disabled={won || !legal} onClick={() => {
                        setPath([...path, square]);
                        setHint(false);
                    }}>
                    {square === current ? "♞" : square === target ? "◎" : square}
                </button>;
            })}
        </div>
        <div className={styles.moves}>{[start, ...path].join(" → ")}</div>
        <div className={styles.row}>
            <button aria-pressed={hint} disabled={won} onClick={() => setHint(!hint)}>{t("hint")}</button>
            <button disabled={!path.length} onClick={() => {
                setPath(path.slice(0, -1));
                setHint(false);
            }}>{t("undo")}</button>
            <button onClick={() => {
                setPuzzle(challenge());
                setPath([]);
                setHint(false);
            }}>{t("new")}</button>
        </div>
    </>;
}
