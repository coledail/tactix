import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import * as styles from "./StateTreeEditor.module.css";

export default function NoteEditor({ node, close }: { node: StateTreeNode; close: () => void }) {
    const { t } = useTranslation("analysis");
    const [draft, setDraft] = useState(node.state.note ?? "");
    const [legacy] = useState(() => {
        try {
            // Older notes were shared across games by position. Offer a copy only.
            return localStorage.getItem("tactix_note_" + node.state.fen.split(" ", 4).join(" "));
        } catch {
            return null;
        }
    });
    function apply() {
        node.state.note = draft.trim() || undefined;
        useAnalysisBoardStore.getState().dispatchCurrentNodeUpdate();
        close();
    }

    return <div className={styles.editor}>
        <textarea autoFocus rows={3} maxLength={4000} aria-label={t("reviewTools.note")} value={draft}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape") close();
                if ((event.ctrlKey || event.metaKey) && event.key === "Enter") apply();
            }}/>
        <small>{t("reviewTools.persist")}</small>
        {legacy && <button onClick={() => setDraft(legacy)}>{t("reviewTools.legacy")}</button>}
        <button onClick={close}>{t("editor.cancel")}</button>
        <button onClick={apply}>{t("reviewTools.apply")}</button>
    </div>;
}
