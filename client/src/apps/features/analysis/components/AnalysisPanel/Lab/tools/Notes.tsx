import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { getNodeChain } from "shared/types/game/position/StateTreeNode";
import { noteKey, saveNote } from "../notes";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

function Editor({ node, root, jump }: ToolProps) {
    const { t } = useTranslation("labNotes");
    const [saved, setSaved] = useState(false);
    const [failed, setFailed] = useState(false);
    const [notes, setNotes] = useState(() => {
        try {
            const entries = new Map<string, string>();
            for (const position of getNodeChain(root, true)) {
                const key = noteKey(position.state.fen);
                const note = localStorage.getItem(key);
                if (note) entries.set(key, note);
            }
            return entries;
        } catch {
            return null;
        }
    });
    const key = noteKey(node.state.fen);
    const [draft, setDraft] = useState(notes?.get(key) ?? "");
    if (!notes) return <p role="alert">{t("failed")}</p>;

    function edit(text: string) {
        setDraft(text);
        try {
            saveNote(localStorage, node.state.fen, text);
            const next = new Map(notes);
            if (text.trim()) next.set(key, text);
            else next.delete(key);
            setNotes(next);
            setFailed(false);
            setSaved(true);
        } catch {
            setFailed(true);
        }
    }

    return <>
        <p>{t("hint")}</p>
        <textarea rows={4} maxLength={4000} value={draft} aria-label={t("title")}
            onChange={event => edit(event.target.value)}/>
        <div role="status">{failed ? t("failed") : saved ? t("saved") : ""}</div>
        <strong>{t("here")}</strong>
        <div className={styles.row}>
            {getNodeChain(root, true).filter(position => notes.has(noteKey(position.state.fen)))
                .map(position => <button key={position.id} aria-pressed={position === node}
                    title={notes.get(noteKey(position.state.fen))} onClick={() => jump(position)}>
                    {position.state.move?.san ?? t("start")}
                </button>)}
        </div>
    </>;
}

export default function Notes(props: ToolProps) {
    return <Editor key={props.node.id} {...props}/>;
}
