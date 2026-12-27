import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { recallChoices } from "../recall";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

function Question({ node, jump, record }: ToolProps & { record: (hit: boolean) => void }) {
    const { t } = useTranslation("labRecall");
    const next = node.children[0];
    const answer = next?.state.move?.san;
    const [choice, setChoice] = useState("");
    const moves = useMemo(() => answer ? recallChoices(node.state.fen, answer) : [], [node, answer]);

    if (!moves.length) return <p>{t("end")}</p>;
    return <>
        <strong>{t(node.state.fen.split(" ")[1] === "w" ? "white" : "black")}</strong>
        <div className={styles.moves}>
            {moves.map(move => <button key={move} disabled={!!choice}
                aria-pressed={!!choice && move === answer}
                onClick={() => {
                    setChoice(move);
                    record(move === answer);
                }}>{move}</button>)}
        </div>
        <div role="status">
            {choice && (answer === choice ? t("yes") : t("miss", { choice, answer }))}
        </div>
        {choice && <button className={styles.primary} onClick={() => jump(next)}>
            {t("next", { answer })}
        </button>}
    </>;
}

export default function Recall(props: ToolProps) {
    const { t } = useTranslation("labRecall");
    const [round, setRound] = useState(0);
    const [score, setScore] = useState({ hits: 0, total: 0 });
    return <>
        <div className={styles.row}>
            <strong>{score.hits} / {score.total}</strong>
            <button onClick={() => {
                setScore({ hits: 0, total: 0 });
                setRound(round + 1);
                props.jump(props.root);
            }}>{t("reset")}</button>
        </div>
        <Question key={props.node.id + "-" + round}
            {...props} record={hit => setScore({ hits: score.hits + Number(hit), total: score.total + 1 })}/>
        <p>{t("hint")}</p>
    </>;
}
