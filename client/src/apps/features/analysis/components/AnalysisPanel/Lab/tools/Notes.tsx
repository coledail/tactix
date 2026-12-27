import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { noteKey } from "../notes";
import type { ToolProps } from "..";

export default function Notes({ node, jump }: ToolProps) {
    const { t } = useTranslation("analysis");
    const [draft, setDraft] = useState(node.state.note ?? "");
    const [legacy] = useState(() => {
        try {
            return localStorage.getItem(noteKey(node.state.fen));
        } catch {
            return null;
        }
    });
    return <>
        <textarea maxLength={4000} aria-label={t("reviewTools.note")} value={draft}
            onChange={event => setDraft(event.target.value)}/>
        {legacy && <button onClick={() => setDraft(legacy)}>{t("reviewTools.legacy")}</button>}
        <p>{t("reviewTools.persist")}</p>
        <button onClick={() => {
            node.state.note = draft.trim() || undefined;
            useAnalysisBoardStore.getState().dispatchCurrentNodeUpdate();
            jump(node);
        }}>{t("reviewTools.apply")}</button>
    </>;
}
