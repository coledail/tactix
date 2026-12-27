import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { addAnalysisMove } from "@analysis/lib/addAnalysisMove";
import { previewLine } from "../line";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

export default function Line({ node, jump }: ToolProps) {
    const { t } = useTranslation("analysis");
    const [input, setInput] = useState("");
    const [preview, setPreview] = useState<ReturnType<typeof previewLine> & { fen: string }>();
    const line = preview?.fen === node.state.fen ? preview : undefined;

    return <>
        <p>{t("labLine.hint")}</p>
        <textarea rows={3} value={input} aria-label={t("labLine.title")} maxLength={2000}
            placeholder="1. e4 e5 2. Nf3 Nc6" spellCheck={false} autoCapitalize="none"
            onChange={event => {
                setInput(event.target.value);
                setPreview(undefined);
            }}/>
        <button disabled={!input.trim()} onClick={() =>
            setPreview({ fen: node.state.fen, ...previewLine(node.state.fen, input) })}>
            {t("labLine.check")}
        </button>
        {line && <>
            <div className={styles.moves}>{line.moves.join(" ")}</div>
            {line.error || !line.moves.length
                ? <p role="alert" style={{ overflowWrap: "anywhere" }}>
                    {t("labLine.error")} {line.error}
                </p>
                : <button className={styles.primary} onClick={() => {
                    const last = line.moves.reduce(addAnalysisMove, node);
                    jump(last);
                    useAnalysisBoardStore.getState().dispatchCurrentNodeUpdate();
                    setInput("");
                    setPreview(undefined);
                }}>{t("labLine.add")} | {line.moves.length}</button>}
        </>}
    </>;
}
