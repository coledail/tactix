import React, { useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { useTranslation } from "react-i18next";
import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import playBoardSound from "@/lib/boardSounds";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { jumpTargets, moveLabel } from "./jump";
import * as styles from "./StateTreeTraverser.module.css";

export default function MoveJump() {
    const { t } = useTranslation("analysis");
    const { currentStateTreeNode: node, setCurrentStateTreeNode } = useAnalysisBoardStore();
    const [editing, setEditing] = useState(false);
    const [text, setText] = useState("");
    const matches = jumpTargets(node, text);

    function open() {
        setText("");
        setEditing(true);
    }

    useHotkeys("g", event => {
        if (!event.repeat && !document.querySelector("dialog[open]") && document.body.style.overflow !== "hidden") {
            open();
        }
    });

    function go(target: StateTreeNode) {
        setEditing(false);
        setCurrentStateTreeNode(target);
        playBoardSound(target);
    }

    if (editing) return <input className={styles.number} autoFocus inputMode="numeric" value={text}
        placeholder={moveLabel(node)} aria-label={t("jump.title")} aria-invalid={!!text && !matches.length}
        onChange={event => setText(event.target.value)} onBlur={() => setEditing(false)}
        onKeyDown={event => {
            event.stopPropagation();
            if (event.key === "Escape") setEditing(false);
            if (event.key === "Enter" && matches.length) go(matches[0]);
        }}/>;
    return <button className={styles.number} onClick={open} aria-keyshortcuts="G"
        aria-label={t("jump.title") + " " + moveLabel(node)} data-tooltip-id="analysis-controls"
        data-tooltip-content={t("jump.title") + " (G)"} data-tooltip-place="top">
        {moveLabel(node)}
    </button>;
}
