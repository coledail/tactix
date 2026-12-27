import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { inspectDraw } from "../draw";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

export default function Draw({ node, jump }: ToolProps) {
    const { t } = useTranslation("labDraw");
    const { status, clock, visits, candidates } = useMemo(() => inspectDraw(node), [node]);
    return <>
        <strong>{t(status)}</strong>
        <p>{t("clock")} · {clock} / 100</p>
        <progress value={Math.min(clock, 100)} max={100} aria-label={t("clock")}/>
        <p>{t("visits")} · {visits.length}</p>
        <div className={styles.moves}>
            {visits.map(item => <button key={item.id} aria-pressed={item === node}
                onClick={() => jump(item)}>
                {item.state.fen.split(" ")[5]} · {item.state.move?.san ?? "⚑"}
            </button>)}
        </div>
        {candidates.length > 0 && <>
            <strong>{t("before")}</strong>
            <div className={styles.moves}>{candidates.join(" ")}</div>
        </>}
        <p>{t("hint")}</p>
    </>;
}
