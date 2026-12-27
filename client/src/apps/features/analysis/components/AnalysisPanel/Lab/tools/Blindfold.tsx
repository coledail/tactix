import React, { useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";
import "../Blindfold.module.css";

export default function Blindfold({ node }: ToolProps) {
    const { t } = useTranslation("labBlindfold");
    const [mask, setMask] = useState("all");
    const [peek, setPeek] = useState(false);
    const [count, setCount] = useState(0);

    useLayoutEffect(() => {
        if (!peek) {
            document.body.dataset.blindfold = mask;
            return () => {
                delete document.body.dataset.blindfold;
            };
        }
        const timer = setTimeout(() => setPeek(false), 2000);
        return () => clearTimeout(timer);
    }, [peek, mask]);

    const [, side, , , , number] = node.state.fen.split(" ");
    return <>
        <strong>{number} · {t(side === "w" ? "white" : "black")}</strong>
        <p>{t("hint")}</p>
        <div className={styles.row}>
            {["all", "white", "black", "pawns"].map(key =>
                <button key={key} aria-pressed={mask === key} onClick={() => {
                    setPeek(false);
                    setMask(key);
                }}>{t(key === "white" || key === "black" ? key + "Pieces" : key)}</button>)}
        </div>
        <button disabled={peek} className={styles.primary} onClick={() => {
            setCount(count + 1);
            setPeek(true);
        }}>{t("peek")} · {count}</button>
    </>;
}
