import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getNodeChain, getNodeParentChain } from "shared/types/game/position/StateTreeNode";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

export default function Replay({ node, jump }: ToolProps) {
    const { t } = useTranslation("labReplay");
    const [playing, setPlaying] = useState(false);
    const [interval, setIntervalMs] = useState(1500);
    const history = getNodeParentChain(node).reverse();
    const line = history.concat(getNodeChain(node).slice(1));
    const index = history.length - 1;
    const next = line[index + 1];

    useEffect(() => {
        if (!playing) return;
        if (!next) {
            setPlaying(false);
            return;
        }
        const timer = setTimeout(() => jump(next), interval);
        return () => clearTimeout(timer);
    }, [playing, next, interval, jump]);

    return <>
        <div className={styles.row}>
            <button className={styles.primary} disabled={line.length === 1} onClick={() => {
                if (!playing && !next) jump(line[0]);
                setPlaying(!playing);
            }}>
                {playing ? t("pause") : t("play")}
            </button>
            <select aria-label={t("speed")} value={interval}
                onChange={event => setIntervalMs(Number(event.target.value))}>
                {[0.5, 1, 2, 3].map(speed =>
                    <option key={speed} value={1500 / speed}>{speed}×</option>)}
            </select>
            <strong>{index} / {line.length - 1} · {node.state.move?.san ?? t("start")}</strong>
        </div>
        <input type="range" min={0} max={line.length - 1} value={index}
            aria-label={t("title")} onChange={event => {
                setPlaying(false);
                jump(line[Number(event.target.value)]);
            }}/>
        <p>{t("hint")}</p>
        {node.children.length > 1 && <div className={styles.moves}>
            {node.children.map(child => <button key={child.id} onClick={() => jump(child)}>
                {child.state.move?.san}
            </button>)}
        </div>}
    </>;
}
