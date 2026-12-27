import React, { useRef, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { useTranslation } from "react-i18next";
import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import Button from "@/components/common/Button";
import playBoardSound from "@/lib/boardSounds";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { jumpTargets, moveLabel } from "./jump";
import * as styles from "./StateTreeTraverser.module.css";

export default function MoveJump() {
    const { t } = useTranslation("analysis");
    const { currentStateTreeNode: node, setCurrentStateTreeNode } = useAnalysisBoardStore();
    const dialog = useRef<HTMLDialogElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [text, setText] = useState("");
    const matches = jumpTargets(node, text);

    function open() {
        setText("");
        dialog.current?.showModal();
        input.current?.focus();
    }

    useHotkeys("g", event => {
        if (!event.repeat && !document.querySelector("dialog[open]") && document.body.style.overflow !== "hidden") {
            open();
        }
    });

    function go(target: StateTreeNode) {
        dialog.current?.close();
        setCurrentStateTreeNode(target);
        playBoardSound(target);
    }

    return <>
        <button className={styles.number} onClick={open} aria-keyshortcuts="G"
            aria-label={t("jump.title")} data-tooltip-id="analysis-controls"
            data-tooltip-content={t("jump.title") + " (G)"} data-tooltip-place="top">
            {moveLabel(node)}
        </button>
        <dialog ref={dialog} className={styles.jump} aria-label={t("jump.title")}>
            <form onSubmit={event => {
                event.preventDefault();
                if (matches.length) go(matches[0]);
            }}>
                <label htmlFor="move-jump">{t("jump.title")}</label>
                <input ref={input} id="move-jump" value={text} onChange={event => setText(event.target.value)}
                    inputMode="numeric" placeholder="12 / 12…" autoComplete="off"/>
            </form>
            {matches.map(target => <Button key={target.id} onClick={() => go(target)}>
                {moveLabel(target)}{target.state.move?.san}
            </Button>)}
            {!!text && !matches.length && <p role="status">{t("jump.missing")}</p>}
            <Button onClick={() => dialog.current?.close()}>{t("jump.close")}</Button>
        </dialog>
    </>;
}
